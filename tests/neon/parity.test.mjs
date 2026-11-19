import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const historical = process.env.FUNDME_NEON_HISTORY_SOCKET;
const neon = process.env.FUNDME_NEON_TEST_SOCKET;
const enabled = Boolean(historical && neon);

function localArgs(socket, database, user) {
  assert.ok(statSync(resolve(socket, ".s.PGSQL.5432")).isSocket(), "Use a local PostgreSQL test socket.");
  return ["-h", socket, "-p", "5432", "-d", database, "-U", user];
}

const historyArgs = () => localArgs(historical, "fundme_application_test", "postgres");
const neonArgs = () => localArgs(neon, process.env.FUNDME_NEON_PARITY_DATABASE || "fundme_neon_pristine", "fundme_migrator");
const query = (args, statement) => execFileSync("psql", [
  "-XAtq", "-v", "ON_ERROR_STOP=1", ...args, "-c", statement,
], { encoding: "utf8" }).trim();

function dump(args) {
  return execFileSync("pg_dump", [
    ...args, "--schema=public", "--schema-only", "--no-owner", "--no-acl", "--no-comments",
  ], { encoding: "utf8" })
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line && !line.startsWith("--") && !line.startsWith("\\restrict ")
      && !line.startsWith("\\unrestrict ") && !line.startsWith("CREATE POLICY "))
    .join("\n");
}

test("clean baseline changes only the historical provider authorization definitions", { skip: !enabled }, () => {
  const history = dump(historyArgs());
  const obsoleteChecks = /^  v_role text :=.*request\.jwt\.claims.*\n|^  IF \(v_role IS NULL .*?'postgres' THEN\n    RAISE EXCEPTION 'Access denied: private RPC.*?;\n  END IF;\n/gm;
  const unpinnedDefiner = /SECURITY DEFINER\n    AS \$\$/g;
  assert.equal(history.match(obsoleteChecks)?.length, 14);
  assert.equal(history.match(unpinnedDefiner)?.length, 8);
  const expected = history.replace(obsoleteChecks, "")
    .replace(unpinnedDefiner, () => "SECURITY DEFINER\n    SET search_path TO ''\n    AS $$")
    .replace("encode(gen_random_bytes(", "encode(fundme_extensions.gen_random_bytes(");
  const target = dump(neonArgs());
  const onboardingKey = "ALTER TABLE ONLY public.onboarding_submissions\n    ADD CONSTRAINT onboarding_submissions_clerk_user_id_key UNIQUE (clerk_user_id);\n";
  assert.ok(target.includes(onboardingKey), "Migration 002 supplies the onboarding upsert key");
  assert.equal(target.replace(onboardingKey, ""), expected);
});

test("all function argument, return, default and set-returning signatures match history", { skip: !enabled }, () => {
  const signatures = `SELECT p.proname, pg_get_function_identity_arguments(p.oid), pg_get_function_arguments(p.oid),
    pg_get_function_result(p.oid), p.proretset, p.pronargdefaults
    FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND NOT EXISTS (
      SELECT 1 FROM pg_depend WHERE classid = 'pg_proc'::regclass AND objid = p.oid AND deptype = 'e'
    ) ORDER BY 1, 2`;
  assert.equal(query(neonArgs(), signatures), query(historyArgs(), signatures));
});

test("initial catalog seed preserves every reviewed record, alias, version link and audit fact", { skip: !enabled }, () => {
  // Version and request UUIDs were randomly allocated by the reference replay.
  // Compare their relationships by the seed version's cycle and publication time.
  const snapshot = `SET TIME ZONE 'UTC';
    SELECT 'cycle', (to_jsonb(c) - 'active_version') ||
      jsonb_build_object('active_version', to_jsonb(v) - 'id') FROM public.fundme_opportunity_cycles c
      JOIN public.fundme_opportunity_versions v ON v.id = c.active_version ORDER BY c.slug;
    SELECT 'version', to_jsonb(v) - 'id' FROM public.fundme_opportunity_versions v ORDER BY slug, published_at;
    SELECT 'alias', to_jsonb(a) FROM public.fundme_opportunity_aliases a ORDER BY alias;
    SELECT 'audit', (to_jsonb(a) - 'request_id' - 'version') ||
      jsonb_build_object('version', to_jsonb(v) - 'id') FROM public.fundme_opportunity_audit a
      JOIN public.fundme_opportunity_versions v ON v.id = a.version ORDER BY a.slug;`;
  assert.equal(query(neonArgs(), snapshot), query(historyArgs(), snapshot));
});
