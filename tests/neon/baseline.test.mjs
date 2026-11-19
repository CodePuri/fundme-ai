import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const socket = process.env.FUNDME_NEON_TEST_SOCKET;
const database = process.env.FUNDME_NEON_TEST_DATABASE || "fundme_neon";
const role = "fundme_runtime";

function sql(statement, user = role) {
  assert.ok(socket && statSync(resolve(socket, ".s.PGSQL.5432")).isSocket());
  const result = spawnSync("psql", [
    "-XAtq", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
    "-h", socket, "-p", "5432", "-d", database, "-U", user, "-c", statement,
  ], { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}

test("Neon ships a versioned migration and separate catalog seed", () => {
  for (const file of ["001-bootstrap.sql", "001-schema.sql", "001-seed.sql", "001-privileges.sql", "002-onboarding-owner-key.sql", "003-assessment-token-ownership.sql", "migrate.sh"]) {
    assert.ok(existsSync(new URL(`../../database/neon/${file}`, import.meta.url)), file);
  }
});

test("runtime login has no elevated attributes, helper access or role membership", { skip: !socket }, () => {
  assert.equal(sql("SELECT session_user, current_user"), "fundme_runtime|fundme_runtime");
  assert.equal(sql("SELECT rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls FROM pg_roles WHERE rolname = current_user"), "f");
  assert.equal(sql("SELECT count(*) FROM pg_auth_members WHERE member = (current_user::regrole)::oid"), "0");
  assert.throws(() => sql("SELECT * FROM public.fundme_opportunity_versions"), /42501/);
  assert.throws(() => sql("SELECT public.create_funding_application('owner','slug','Title','slug','https://example.org')"), /42501/);
});

test("an unrelated login cannot use a forged service claim", { skip: !socket }, () => {
  assert.throws(() => sql(`SET request.jwt.claims = '{"role":"service_role"}'; SELECT public.rpc_get_latest_assessment('owner')`, "fundme_untrusted"), /42501/);
});

test("runtime reads the seeded catalog and empty email claim sets", { skip: !socket }, () => {
  assert.equal(sql("SELECT count(*) FROM jsonb_array_elements(public.read_fundme_opportunity_catalog()) item WHERE item->>'catalogSeed' = 'true'"), "30");
  assert.equal(sql("SELECT count(*) FROM public.claim_fundme_email_jobs(25)"), "0");
});

test("runtime cannot create database objects, inherit the owner or run future functions", { skip: !socket }, () => {
  assert.equal(sql(`SELECT has_database_privilege(current_user, current_database(), 'CREATE'),
    has_database_privilege(current_user, current_database(), 'TEMPORARY'),
    has_schema_privilege(current_user, 'public', 'CREATE'),
    pg_has_role(current_user, 'fundme_migrator', 'MEMBER')`), "f|f|f|f");
  assert.equal(sql(`BEGIN;
    CREATE FUNCTION public.neon_test_future_function() RETURNS boolean LANGUAGE sql AS 'SELECT true';
    SELECT has_function_privilege('fundme_untrusted', 'public.neon_test_future_function()', 'EXECUTE'),
      has_function_privilege('fundme_runtime', 'public.neon_test_future_function()', 'EXECUTE');
    ROLLBACK`, "fundme_migrator"), "f|f");
  assert.equal(sql(`SELECT count(*) FROM pg_proc
    WHERE pronamespace = 'public'::regnamespace AND has_function_privilege(oid, 'EXECUTE')`, "fundme_untrusted"), "0");
  for (const query of [
    "SELECT public.reserve_application_credit(NULL, NULL)",
    "SELECT public.capture_fundme_email_event()",
    "SELECT raw_session FROM public.assessments LIMIT 1",
    "UPDATE public.fundme_email_preferences SET recipient_hash = NULL",
    "SELECT lease FROM public.fundme_email_jobs LIMIT 1",
    "SELECT * FROM fundme_migrations.applied",
  ]) assert.throws(() => sql(query), /42501/);
});

test("assessment share creation uses pgcrypto and keeps claim and owner checks", { skip: !socket }, () => {
  const owner = `assessment_${randomUUID()}`;
  const other = `assessment_${randomUUID()}`;
  const claim = randomUUID();
  const id = sql(`SELECT public.rpc_save_assessment('${claim}', NULL, 'Test founder', 'Test startup', NULL, '{}')->>'id'`);
  assert.throws(() => sql(`SELECT public.rpc_create_or_get_share_token('${id}', '${randomUUID()}', NULL)`), /claim_token required/);
  const create = (actor) => sql(`SELECT public.rpc_create_or_get_share_token('${id}', '${claim}', ${actor})->>'shareToken'`);
  const token = create("NULL");
  assert.match(token, /^sh_[0-9a-f]{24}$/);
  assert.equal(sql(`SELECT public.rpc_claim_assessment('${owner}', '${claim}')->>'assessmentId'`), id);
  assert.throws(() => sql(`SELECT public.rpc_claim_assessment('${other}', '${claim}')`), /already been claimed/);
  assert.throws(() => create(`'${other}'`), /only the assessment owner/);
  assert.equal(create(`'${owner}'`), token);
  assert.equal(sql(`SELECT public.get_public_share_report('${token}')->>'startupName'`), "Test startup");
  assert.equal(sql("SELECT public.get_public_share_report('absent') IS NULL"), "t");

  const mark = (actor) => sql(`UPDATE public.assessments
    SET first_save_email_sent_at = '2026-11-19T00:00:00.123456Z', first_save_email_provider_id = 'synthetic'
    WHERE id = '${id}' AND clerk_user_id = '${actor}' AND first_save_email_sent_at IS NULL RETURNING id`);
  assert.equal(mark(other), "");
  assert.equal(mark(owner), id);
  assert.equal(mark(owner), "");
});

test("daily scan sees eligible owners and preserves microseconds in its compare-and-set", { skip: !socket }, () => {
  const owner = `scan_${randomUUID()}`;
  const consent = randomUUID();
  const exact = "2026-11-19T00:00:00.123456Z";
  const stale = "2026-11-19T00:00:00.123000Z";
  const hash = "f".repeat(64);
  sql(`INSERT INTO public.fundme_email_preferences (owner, recipient_hash, newsletter_consent, updated_at)
    VALUES ('${owner}', '${hash}', '${consent}', '${exact}')`, "fundme_migrator");
  assert.equal(sql(`SELECT owner FROM public.fundme_email_preferences WHERE (alerts_consent IS NOT NULL OR newsletter_consent IS NOT NULL)
    AND (scanned_on IS NULL OR scanned_on < '2026-11-19') ORDER BY scanned_on NULLS FIRST, owner LIMIT 50`), owner);
  const scan = (version) => sql(`UPDATE public.fundme_email_preferences SET scanned_on = '2026-11-19'
    WHERE owner = '${owner}' AND updated_at = '${version}' RETURNING owner`);
  assert.equal(scan(stale), "");
  assert.equal(scan(exact), owner);
  const queue = (version, jobs) => sql(`SELECT public.queue_fundme_email_updates('${owner}', '${version}', '${JSON.stringify(jobs)}')`);
  const jobs = [
    { kind: "newsletter", key: "neon-fixture-one" },
    { kind: "newsletter", key: "neon-fixture-two" },
  ];
  assert.equal(queue(stale, jobs), "0");
  assert.equal(queue(exact, jobs), "2");
  assert.equal(queue(exact, jobs), "0");
  assert.equal(sql(`SELECT count(*) FROM public.claim_fundme_email_jobs(25) WHERE owner = '${owner}'`), "2");
});

test("runtime can execute the required onboarding, analytics and operator SQL", { skip: !socket }, () => {
  const owner = `onboarding_${randomUUID()}`;
  const upsert = (name, actor = owner) => sql(`INSERT INTO public.onboarding_submissions (clerk_user_id, email, name)
    VALUES ('${actor}', 'owner@example.test', '${name}')
    ON CONFLICT (clerk_user_id) DO UPDATE SET email = 'owner@example.test', name = '${name}' RETURNING id`);
  const id = upsert("First");
  assert.equal(upsert("Updated"), id);
  assert.notEqual(upsert("Other", `onboarding_${randomUUID()}`), id);
  assert.equal(sql(`SELECT id FROM public.onboarding_submissions WHERE clerk_user_id = '${owner}'`), id);
  assert.equal(sql(`SELECT name FROM public.onboarding_submissions WHERE id = '${id}'`, "fundme_migrator"), "Updated");
  assert.equal(sql(`SELECT count(*) FROM public.startup_profiles WHERE clerk_user_id = '${owner}'`), "0");
  assert.throws(() => sql("SELECT email FROM public.onboarding_submissions LIMIT 1"), /42501/);

  sql(`INSERT INTO public.analytics_events (event_name, session_id, clerk_user_id, properties)
    VALUES ('neon_fixture_event', NULL, '${owner}', '{}')`);
  sql(`INSERT INTO public.fundme_email_operator_audit (request_id, actor, action)
    VALUES ('${randomUUID()}', '${owner}', 'preview')`);
  assert.throws(() => sql("SELECT * FROM public.fundme_email_operator_audit"), /42501/);
  assert.equal(sql("SELECT count(id) FROM public.fundme_assessment_email_dispatches WHERE outcome = 'refused'"), "0");
});
