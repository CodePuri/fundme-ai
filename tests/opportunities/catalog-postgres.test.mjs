import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { promisify } from "node:util";
import test from "node:test";

const socket = process.env.FUNDME_APPLICATION_TEST_SOCKET;
const port = process.env.FUNDME_APPLICATION_TEST_PORT;
const run = promisify(execFile);

async function sql(statement, role = "service_role") {
  assert.ok(statSync(resolve(socket, `.s.PGSQL.${port}`)).isSocket());
  const { stdout } = await run("psql", ["-XAtq", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
    "-h", socket, "-p", port, "-d", "fundme_application_test", "-c", `SET ROLE ${role}; ${statement}`]);
  return stdout.trim();
}

const quote = (value) => value == null ? "NULL" : `'${value.replaceAll("'", "''")}'`;
const request = () => randomUUID();
const databaseTime = () => sql(`SELECT to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"');`);
const publish = (id, version, record, evidence, requestId = request()) =>
  `public.publish_fundme_opportunity('catalog-operator', ${quote(requestId)}, ${quote(id)}, ${quote(version)}, ${quote(JSON.stringify(record))}, ${quote(JSON.stringify(evidence))})`;
const recheck = (slug, version, ok) => `public.recheck_fundme_opportunity('catalog-operator', '${request()}', '${slug}', '${version}', ${quote(JSON.stringify({ ok, sourceUrl: "https://example.org/official", outcome: ok ? "candidate" : "http_error", hash: ok ? "a".repeat(64) : null, status: ok ? 200 : 404 }))})`;
const row = (slug) => `(SELECT item FROM jsonb_array_elements(public.read_fundme_opportunity_catalog()) item WHERE item->>'slug' = '${slug}')`;

test("catalog seeds reviewed records and prevents browser roles from publishing or inspecting operator history", { skip: !socket }, async () => {
  assert.equal(await sql("SELECT count(*) FROM jsonb_array_elements(public.read_fundme_opportunity_catalog()) item WHERE item->>'catalogSeed' = 'true';"), "30");
  assert.equal(await sql(`SELECT ${row("sosv-hax")}->'intake'->>'url';`), "https://sosv.com/apply/sosv/");
  assert.notEqual(await sql(`SELECT ${row("sosv-hax")}->>'catalogVersion';`), await sql(`SELECT ${row("sosv-indiebio")}->>'catalogVersion';`));
  await assert.rejects(sql("SELECT public.read_fundme_opportunity_catalog();", "anon"), /42501/);
  await assert.rejects(sql("SELECT public.read_fundme_opportunity_history('y-combinator');", "authenticated"), /42501/);
  await assert.rejects(sql("SELECT * FROM public.fundme_opportunity_versions;"), /42501/);
  await assert.rejects(sql(`SELECT ${publish("yc-w26", null, {}, {})};`, "authenticated"), /42501/);
});

