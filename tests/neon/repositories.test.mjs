import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { createDatabaseExecutor } from "../../lib/db/server.ts";
import { localDatabase } from "../helpers/local-database.mjs";
import { readPublishedCatalog } from "../../lib/opportunities/catalog-server.ts";

const socket = process.env.FUNDME_NEON_TEST_SOCKET;
const options = { skip: !socket };
const database = process.env.FUNDME_NEON_REPOSITORY_DATABASE || "fundme_neon";
const ownerId = () => `repo-test-${randomUUID()}`;
const assessment = (owner = null, token = randomUUID()) => ({
  p_claim_token: token, p_clerk_user_id: owner, p_founder_name: "Synthetic Founder",
  p_startup_name: "Synthetic Startup", p_website_url: null,
  p_report: { readinessScore: 73, dimensions: [{ id: "problem-clarity", score: 75 }] },
  p_raw_session: { syntheticPrivateEvidence: "This must never reach public output." },
});

function value(result) {
  assert.equal(result.error, null);
  return result.data;
}

test("native repositories preserve owner-keyed onboarding", options, async (t) => {
  const db = localDatabase(t, { socket, database });
  const owner = ownerId();
  const submission = {
    clerk_user_id: owner, email: "synthetic@example.invalid", name: "Synthetic Founder",
    role: null, company_name: null, linkedin_url: null, website_url: null, x_url: null,
    notes: null, phone_country_name: null, phone_country_code: null, phone_country_iso2: null,
    phone_number_raw: null, phone_number_e164: null,
  };

  assert.equal(value(await db.readOnboarding(owner)), null);
  const first = value(await db.saveOnboarding(submission));
  assert.ok(first.id);
  assert.deepEqual(value(await db.saveOnboarding({ ...submission, name: "Updated Founder" })), first);
  assert.deepEqual(value(await db.readOnboarding(owner)), first);
  const other = ownerId();
  assert.equal(value(await db.readOnboarding(other)), null);
  assert.notEqual(value(await db.saveOnboarding({ ...submission, clerk_user_id: other })).id, first.id);
});

test("assessment repositories preserve claim isolation, public projections and first-email idempotency", options, async (t) => {
  const db = localDatabase(t, { socket, database });
  const request = assessment();
  const owner = ownerId();
  const other = ownerId();
  const saved = value(await db.rpc_save_assessment(request));
  assert.deepEqual(saved, { id: saved.id, claim_token: request.p_claim_token, ok: true });
  assert.equal(value(await db.rpc_get_assessment_by_claim_token({ p_claim_token: request.p_claim_token })).found, true);
  const claimed = value(await db.rpc_claim_assessment({ p_clerk_user_id: owner, p_claim_token: request.p_claim_token }));
  assert.equal(claimed.assessmentId, saved.id);
  assert.equal(value(await db.rpc_get_latest_assessment({ p_clerk_user_id: other })).hasAssessment, false);
  const denied = await db.rpc_get_assessment_by_claim_token({ p_claim_token: request.p_claim_token, p_clerk_user_id: other });
  assert.equal(denied.error.code, "P0001");
  assert.match(denied.error.message, /Access denied/);
  const share = value(await db.rpc_create_or_get_share_token({ p_assessment_id: saved.id, p_clerk_user_id: owner }));
  assert.match(share.shareToken, /^sh_[a-f0-9]{24}$/);
  const report = value(await db.get_public_share_report({ p_share_token: share.shareToken }));
  assert.equal(report.readinessScore, 73);
  assert.deepEqual(report.dimensions, [{ id: "problem-clarity", score: 75 }]);
  assert.doesNotMatch(JSON.stringify(report), /syntheticPrivateEvidence|claim_token|clerk_user_id/);

  const email = { p_id: saved.id, p_email_hash: "a".repeat(64) };
  assert.equal(value(await db.begin_fundme_assessment_email({ ...email, p_owner: other })), null);
  const dispatch = value(await db.begin_fundme_assessment_email({ ...email, p_owner: owner }));
  assert.ok(dispatch);
  assert.equal(value(await db.begin_fundme_assessment_email({ ...email, p_owner: owner })), null);
  assert.equal(value(await db.finish_fundme_assessment_email({
    p_id: saved.id, p_dispatch: dispatch, p_outcome: "sent", p_provider: "synthetic-provider",
  })), true);
  assert.equal(value(await db.readFirstSaveEmail(saved.id, other)), null);
  assert.ok(value(await db.readFirstSaveEmail(saved.id, owner)).first_save_email_sent_at);
  assert.equal(value(await db.markFirstSaveEmail(saved.id, owner, new Date().toISOString(), null)), null);
});

