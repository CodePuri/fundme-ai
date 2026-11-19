import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { promisify } from "node:util";
import test from "node:test";

import { digestOpportunities, emailSchedule, updateJobs } from "../../lib/email/digest.ts";
import { officialOpportunities } from "../../lib/opportunities/inventory.ts";
import { defaultEmailPreferences, parseEmailPreferences } from "../../lib/email/preferences.ts";
import { authorizedEmailRequest, emailUnsubscribeToken, readEmailUnsubscribeToken } from "../../lib/email/security.ts";

const secret = "synthetic-test-token-aabbccddeeffgg-1234";
const date = Date.parse("2026-12-01T08:00:00Z");
const profile = { name: "Synthetic", description: "Local test", country: "India", stage: "prototype", sector: "hard_tech",
  confirmedAt: "2026-11-21T00:00:00.000Z" };
const optedIn = { ...defaultEmailPreferences, city: "Bangalore", alerts: true, newsletter: true };

test("newsletter defaults off and exact opt-in booleans are required", () => {
  assert.equal(defaultEmailPreferences.newsletter, false);
  assert.equal(parseEmailPreferences({ ...optedIn, newsletter: "true" }), null);
  assert.equal(parseEmailPreferences({ ...optedIn, city: "Invalid\nCity" }), null);
  assert.deepEqual(parseEmailPreferences(optedIn), optedIn);
});

test("marketing jobs require consent and only use current, confirmed opportunities and actual deadlines", () => {
  assert.deepEqual(digestOpportunities(optedIn, null, date), []);
  const items = digestOpportunities(optedIn, profile, date);
  const ef = items.find(({ slug }) => slug === "entrepreneurs-first");
  assert.equal(ef?.deadline, "2026-12-04");
  assert.ok(!digestOpportunities({ ...optedIn, city: "Delhi" }, profile, date).some(({ slug }) => slug === "entrepreneurs-first"));
  assert.ok(!digestOpportunities(optedIn, profile, Date.parse("2026-12-22T08:00:00Z")).length);
  assert.equal(emailSchedule(date).week, "2026-11-30");
  assert.ok(!updateJobs(defaultEmailPreferences, items, emailSchedule(date).week).length);
  assert.deepEqual(updateJobs(optedIn, [ef], emailSchedule(date).week), [
    { kind: "deadline", key: "entrepreneurs-first:2026-12-04" }, { kind: "newsletter", key: "2026-11-30" },
  ]);
});

test("unsubscribe binds the token to the exact consent and scope, and scheduler rejects weak or absent auth", () => {
  const consent = randomUUID();
  const token = emailUnsubscribeToken(consent, "newsletter", secret);
  assert.deepEqual(readEmailUnsubscribeToken(token, secret), { consent, scope: "newsletter" });
  assert.equal(readEmailUnsubscribeToken(token.replace("newsletter", "alerts"), secret), null);
  assert.equal(readEmailUnsubscribeToken(token.replace(consent, randomUUID()), secret), null);
  assert.equal(readEmailUnsubscribeToken(token, "weak"), null);
  const request = new Request("https://example.test/worker", { headers: { authorization: `Bearer ${secret}` } });
  assert.equal(authorizedEmailRequest(request, undefined), false);
  assert.equal(authorizedEmailRequest(request, "weak"), false);
  assert.equal(authorizedEmailRequest(request, secret), true);
  assert.equal(authorizedEmailRequest(new Request("https://example.test/worker"), secret), false);
});

const socket = process.env.FUNDME_APPLICATION_TEST_SOCKET;
const port = process.env.FUNDME_APPLICATION_TEST_PORT;
const execFileAsync = promisify(execFile);

async function sql(statement) {
  assert.ok(socket && statSync(resolve(socket, `.s.PGSQL.${port}`)).isSocket(), "Use a dedicated local PostgreSQL socket.");
  assert.match(port ?? "", /^[0-9]{4,5}$/);
  const { stdout } = await execFileAsync("psql", ["-XAtq", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
    "-h", socket, "-p", port, "-d", "fundme_application_test", "-c", statement]);
  return stdout.trim();
}
const owner = `email_test_${randomUUID()}`;
const other = `email_test_${randomUUID()}`;
const call = (query) => sql(`SET ROLE service_role; SELECT ${query};`);
const save = (actor, alerts, newsletter, mailbox = hash) => `public.save_fundme_email_preferences('${actor}', 'Bengaluru', 'hard_tech', 7, ${alerts}, ${newsletter}, '${mailbox}')`;
const hash = randomBytes(32).toString("hex");
const state = (id) => call(`state FROM public.fundme_email_jobs WHERE id = '${id}'`);

