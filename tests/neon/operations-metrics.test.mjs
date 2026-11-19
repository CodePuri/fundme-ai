import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { localDatabase } from "../helpers/local-database.mjs";

const socket = process.env.FUNDME_NEON_TEST_SOCKET;
const database = process.env.FUNDME_NEON_REPOSITORY_DATABASE || "fundme_neon";
const options = { skip: !socket };
const live = { fixtureOwners: [], fixtureBillingAccounts: [], fixtureEnvironment: false };

function connected(t, user) {
  const pool = new pg.Pool({ host: socket, database, user });
  t.after(() => pool.end());
  return pool;
}

function data(result) {
  assert.equal(result.error, null);
  return result.data;
}

test("an unrelated login cannot read operations or assign referral attribution", options, async (t) => {
  const untrusted = connected(t, "fundme_untrusted");
  await assert.rejects(untrusted.query("SELECT public.get_fundme_operations_metrics('{}', '{}', false)"), { code: "42501" });
  await assert.rejects(untrusted.query("SELECT public.accept_fundme_referral('founder', gen_random_uuid())"), { code: "42501" });
  const runtime = connected(t, "fundme_runtime");
  for (const table of ["fundme_referral_sources", "fundme_referral_attributions", "application_delivery_receipts", "fundme_billing_refunds"]) {
    await assert.rejects(runtime.query(`SELECT * FROM public.${table}`), { code: "42501" });
  }
});

test("referral links are opaque, source-specific and accept only one explicit attribution", options, async (t) => {
  const db = localDatabase(t, { socket, database });
  const issuer = randomUUID();
  const founder = randomUUID();
  const partner = data(await db.issueReferralSource(issuer, "partner", "Independent partner"));
  const calendar = data(await db.issueReferralSource(issuer, "calendar", "Calendar pilot"));
  assert.match(partner, /^[0-9a-f-]{36}$/);
  assert.notEqual(partner, calendar);
  assert.equal(data(await db.acceptReferral(issuer, partner)), "ineligible");
  assert.equal(data(await db.acceptReferral(founder, randomUUID())), "ineligible");
  assert.equal(data(await db.acceptReferral(founder, partner)), "recorded");
  assert.equal(data(await db.acceptReferral(founder, partner)), "recorded");
  assert.equal(data(await db.acceptReferral(founder, calendar)), "already_attributed");
});