test("profile and application repositories bind a published version, reserve and release for the owner", options, async (t) => {
  const db = localDatabase(t, { socket, database });
  const owner = ownerId();
  const other = ownerId();
  const { id: assessmentId } = value(await db.rpc_save_assessment(assessment(owner)));
  await db.rpc_save_assessment(assessment(other));

  const profile = { name: "Confirmed Venture", description: "Synthetic description", country: "India", stage: "prototype", sector: "hard_tech" };
  const confirmed = value(await db.confirm_application_startup({
    p_owner: owner, p_profile: profile, p_expected_revision: null, p_assessment_id: assessmentId, p_same_venture: true,
  }));
  assert.deepEqual(value(await db.listStartupAssessments(owner)).map(({ id }) => id), [assessmentId]);
  assert.equal(value(await db.readStartupAssessment(other, assessmentId)), null);
  assert.equal(value(await db.readStartupProfile(owner)).confirmed_application_profile.revision, confirmed.revision);
  const slug = `repo-catalog-${randomUUID()}`;
  const url = "https://example.invalid/filing";
  const sourceUrl = "https://example.invalid/source";
  const checkedAt = new Date().toISOString();
  const record = { slug, name: "Fixture cycle", checkedAt, sourceUrl, intake: { status: "open", url } };
  const evidence = { programKey: slug, cycleKey: "cycle-one", reviewedAt: checkedAt, sourceUrl, excerpt: "Official evidence for the synthetic fixture cycle" };
  const published = value(await db.publish_fundme_opportunity({
    p_actor: owner, p_request: randomUUID(), p_slug: slug, p_expected: null, p_record: record, p_evidence: evidence,
  }));
  const listed = await readPublishedCatalog(db);
  assert.equal(listed.find((item) => item.slug === slug)?.catalogVersion, published.version);
  const application = value(await db.create_catalog_funding_application({
    p_owner: owner, p_opportunity: slug, p_name: record.name, p_workflow: slug, p_destination: url, p_catalog_version: published.version,
  }));
  assert.equal(value(await db.get_funding_application_by_id({ p_owner: other, p_application_id: application.id })), null);
  const approval = {
    p_owner: owner, p_application_id: application.id, p_opportunity: slug, p_destination: url,
    p_version: 0, p_request_id: randomUUID(), p_content: "Synthetic filing", p_profile_revision: confirmed.revision,
    p_catalog_version: published.version,
  };
  const foreign = await db.approve_catalog_funding_application({ ...approval, p_owner: other });
  assert.deepEqual(foreign.error, { code: "PT404", message: "Application not found." });
  const approved = value(await db.approve_catalog_funding_application(approval));
  assert.equal(approved.status, "founder_action_required");
  assert.equal(approved.packet_catalog_version, published.version);
  assert.equal(value(await db.application_credit_balance({ p_owner: owner })).free, "reserved");
  const released = value(await db.change_funding_application({
    p_owner: owner, p_application_id: application.id, p_opportunity: null, p_destination: null,
    p_version: approved.packet_version, p_action: "release", p_request_id: null, p_content: null,
  }));
  assert.equal(released.status, "draft");
  assert.equal(value(await db.application_credit_balance({ p_owner: owner })).free, "available");
  const history = value(await db.read_fundme_opportunity_history({ p_slug: slug }));
  assert.equal(history.versions.length, 1);
});