test("local PostgreSQL serializes jobs, rechecks recipient consent, and recovers lease and webhook outcomes", { skip: !socket }, async () => {
  assert.equal(await sql("SELECT coalesce(inet_server_addr()::text, 'local');"), "local");
  await assert.rejects(sql(`SET ROLE authenticated; SELECT ${save(owner, true, true)};`), /42501/);
  await assert.rejects(sql("SET ROLE anon; SELECT * FROM public.fundme_email_jobs;"), /42501/);
  await assert.rejects(sql(`SET ROLE authenticated; SELECT public.retry_fundme_email_job('operator', '${randomUUID()}', '${randomUUID()}');`), /42501/);

  await call(save(owner, true, true));
  await call(save(other, true, true));
  const consent = await call(`newsletter_consent FROM public.fundme_email_preferences WHERE owner = '${owner}'`);
  const alerts = await call(`alerts_consent FROM public.fundme_email_preferences WHERE owner = '${owner}'`);
  const version = await call(`updated_at FROM public.fundme_email_preferences WHERE owner = '${owner}'`);
  assert.equal(await call(`public.unsubscribe_fundme_email('${consent}', 'alerts')`), "f");

  const insert = `SET ROLE service_role; INSERT INTO public.fundme_email_jobs (owner,kind,event_key,consent,available_at)
    VALUES ('${owner}', 'newsletter', 'dedupe', '${consent}', '2000-01-01') ON CONFLICT DO NOTHING RETURNING id;`;
  const inserts = await Promise.all(Array.from({ length: 10 }, () => sql(insert)));
  const [id] = inserts.filter(Boolean);
  assert.equal(inserts.filter(Boolean).length, 1);
  const claims = await Promise.all(Array.from({ length: 10 }, () => call(`id || ':' || lease FROM public.claim_fundme_email_jobs(1)`)));
  const receipts = claims.filter((claim) => claim.startsWith(`${id}:`));
  assert.equal(receipts.length, 1);
  const lease = receipts[0].split(":")[1];
  assert.equal(await call(`public.unsubscribe_fundme_email('${consent}', 'newsletter')`), "t");
  assert.equal(await call(`public.transition_fundme_email_job('${id}', '${lease}', 'dispatching', NULL, NULL, '${hash}', '${version}')`), "f");
  assert.equal(await state(id), "skipped");
  assert.equal(await call(`alerts_consent FROM public.fundme_email_preferences WHERE owner = '${owner}'`), alerts);
  assert.equal(await call(`newsletter_consent IS NOT NULL FROM public.fundme_email_preferences WHERE owner = '${other}'`), "t");
  await call(save(owner, true, true));
  assert.equal(await call(`public.unsubscribe_fundme_email('${consent}', 'newsletter')`), "f");

  const welcome = await sql(`INSERT INTO public.startup_profiles(clerk_user_id, startup_name) VALUES ('${owner}', 'Test');
    UPDATE public.fundme_email_jobs SET available_at = '1990-01-01' WHERE owner = '${owner}' AND kind = 'welcome' RETURNING id;`);
  const first = await call(`lease FROM public.claim_fundme_email_jobs(1) WHERE id = '${welcome}'`);
  await sql(`UPDATE public.fundme_email_jobs SET lease_until = now() - interval '1 second' WHERE id = '${welcome}';`);
  const second = await call(`lease FROM public.claim_fundme_email_jobs(1) WHERE id = '${welcome}'`);
  assert.notEqual(first, second);
  assert.equal(await call(`public.transition_fundme_email_job('${welcome}', '${first}', 'dispatching', NULL, NULL, '${hash}')`), "f");
  assert.equal(await call(`public.transition_fundme_email_job('${welcome}', '${second}', 'dispatching', NULL, NULL, '${hash}')`), "t");
  await sql(`UPDATE public.fundme_email_jobs SET lease_until = now() - interval '1 second' WHERE id = '${welcome}';`);
  await call("id FROM public.claim_fundme_email_jobs(1)");
  assert.equal(await state(welcome), "unknown");
  assert.equal(await call(`public.record_fundme_email_webhook('${welcome}', '${"b".repeat(64)}', 'hard_bounce', 'm-test')`), "f");
  assert.equal(await call(`public.record_fundme_email_webhook('${welcome}', '${hash}', 'hard_bounce', 'm-test')`), "t");
  assert.equal(await call(`public.record_fundme_email_webhook('${welcome}', '${hash}', 'request', 'm-test')`), "t");
  assert.equal(await state(welcome), "sent");
  assert.equal(await call(`failure FROM public.fundme_email_jobs WHERE id = '${welcome}'`), "hard_bounce");
  assert.equal(await call(`reason FROM public.fundme_email_suppression WHERE email_hash = '${hash}'`), "hard_bounce");

  const retryId = await sql(`INSERT INTO public.fundme_email_jobs(owner,kind,event_key,available_at,attempts)
    VALUES ('${owner}','payment_failed','retry-test','2000-01-01',3) RETURNING id;`);
  const retryLease = await call(`lease FROM public.claim_fundme_email_jobs(1) WHERE id = '${retryId}'`);
  assert.equal(await call(`public.transition_fundme_email_job('${retryId}', '${retryLease}', 'retry', 'known_refusal')`), "t");
  assert.equal(await state(retryId), "dead");
  assert.equal(await call(`public.retry_fundme_email_job('operator', '${randomUUID()}', '${welcome}')`), "f");
  assert.equal(await call(`public.retry_fundme_email_job('operator', '${randomUUID()}', '${retryId}')`), "t");
  assert.equal(await state(retryId), "queued");
});

