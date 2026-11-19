import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { statSync } from "node:fs";
import { registerHooks } from "node:module";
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

const neon = process.env.FUNDME_APPLICATION_TEST_NEON === "1";

async function sql(statement, role) {
  const connection = neon ? ["-U", role === "service_role" ? "fundme_runtime"
    : role ? "fundme_untrusted" : "fundme_migrator"] : [];
  const query = role && !neon ? `SET ROLE ${role}; ${statement}` : statement;
  assert.ok(socket && statSync(resolve(socket, `.s.PGSQL.${port}`)).isSocket(), "Use a dedicated local PostgreSQL socket.");
  assert.match(port ?? "", /^[0-9]{4,5}$/);
  const { stdout } = await execFileAsync("psql", ["-XAtq", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
    "-h", socket, "-p", port, "-d", neon ? "fundme_neon" : "fundme_application_test", ...connection, "-c", query]);
  return stdout.trim();
}
const owner = `email_test_${randomUUID()}`;
const other = `email_test_${randomUUID()}`;
const call = (query) => sql(`SELECT ${query};`, "service_role");
const save = (actor, alerts, newsletter, mailbox = hash) => `public.save_fundme_email_preferences('${actor}', 'Bengaluru', 'hard_tech', 7, ${alerts}, ${newsletter}, '${mailbox}', (SELECT updated_at FROM public.fundme_email_preferences WHERE owner = '${actor}'))`;
const hash = randomBytes(32).toString("hex");
const state = (id) => call(`state FROM public.fundme_email_jobs WHERE id = '${id}'`);