test("private metrics distinguish founder reports, verified filings and paid renewal and exclude configured fixtures", options, async (t) => {
  const db = localDatabase(t, { socket, database });
  const owner = connected(t, "fundme_migrator");
  const applicant = randomUUID();
  const fixture = randomUUID();
  const liveAccount = randomUUID();
  const testAccount = randomUUID();
  const source = data(await db.issueReferralSource(randomUUID(), "calendar", "Calendar proof"));
  const original = data(await db.getOperationsMetrics(live));
  assert.equal(data(await db.acceptReferral(applicant, source)), "recorded");
  assert.equal(data(await db.acceptReferral(fixture, source)), "recorded");

  async function startup(user) {
    const result = await owner.query("INSERT INTO public.startup_profiles (clerk_user_id) VALUES ($1) RETURNING id", [user]);
    return result.rows[0].id;
  }
  async function filing(user, startupId, verified) {
    const filingId = (await owner.query(`
      INSERT INTO public.funding_applications (startup_id, opportunity_slug, opportunity_name, workflow_slug, destination_url, status, packet_version)
      VALUES ($1, 'synthetic-filing', 'Synthetic filing', 'synthetic-filing', 'https://example.invalid', $2, 1) RETURNING id
    `, [startupId, verified ? "delivery_verified" : "founder_reported"])).rows[0].id;
    await owner.query(`INSERT INTO public.application_packets (application_id, version, request_id, body, destination_url)
      VALUES ($1, 1, gen_random_uuid(), 'Synthetic packet', 'https://example.invalid')`, [filingId]);
    await owner.query("INSERT INTO public.application_credit_entitlements (startup_id, application_id) VALUES ($1, $2)", [startupId, filingId]);
    await owner.query("INSERT INTO public.application_audit_events (application_id, event, actor_id) VALUES ($1, 'created', $2)", [filingId, user]);
    await owner.query(`INSERT INTO public.application_delivery_receipts (application_id, packet_version, kind, reference)
      VALUES ($1, 1, 'founder_reported', 'synthetic private receipt')`, [filingId]);
    if (verified) await owner.query(`INSERT INTO public.application_delivery_receipts (application_id, packet_version, kind, reference)
      VALUES ($1, 1, 'verified', 'synthetic verified receipt')`, [filingId]);
    return filingId;
  }
  async function subscription(startupId, account, currency) {
    return (await owner.query(`
      INSERT INTO public.fundme_subscription_intents
        (startup_id, account_id, provider_id, plan_id, amount, currency, allowance, total_cycles,
         cadence_period, cadence_interval, terms, expiry, rollover, grace_days, checkout_expires_at)
      VALUES ($1, $2, $3, 'synthetic-plan', 1000, $4, 2, 2, 'monthly', 1, 'Fixture', 'cycle_end', 'none', 0, 1)
      RETURNING id
    `, [startupId, account, randomUUID(), currency])).rows[0].id;
  }
  async function paid(startupId, subscriptionId, cycle, centsRefund = 0) {
    const invoice = randomUUID();
    const payment = randomUUID();
    await owner.query(`INSERT INTO public.fundme_subscription_payments (subscription_id, invoice_id, payment_id)
      VALUES ($1, $2, $3)`, [subscriptionId, invoice, payment]);
    await owner.query(`INSERT INTO public.application_credit_grants
      (startup_id, subscription_id, invoice_id, payment_id, credits, starts_at, ends_at)
      VALUES ($1, $2, $3, $4, 2, date_trunc('month', now()) + $5 * INTERVAL '1 month',
      date_trunc('month', now()) + ($5 + 1) * INTERVAL '1 month')`, [startupId, subscriptionId, invoice, payment, cycle]);
    if (centsRefund) await owner.query(`INSERT INTO public.fundme_billing_refunds (account_id, refund_id, payment_id, amount)
      SELECT account_id, $2, $3, $4 FROM public.fundme_subscription_intents WHERE id = $1`,
      [subscriptionId, randomUUID(), payment, centsRefund]);
  }

  const applicantStartup = await startup(applicant);
  const fixtureStartup = await startup(fixture);
  const usdStartup = await startup(randomUUID());
  const syntheticStartup = await startup(randomUUID());
  const pending = await filing(applicant, applicantStartup, false);
  await filing(fixture, fixtureStartup, true);
  const inr = await subscription(applicantStartup, liveAccount, "INR");
  const usd = await subscription(usdStartup, liveAccount, "USD");
  const synthetic = await subscription(syntheticStartup, testAccount, "EUR");
  await paid(applicantStartup, inr, 0, 200);
  await paid(usdStartup, usd, 0);
  await paid(syntheticStartup, synthetic, 0);

  const filter = { fixtureOwners: [fixture], fixtureBillingAccounts: [testAccount], fixtureEnvironment: false };
  const pendingMetrics = data(await db.getOperationsMetrics(filter));
  assert.equal(pendingMetrics.applications.founderReported, original.applications.founderReported + 1);
  assert.equal(pendingMetrics.applications.verified, original.applications.verified);
  assert.equal(pendingMetrics.applications.queued, original.applications.queued + 1);
  assert.equal(pendingMetrics.referrals.calendar.verifiedFiling, original.referrals.calendar.verifiedFiling);
  assert.deepEqual(pendingMetrics.billing.currencies, [
    { currency: "INR", grossMinor: "1000", refundedMinor: "200" },
    { currency: "USD", grossMinor: "1000", refundedMinor: "0" },
  ]);
  assert.equal(pendingMetrics.billing.paidRenewals, 0);
  assert.equal(pendingMetrics.billing.renewalRate, null);
  assert.equal(pendingMetrics.billing.churnRate, null);
  assert.equal(pendingMetrics.applications.activeLaborMinutes, null);
  assert.equal(pendingMetrics.email.providerCost, null);

  await owner.query(`INSERT INTO public.application_delivery_receipts (application_id, packet_version, kind, reference)
    VALUES ($1, 1, 'verified', 'synthetic verified receipt')`, [pending]);
  await owner.query("UPDATE public.funding_applications SET status = 'delivery_verified' WHERE id = $1", [pending]);
  await paid(applicantStartup, inr, 1);
  const metrics = data(await db.getOperationsMetrics(filter));
  assert.equal(metrics.referrals.calendar.verifiedFiling, original.referrals.calendar.verifiedFiling + 1);
  assert.equal(metrics.referrals.calendar.paidRenewal, original.referrals.calendar.paidRenewal + 1);
  assert.equal(metrics.billing.paidRenewals, 1);
  assert.equal(JSON.stringify(metrics).includes("synthetic verified receipt"), false);
  assert.equal(JSON.stringify(metrics).includes(applicant), false);
  const sandbox = data(await db.getOperationsMetrics({ ...filter, fixtureEnvironment: true }));
  assert.equal(sandbox.fixtureEnvironment, true);
  assert.equal(sandbox.applications.verified, 0);
  assert.equal(sandbox.referrals.calendar.paidRenewal, 0);
  assert.deepEqual(sandbox.billing.currencies, []);
});

test("legacy Preview history remains owner-scoped and cannot create new referral associations", options, async (t) => {
  const db = localDatabase(t, { socket, database });
  const migration = connected(t, "fundme_migrator");
  const runtime = connected(t, "fundme_runtime");
  const owner = randomUUID();
  const historicalFounder = randomUUID();
  const previewCode = "PREVIEW-001ABCDE";
  await migration.query(`INSERT INTO public.referrals
    (referrer_clerk_user_id, referral_code, referred_clerk_user_id, status)
    VALUES ($1, $2, $3, 'signed_up'), ($1, $2, $3, 'signed_up'), ($1, $2, $1, 'signed_up')`,
    [owner, previewCode, historicalFounder]);
  assert.deepEqual(data(await db.rpc_get_referral_stats({ p_clerk_user_id: owner })), { referralCount: 1 });
  assert.deepEqual(data(await db.rpc_get_referral_stats({ p_clerk_user_id: historicalFounder })), { referralCount: 0 });
  await assert.rejects(runtime.query(
    "SELECT public.rpc_record_referral_signup($1, $2)", [previewCode, historicalFounder],
  ), { code: "42501" });
});