test("first-save dispatch deduplicates concurrent sends without changing the delivery record", { skip: !socket }, async () => {
  const id = await sql(`INSERT INTO public.assessments
    (clerk_user_id, claim_token, readiness_score, verdict, confidence, completion_state, evidence_coverage, rubric_version)
    VALUES ('${owner}', '${randomUUID()}', 55, 'Synthetic', 'medium', 'complete', 45, 'test') RETURNING id;`);
  const target = randomBytes(32).toString("hex");
  assert.equal(await call(`public.begin_fundme_assessment_email('${id}', '${other}', '${target}') IS NULL`), "t");
  const begin = `public.begin_fundme_assessment_email('${id}', '${owner}', '${target}')`;
  const claims = await Promise.all(Array.from({ length: 10 }, () => call(begin)));
  assert.equal(claims.filter(Boolean).length, 1);
  const attempt = claims.find(Boolean);
  assert.equal(await sql(`SELECT first_save_email_sent_at IS NULL FROM public.assessments WHERE id = '${id}';`), "t");
  assert.equal(await call(`public.record_fundme_assessment_email_webhook('${id}', '${attempt}', '${hash}', 'spam', 'test-id')`), "f");
  assert.equal(await call(`public.record_fundme_assessment_email_webhook('${id}', '${attempt}', '${target}', 'request', 'test-id')`), "t");
  assert.equal(await call(`public.finish_fundme_assessment_email('${id}', '${attempt}', 'refused', NULL)`), "f");
  assert.equal(await call(`${begin} IS NULL`), "t");
  assert.equal(await sql(`SELECT first_save_email_provider_id FROM public.assessments WHERE id = '${id}';`), "test-id");
});

test("checking old evidence does not republish a listing", () => {
  const listing = officialOpportunities.find((item) => item.slug === "entrepreneur-first-bangalore");
  assert.ok(listing);
  const reviewed = { ...listing, checkedAt: "2026-11-30T08:00:00Z" };
  for (const [published, expected] of [
    ["2026-11-01T08:00:00Z", false],
    ["2026-11-29T08:00:00Z", true],
    ["2026-12-02T08:00:00Z", false],
    [undefined, false],
  ]) {
    const [item] = digestOpportunities(optedIn, profile, date, [{ ...reviewed, firstPublishedAt: published }]);
    assert.equal(item?.isNew, expected);
  }
});