test("local PostgreSQL serializes jobs, rechecks recipient consent, and recovers lease and webhook outcomes", { skip: !socket }, async () => {
  assert.equal(await sql("SELECT coalesce(inet_server_addr()::text, 'local');"), "local");
  await assert.rejects(sql(`SELECT ${save(owner, true, true)};`, "authenticated"), /42501/);
  await assert.rejects(sql("SELECT * FROM public.fundme_email_jobs;", "anon"), /42501/);
  await assert.rejects(sql(`SELECT public.retry_fundme_email_job('operator', '${randomUUID()}', '${randomUUID()}');`, "authenticated"), /42501/);

  await call(save(owner, true, true));
  await call(save(other, true, true));
  const consent = await call(`newsletter_consent FROM public.fundme_email_preferences WHERE owner = '${owner}'`);
  const alerts = await call(`alerts_consent FROM public.fundme_email_preferences WHERE owner = '${owner}'`);
  const version = await call(`updated_at FROM public.fundme_email_preferences WHERE owner = '${owner}'`);
  assert.equal(await call(`public.unsubscribe_fundme_email('${consent}', 'alerts')`), "f");

  const insert = `INSERT INTO public.fundme_email_jobs (owner,kind,event_key,consent,available_at)
    VALUES ('${owner}', 'newsletter', 'dedupe', '${consent}', '2000-01-01') ON CONFLICT DO NOTHING RETURNING id;`;
  const inserts = await Promise.all(Array.from({ length: 10 }, () => sql(insert, neon ? undefined : "service_role")));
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
  assert.equal(await sql(`SELECT reason FROM public.fundme_email_suppression WHERE email_hash = '${hash}'`, neon ? undefined : "service_role"), "hard_bounce");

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
  const job = async (key) => JSON.parse(await sql(`SELECT to_jsonb(j) FROM public.fundme_email_jobs j WHERE owner = '${actor}' AND event_key = '${key}'`, neon ? undefined : "service_role"));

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

function emailRouteFixtures(context, fixture) {
  const project = new URL("../../", import.meta.url);
  const modules = {
    "@clerk/nextjs/server": "export const auth = () => globalThis.fundmeEmailFixtures.auth(); export const clerkClient = () => globalThis.fundmeEmailFixtures.clerkClient(); export const currentUser = () => globalThis.fundmeEmailFixtures.currentUser();",
    "@/lib/assessment/database": "export const getSupabaseAdmin = () => globalThis.fundmeEmailFixtures.getSupabaseAdmin();",
    "@/lib/opportunities/server": "export const readStartupProfile = () => null;",
  };
  const hooks = registerHooks({
    resolve(specifier, options, next) {
      if (Object.hasOwn(modules, specifier)) {
        return { url: `data:text/javascript,${encodeURIComponent(modules[specifier])}`, shortCircuit: true };
      }
      if (specifier === "next/server") return next("next/server.js", options);
      if (specifier.startsWith("@/")) return next(new URL(`${specifier.slice(2)}.ts`, project).href, options);
      if (specifier.startsWith(".") && options.parentURL?.startsWith(project.href) && !options.parentURL.includes("/node_modules/") && !/\.[a-z]+$/.test(specifier)) {
        return next(`${specifier}.ts`, options);
      }
      return next(specifier, options);
    },
  });
  globalThis.fundmeEmailFixtures = fixture;
  context.after(() => { hooks.deregister(); delete globalThis.fundmeEmailFixtures; });
  for (const [key, value] of Object.entries({
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "synthetic",
    CLERK_SECRET_KEY: "synthetic",
    FUNDME_EMAIL_UNSUBSCRIBE_SECRET: secret,
    CRON_SECRET: secret,
    BREVO_WEBHOOK_SECRET: secret,
    BREVO_API_KEY: "synthetic",
    BREVO_FROM_EMAIL: "notifications@email.tryfundme.in",
    NEXT_PUBLIC_APP_URL: "https://fundme.example.test",
  })) {
    const previous = process.env[key];
    process.env[key] = value;
    context.after(() => previous === undefined ? delete process.env[key] : process.env[key] = previous);
  }
}

test("preference and unsubscribe HTTP handlers reject stale snapshots against PostgreSQL", { skip: !socket }, async (context) => {
  const user = {
    id: `email_routes_${randomUUID()}`,
    primaryEmailAddress: { id: "synthetic-primary", emailAddress: "preferences@example.test", verification: { status: "verified" } },
  };
  const preferencesRow = async () => {
    const row = await call(`to_jsonb(p) FROM public.fundme_email_preferences p WHERE owner = '${user.id}'`);
    return row ? JSON.parse(row) : null;
  };
  const db = {
    from(name) {
      assert.equal(name, "fundme_email_preferences");
      return { select: () => ({ eq: () => ({ async maybeSingle() { return { data: await preferencesRow() }; } }) }) };
    },
    async rpc(name, args) {
      assert.ok(["save_fundme_email_preferences", "unsubscribe_fundme_email"].includes(name));
      const literal = (value) => typeof value === "string" ? `'${value.replaceAll("'", "''")}'` : String(value);
      const entry = Object.entries(args).map(([key, value]) => `${key} => ${literal(value)}`).join(", ");
      const result = await call(`public.${name}(${entry})`);
      return { data: name === "unsubscribe_fundme_email" ? result === "t" : result ? JSON.parse(result) : null };
    },
  };
  emailRouteFixtures(context, { auth: () => ({ userId: user.id }), currentUser: () => user, getSupabaseAdmin: () => db });

  const preferences = await import("../../app/api/email/preferences/route.ts");
  const unsubscribe = await import("../../app/email/unsubscribe/[token]/route.ts");
  const save = (body) => preferences.PUT(new Request("https://fundme.example.test/api/email/preferences", {
    method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  }));
  const unsubscribeLink = (generation) => {
    const token = emailUnsubscribeToken(generation, "newsletter", secret);
    const url = `https://fundme.example.test/email/unsubscribe/${token}`;
    const routeContext = { params: Promise.resolve({ token }) };
    return {
      get: () => unsubscribe.GET(new Request(url), routeContext),
      post: () => unsubscribe.POST(new Request(url, { method: "POST" }), routeContext),
    };
  };
  async function assertInactive(response) {
    assert.equal(response.status, 410);
    const page = await response.text();
    assert.match(page, /Unsubscribe link is no longer active/);
    assert.match(page, /href="\/app\/settings"/);
  }

  const empty = await (await preferences.GET()).json();
  assert.equal(empty.revision, null);
  assert.equal(empty.newsletter, false);
  assert.equal((await save({ ...empty, revision: undefined })).status, 400);
  const creates = await Promise.all([save({ ...empty, newsletter: true }), save({ ...empty, newsletter: true })]);
  assert.deepEqual(creates.map(({ status }) => status).sort(), [200, 409]);
  const cached = await creates.find(({ ok }) => ok).json();
  const original = (await preferencesRow()).newsletter_consent;
  const oldLink = unsubscribeLink(original);
  assert.equal((await oldLink.get()).status, 200);
  assert.equal((await preferencesRow()).newsletter_consent, original);
  const success = await oldLink.post();
  assert.equal(success.status, 200);
  assert.match(await success.text(), /<h1>Unsubscribed<\/h1>/);
  await assertInactive(await oldLink.post());
  assert.equal((await save({ ...cached, city: "Pune" })).status, 409);

  const current = await (await preferences.GET()).json();
  assert.equal(current.newsletter, false);
  assert.equal(current.city, cached.city);
  assert.notEqual(current.revision, cached.revision);
  assert.equal((await save({ ...current, city: "Pune", newsletter: true })).status, 200);
  const optedBackIn = await preferencesRow();
  assert.notEqual(optedBackIn.newsletter_consent, original);
  assert.equal(optedBackIn.city, "Pune");
  await assertInactive(await oldLink.post());
  assert.equal((await preferencesRow()).newsletter_consent, optedBackIn.newsletter_consent);
});

test("cron waits for a sibling send and final transition before returning a batch failure", { timeout: 3000 }, async (context) => {
  const providerRequested = Promise.withResolvers();
  const providerResponse = Promise.withResolvers();
  const finalTransition = Promise.withResolvers();
  const finalAcknowledgement = Promise.withResolvers();
  const jobs = ["failed", "sibling"].map((id) => ({ id, owner: id, kind: "welcome", lease: "synthetic-lease" }));
  const db = {
    from: () => {
      const query = {
        select: () => query, order: () => query, limit: () => query, or: () => query,
        returns: async () => ({ data: [] }),
      };
      return query;
    },
    async rpc(name, args) {
      if (name === "claim_fundme_email_jobs") return { data: jobs };
      assert.equal(name, "transition_fundme_email_job");
      if (args.p_id === "failed") throw new Error("Injected transition failure");
      if (args.p_state === "dispatching") return { data: true };
      assert.equal(args.p_state, "sent");
      assert.equal(args.p_provider, "synthetic-provider-id");
      finalTransition.resolve();
      await finalAcknowledgement.promise;
      return { data: true };
    },
  };
  emailRouteFixtures(context, {
    getSupabaseAdmin: () => db,
    clerkClient: () => ({ users: { getUserList: () => ({ data: jobs.map(({ owner }) => ({
      id: owner, primaryEmailAddress: { emailAddress: `${owner}@example.test`, verification: { status: "verified" } },
    })) }) } }),
  });
  context.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.brevo.com/v3/smtp/email");
    assert.deepEqual(JSON.parse(options.body).to, [{ email: "sibling@example.test" }]);
    providerRequested.resolve();
    return providerResponse.promise;
  });
  const { GET } = await import("../../app/api/cron/email/route.ts");
  let returned = false;
  const response = GET(new Request("https://fundme.example.test/api/cron/email", {
    headers: { authorization: `Bearer ${secret}` },
  })).then((result) => { returned = true; return result; });

  await Promise.race([providerRequested.promise, response]);
  await new Promise(setImmediate);
  assert.equal(returned, false);
  providerResponse.resolve(Response.json({ messageId: "synthetic-provider-id" }, { status: 201 }));
  await Promise.race([finalTransition.promise, response]);
  await new Promise(setImmediate);
  assert.equal(returned, false);
  finalAcknowledgement.resolve();
  assert.equal((await response).status, 503);
});