test("catalog preserves versions, rejects duplicate cycle identities and never extends eligibility on HTTP success", { skip: !socket }, async () => {
  const slug = `test-catalog-${randomUUID()}`;
  const checkedAt = await databaseTime();
  const evidence = { programKey: slug, cycleKey: "autumn-batch", reviewedAt: checkedAt, excerpt: "Official autumn cycle eligibility and open application terms.", sourceUrl: "https://example.org/official" };
  const record = { slug, name: "Test Catalog Cycle", checkedAt, sourceUrl: evidence.sourceUrl, intake: {status: "open", url: "https://example.org/apply"} };
  const requestId = request();
  const v1 = await sql(`SELECT ${publish(slug, null, record, evidence, requestId)}->>'version';`);
  assert.equal(await sql(`SELECT ${publish(slug, null, record, evidence, requestId)}->>'version';`), v1);
  await assert.rejects(sql(`SELECT ${publish(slug, null, {...record, name: "Changed replay"}, evidence, requestId)};`), /PT409/);
  await assert.rejects(sql(`SELECT ${publish(`${slug}-duplicate`, null, {...record, slug:`${slug}-duplicate`}, evidence)};`), /PT409/);
  await assert.rejects(sql(`SELECT ${publish("yc-w26", null, {...record, slug:"yc-w26"}, {...evidence, cycleKey:"new-cycle"})};`), /PT409/);
  const followOn = `${slug}-follow-on`;
  await assert.rejects(sql(`SELECT ${publish(followOn, null, {...record, slug: followOn}, {...evidence, cycleKey:"winter-batch"})};`), /PT409/);
  const distinct = await sql(`SELECT ${publish(followOn, null, {...record, slug: followOn}, {...evidence, cycleKey:"winter-batch",
    excerpt:"The official winter batch has a separate application window through the same portal."})}->>'version';`);
  assert.notEqual(distinct, v1);

  await sql(`SELECT ${recheck(slug, v1, true)};`);
  assert.equal(await sql(`SELECT ${row(slug)}->>'checkedAt';`), checkedAt);
  assert.equal(await sql(`SELECT ${row(slug)}->>'catalogVersion';`), v1);
  await sql(`SELECT ${recheck(slug, v1, false)};`);
  assert.equal(await sql(`SELECT ${row(slug)}->>'stale';`), "true");
  const updatedAt = await databaseTime();
  const v2 = await sql(`SELECT ${publish(slug, v1, {...record, checkedAt: updatedAt, intake:{...record.intake, url:"https://example.org/new-portal"}}, {...evidence, reviewedAt: updatedAt})}->>'version';`);
  assert.notEqual(v1, v2);
  await assert.rejects(sql(`SELECT ${recheck(slug, v1, false)};`), /PT409/);
  assert.equal(await sql(`SELECT ${row(slug)}->>'stale';`), "false");
  assert.equal(await sql(`SELECT jsonb_array_length(public.read_fundme_opportunity_history('${slug}')->'versions');`), "2");
  assert.equal(await sql(`SELECT public.read_fundme_opportunity_history('${slug}')->'versions'->1->'record'->'intake'->>'url';`), "https://example.org/apply");
});

test("approval binds the exact published version and preserves it across recheck failures and route changes", { skip: !socket }, async () => {
  const slug = `test-approved-${randomUUID()}`;
  const owner = `test-owner-${randomUUID()}`;
  const checkedAt = await databaseTime();
  const evidence = { programKey: slug, cycleKey: "cycle-one", reviewedAt: checkedAt, excerpt: "Official cycle-one eligibility and open application terms.", sourceUrl: "https://example.org/official" };
  const record = { slug, name: "Test filing", checkedAt, sourceUrl: evidence.sourceUrl, intake: { status: "open", url: "https://example.org/apply" } };
  const v1 = await sql(`SELECT ${publish(slug, null, record, evidence)}->>'version';`);
  const profile = { name: "Confirmed venture", description: "Confirmed description", country: "India", stage: "prototype", sector: "hard_tech" };
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name) VALUES ('${owner}', 'Owner');`, "NONE");
  const revision = await sql(`SELECT public.confirm_application_startup('${owner}', ${quote(JSON.stringify(profile))}, NULL, NULL, true)->>'revision';`);
  const id = await sql(`SELECT public.create_catalog_funding_application('${owner}', '${slug}', 'Test filing', '${slug}', 'https://example.org/apply', '${v1}')->>'id';`);
  const approvalId = request();
  const approve = (version, requestId = approvalId) => `public.approve_catalog_funding_application('${owner}', '${id}', '${slug}', 'https://example.org/apply', 0, '${requestId}', 'approved text', '${revision}', '${version}')`;
  await assert.rejects(sql(`SELECT ${approve(request())};`), /PT409/);
  await sql(`SELECT ${recheck(slug, v1, false)};`);
  await assert.rejects(sql(`SELECT ${approve(v1)};`), /PT409/);

  const refreshedAt = await databaseTime();
  const v2 = await sql(`SELECT ${publish(slug, v1, {...record, checkedAt: refreshedAt}, {...evidence, reviewedAt: refreshedAt})}->>'version';`);
  assert.equal(await sql(`SELECT ${approve(v2)}->>'packet_catalog_version';`), v2);
  await sql(`SELECT ${recheck(slug, v2, false)};`);
  const changedAt = await databaseTime();
  const v3 = await sql(`SELECT ${publish(slug, v2, {...record, checkedAt: changedAt, intake:{...record.intake, url:"https://example.org/changed"}}, {...evidence, reviewedAt: changedAt})}->>'version';`);
  assert.notEqual(v2, v3);
  assert.equal(await sql(`SELECT ${approve(v2)}->>'packet_destination_url';`), "https://example.org/apply");
  assert.equal(await sql(`SELECT public.get_funding_application_by_id('${owner}', '${id}')->>'packet_catalog_version';`), v2);
  await assert.rejects(sql(`SELECT ${approve(v3)};`), /PT409/);
});