test("billing repositories keep nullable lookups, settlement deduplication and refund reversal", options, async (t) => {
  const db = localDatabase(t, { socket, database });
  const owner = ownerId();
  const other = ownerId();
  const suffix = randomUUID().slice(0, 8);
  const order = `order_${suffix}`;
  const intent = randomUUID();
  const account = "acc_synthetic";
  const payment = `pay_${suffix}`;
  await db.rpc_save_assessment(assessment(owner));
  assert.equal(value(await db.get_fundme_subscription({ p_owner: owner })), null);
  const created = value(await db.begin_fundme_topup({
    p_owner: owner, p_intent: intent, p_account: account, p_amount: 500, p_currency: "INR", p_credits: 1,
  }));
  assert.equal(created.id, intent);
  assert.equal(value(await db.bind_fundme_topup({ p_intent: intent, p_order: order })), null);
  assert.equal(value(await db.get_fundme_topup({ p_owner: other, p_intent: intent, p_order: null })), null);
  const event = {
    p_intent: intent, p_account: account, p_order: order, p_event_id: `event_${suffix}`,
    p_payment: payment, p_amount: 500, p_currency: "INR",
  };
  assert.equal(value(await db.process_fundme_topup_event(event)), true);
  assert.equal(value(await db.process_fundme_topup_event(event)), false);
  assert.equal(value(await db.application_credit_balance({ p_owner: owner })).credits, 1);
  const refund = { ...event, p_event_id: `refund_event_${suffix}`, p_refund_id: `rfnd_${suffix}`, p_refund_amount: 500 };
  assert.equal(value(await db.process_fundme_topup_event(refund)), true);
  assert.equal(value(await db.process_fundme_topup_event(refund)), false);
  assert.equal(value(await db.application_credit_balance({ p_owner: owner })).credits, 0);
});

test("email repositories preserve microsecond CAS, JSON arrays, SETOF rows and stale lease outcomes", options, async (t) => {
  const db = localDatabase(t, { socket, database });
  const owner = ownerId();
  const hash = "f".repeat(64);
  const changes = {
    p_owner: owner, p_city: "Bangalore", p_niche: "hard_tech", p_days: 7, p_newsletter: true,
    p_alerts: false, p_recipient_hash: hash, p_revision: null,
  };
  const initial = value(await db.save_fundme_email_preferences(changes));
  assert.ok(initial.updated_at);
  const snapshot = value(await db.readEmailPreferences(owner));
  assert.match(snapshot.updated_at, /\.\d{6}Z$/);
  const day = "2099-01-02";
  assert.ok(value(await db.listEmailPreferences(day, false)).some((row) => row.owner === owner));
  const stale = new Date(Date.parse(snapshot.updated_at) - 1).toISOString();
  const args = { p_owner: owner, p_jobs: [{ kind: "newsletter", key: "2099-01-01" }] };
  assert.equal(value(await db.queue_fundme_email_updates({ ...args, p_preferences_at: stale })), 0);
  assert.equal(value(await db.queue_fundme_email_updates({ ...args, p_preferences_at: snapshot.updated_at })), 1);
  value(await db.markEmailPreferencesScanned(owner, stale, day));
  assert.ok(value(await db.listEmailPreferences(day, false)).some((row) => row.owner === owner));
  value(await db.markEmailPreferencesScanned(owner, snapshot.updated_at, day));
  assert.ok(!value(await db.listEmailPreferences(day, false)).some((row) => row.owner === owner));

  const jobs = value(await db.claim_fundme_email_jobs({ p_limit: 25 }));
  const job = jobs.find((row) => row.owner === owner);
  assert.equal(job.kind, "newsletter");
  const settle = { p_id: job.id, p_state: "skipped", p_outcome: "synthetic_test" };
  assert.equal(value(await db.transition_fundme_email_job({ ...settle, p_lease: randomUUID() })), false);
  assert.equal(value(await db.transition_fundme_email_job({ ...settle, p_lease: job.lease })), true);
  assert.deepEqual(value(await db.claim_fundme_email_jobs({ p_limit: 25 })), []);
});

test("untrusted login cannot call private database entry points and catalog fails closed", options, async (t) => {
  const { createDatabase } = await import("../../lib/db/database.ts");
  const executor = createDatabaseExecutor({ host: socket, user: "fundme_untrusted", database });
  t.after(() => executor.close());
  const db = createDatabase(executor);
  await assert.rejects(readPublishedCatalog(db), /Published opportunity catalog unavailable/);
  for (const operation of [
    () => db.rpc_get_latest_assessment({ p_clerk_user_id: "untrusted" }),
    () => db.rpc_save_assessment(assessment("untrusted")),
    () => db.rpc_claim_assessment({ p_clerk_user_id: "untrusted", p_claim_token: randomUUID() }),
    () => db.rpc_create_or_get_share_token({ p_assessment_id: randomUUID() }),
    () => db.rpc_get_referral_stats({ p_clerk_user_id: "untrusted" }),
    () => executor.rows("private_read_denied", "SELECT id, founder_name, clerk_user_id, claim_token FROM public.assessments"),
    () => executor.rows("private_write_denied", "INSERT INTO public.assessments (claim_token) VALUES ($1)", [randomUUID()]),
  ]) assert.equal((await operation()).error.code, "42501");
});