test("local PostgreSQL binds queued consent to the mailbox and requeues only unsent obsolete generations", { skip: !socket }, async () => {
  const actor = `email_consent_${randomUUID()}`;
  const mailboxA = randomBytes(32).toString("hex");
  const mailboxB = randomBytes(32).toString("hex");
  const prefs = async () => JSON.parse(await call(`to_jsonb(p) FROM public.fundme_email_preferences p WHERE owner = '${actor}'`));
  const queue = (version, keys) => call(`public.queue_fundme_email_updates('${actor}', '${version}', '${JSON.stringify(keys.map((key) => ({ kind: "newsletter", key })))}')`);
  const job = async (key) => JSON.parse(await call(`to_jsonb(j) FROM public.fundme_email_jobs j WHERE owner = '${actor}' AND event_key = '${key}'`));

  await call(save(actor, true, true, mailboxA));
  const original = await prefs();
  const keys = ["mailbox", "withdrawn", "sent", "unknown", "dispatching", "leased"];
  assert.equal(await queue(original.updated_at, keys), "6");
  assert.equal(await queue(original.updated_at, keys), "0");
  const current = await job("mailbox");
  const lease = randomUUID();
  await sql(`UPDATE public.fundme_email_jobs SET state = 'leased', lease = '${lease}', lease_until = now() + interval '1 minute'
    WHERE id = '${current.id}';`);
  assert.equal(await call(`public.transition_fundme_email_job('${current.id}', '${lease}', 'dispatching', NULL, NULL, '${mailboxB}', '${original.updated_at}')`), "f");
  assert.equal(await state(current.id), "skipped");
  await sql(`UPDATE public.fundme_email_jobs SET state = event_key,
    lease = CASE WHEN event_key IN ('dispatching','leased') THEN gen_random_uuid() END,
    lease_until = CASE WHEN event_key IN ('dispatching','leased') THEN now() + interval '1 minute' END
    WHERE owner = '${actor}' AND event_key IN ('sent','unknown','dispatching','leased');`);
  const obsoleteLease = await job("leased");

  await call(save(actor, true, false, mailboxA));
  await call(save(actor, true, true, mailboxA));
  const reopt = await prefs();
  assert.equal(reopt.alerts_consent, original.alerts_consent);
  assert.notEqual(reopt.newsletter_consent, original.newsletter_consent);
  assert.equal(await queue(original.updated_at, keys), "0");
  assert.equal(await queue(reopt.updated_at, keys), "3");
  assert.equal(await call(`public.transition_fundme_email_job('${obsoleteLease.id}', '${obsoleteLease.lease}', 'dispatching', NULL, NULL, '${mailboxA}', '${reopt.updated_at}')`), "f");
  for (const key of ["mailbox", "withdrawn", "leased"]) {
    const requeued = await job(key);
    assert.equal(requeued.consent, reopt.newsletter_consent);
    assert.equal(requeued.state, "queued");
    assert.equal(requeued.attempts, 0);
  }
  for (const key of ["sent", "unknown", "dispatching"]) {
    const preserved = await job(key);
    assert.equal(preserved.consent, original.newsletter_consent);
    assert.equal(preserved.state, key);
  }

  await call(save(actor, true, true, mailboxB));
  const changed = await prefs();
  assert.equal(changed.recipient_hash, mailboxB);
  assert.notEqual(changed.alerts_consent, reopt.alerts_consent);
  assert.notEqual(changed.newsletter_consent, reopt.newsletter_consent);
  assert.equal(await call(`public.unsubscribe_fundme_email('${reopt.newsletter_consent}', 'newsletter')`), "f");
  assert.equal(await queue(changed.updated_at, keys), "3");
  const rebound = await job("mailbox");
  await sql(`UPDATE public.fundme_email_jobs SET state = 'leased', lease = '${lease}', lease_until = now() + interval '1 minute'
    WHERE id = '${rebound.id}';`);
  assert.equal(await call(`public.transition_fundme_email_job('${rebound.id}', '${lease}', 'dispatching', NULL, NULL, '${mailboxB}', '${changed.updated_at}')`), "t");
});
