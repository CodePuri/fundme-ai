import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { statSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import pg from "pg";

const socket = process.env.FUNDME_NEON_TEST_SOCKET;
const options = { skip: !socket, timeout: 10_000 };
const claim = "SELECT public.rpc_claim_assessment($1::text, $2::text) AS value";
const save = "SELECT public.rpc_save_assessment($2::text, $1::text, 'Fixture', 'New venture', NULL, $3::jsonb) AS value";

async function fixture(t) {
  assert.ok(statSync(join(socket, ".s.PGSQL.5432")).isSocket());
  const tag = `ownership_${randomUUID()}`;
  const config = { host: socket, port: 5432, user: "fundme_runtime", database: process.env.FUNDME_NEON_REPOSITORY_DATABASE || "fundme_neon" };
  const first = new pg.Client({ ...config, application_name: `${tag}_first` });
  const second = new pg.Client({ ...config, application_name: `${tag}_second` });
  const observer = new pg.Client({ ...config, application_name: `${tag}_observer` });
  t.after(async () => {
    // Ending the leader first releases an open transaction if an assertion fails.
    await first.end();
    await Promise.all([second.end(), observer.end()]);
  });
  await Promise.all([first.connect(), second.connect(), observer.connect()]);
  return { first, second, observer, token: randomUUID(), alice: `${tag}_alice`, bob: `${tag}_bob` };
}

async function waitForLock(observer, second) {
  for (let attempt = 0; attempt < 100; attempt++) {
    // Same-role visibility allows the fixture to inspect its own actual login.
    const activity = await observer.query("SELECT wait_event_type FROM pg_stat_activity WHERE pid = $1", [second.processID]);
    if (activity.rows[0]?.wait_event_type === "Lock") return;
    await delay(20);
  }
  assert.fail("Competing session did not reach the server lock.");
}

for (const [description, pending, leader, competitor] of [
  ["claim vs claim", true, claim, claim],
  ["save vs save", false, save, save],
  ["claim vs save", true, claim, save],
  ["save vs claim", true, save, claim],
]) {
  test(`restricted login preserves the first owner during ${description}`, options, async (t) => {
    const { first, second, observer, token, alice, bob } = await fixture(t);
    if (pending) await observer.query(save, [null, token, "{}"]);
    await first.query("BEGIN");
    const result = await first.query(leader, leader === save ? [alice, token, "{}"] : [alice, token]);
    const id = result.rows[0].value.id ?? result.rows[0].value.assessmentId;
    const losing = second.query(competitor, competitor === save ? [bob, token, "{}"] : [bob, token])
      .then((outcome) => ({ outcome }), (error) => ({ error }));
    await waitForLock(observer, second);
    await first.query("COMMIT");
    const loss = await losing;
    assert.equal(loss.error?.code, "P0001", "The competing owner must lose without updating the assessment.");
    assert.equal(loss.error.message, "This assessment has already been claimed by another account.");
    const ownerRow = await observer.query("SELECT clerk_user_id FROM public.assessments WHERE id = $1", [id]);
    assert.equal(ownerRow.rows[0]?.clerk_user_id, alice);
    const loserProfile = await observer.query("SELECT count(*) FROM public.startup_profiles WHERE clerk_user_id = $1", [bob]);
    assert.equal(loserProfile.rows[0].count, "0");
  });
}

test("a claimed report rejects anonymous overwrites and still supports same-owner saves", options, async (t) => {
  const { first, token, alice } = await fixture(t);
  const original = await first.query(save, [alice, token, '{"readinessScore":65}']);
  await assert.rejects(first.query(save, [null, token, '{"readinessScore":99}']), {
    code: "P0001", message: "This assessment has already been claimed by another account.",
  });
  const sameOwner = await first.query(save, [alice, token, '{"readinessScore":67}']);
  assert.equal(sameOwner.rows[0].value.id, original.rows[0].value.id);
  const current = await first.query("SELECT public.rpc_get_latest_assessment($1::text) AS value", [alice]);
  assert.equal(current.rows[0].value.assessment.readiness_score, 67);
});
