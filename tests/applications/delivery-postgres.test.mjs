import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { promisify } from "node:util";
import test from "node:test";

import { getApplicationDestination } from "../../lib/applications/destinations.ts";
import { reopenPacketDraft, startPreparedPacket } from "../../lib/applications/packet-editor.ts";

const execFileAsync = promisify(execFile);
const socketDirectory = process.env.FUNDME_APPLICATION_TEST_SOCKET;
const port = process.env.FUNDME_APPLICATION_TEST_PORT;
const database = "fundme_application_test";

async function sql(statement) {
  assert.ok(socketDirectory, "Use a dedicated local PostgreSQL Unix socket.");
  assert.match(port ?? "", /^[0-9]{4,5}$/);
  const socketPath = resolve(socketDirectory, `.s.PGSQL.${port}`);
  assert.ok(statSync(socketPath).isSocket());
  const { stdout } = await execFileAsync("psql", [
    "-XAtq", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
    "-h", socketDirectory, "-p", port, "-d", database, "-c", statement,
  ]);
  return stdout.trim();
}

const owner = `test_delivery_owner_${randomUUID()}`;
const otherOwner = `test_delivery_other_${randomUUID()}`;
const destination = "https://example.test/apply";
const create = (owner, program) => `public.create_funding_application('${owner}', '${program}', '${program}', '${program}', '${destination}')`;
const quote = (value) => value === null ? 'NULL' : `'${value.replaceAll("'", "''")}'`;
const requestKey = (index) => `'00000000-0000-4000-8000-00000000000${index}'`;

const call = (expression) => sql(`SET ROLE service_role; SELECT ${expression};`);
const profileFacts = { name: "Confirmed venture", description: "Confirmed description", country: "India", stage: "prototype", sector: "hard_tech" };
const confirm = (actor, profile, revision = null, assessment = null, sameVenture = true) =>
  `public.confirm_application_startup(${quote(actor)}, ${quote(JSON.stringify(profile))}, ${quote(revision)}, ${quote(assessment)}, ${sameVenture})`;

function change({ application, program, action, version, index = 1, content = "packet", actor = owner, target = destination, revision = null }) {
  const args = `${quote(actor)}, ${quote(application)}, ${quote(program)}, ${quote(target)}, ${version}`;
  if (action === "approve") return `public.approve_funding_application(${args}, ${requestKey(index)}, ${quote(content)}, ${quote(revision)})`;
  return `public.change_funding_application(${args}, ${quote(action)}, ${requestKey(index)}, ${quote(content)})`;
}

test("PostgreSQL isolates tenants and settles one reservation only on verified delivery", { skip: !socketDirectory }, async () => {
  assert.equal(await sql("SELECT current_database() || ':' || COALESCE(inet_server_addr()::text, 'local');"), `${database}:local`);
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name) VALUES ('${owner}', 'Owner'), ('${otherOwner}', 'Other');`);

  const first = await call(`${create(owner, "first-program")}->>'id'`);
  const second = await call(`${create(owner, "second-program")}->>'id'`);
  assert.equal(await call(`${create(owner, "first-program")}->>'id'`), first);
  assert.equal(await call(`jsonb_array_length(public.list_funding_applications('${owner}')->'applications')`), "2");
  assert.equal(await call(`jsonb_array_length(public.list_funding_applications('${otherOwner}')->'applications')`), "0");
  assert.equal(await call(`public.get_funding_application('${otherOwner}', 'first-program') IS NULL`), "t");
  await assert.rejects(sql(`SET ROLE authenticated; SELECT public.list_funding_applications('${owner}');`), /42501/);
  await assert.rejects(sql("SET ROLE anon; SELECT * FROM public.funding_applications;"), /42501/);
  await assert.rejects(sql("SET ROLE service_role; SELECT * FROM public.application_packets;"), /42501/);
  await assert.rejects(call(create("missing-profile", "first-program")), /PT409/);

  const revision = await call(`${confirm(owner, profileFacts)}->>'revision'`);
  const approve = { application: first, revision, program: "first-program", action: "approve", version: 0 };
  await assert.rejects(call(change({ ...approve, actor: otherOwner })), /PT404/);
  await assert.rejects(call(change({ ...approve, program: "different-program" })), /PT409/);
  await assert.rejects(call(change({ ...approve, target: "https://wrong.test/apply" })), /PT409/);

  const otherApproval = { ...approve, application: second, program: "second-program" };
  const contenders = await Promise.allSettled([call(change(approve)), call(change(otherApproval))]);
  assert.equal(contenders.filter(({ status }) => status === "fulfilled").length, 1);
  const failed = contenders.find(({ status }) => status === "rejected");
  assert.match(failed.reason.message, /PT409/);
  const winner = contenders[0].status === "fulfilled" ? approve : otherApproval;
  const loser = winner === approve ? otherApproval : approve;
  const credits = `FROM public.application_credit_entitlements WHERE application_id IN ('${first}', '${second}')`;
  assert.equal(await sql(`SELECT count(*) ${credits};`), "1");
  assert.equal(await call(`${change(winner)}->>'packet_version'`), "1");
  await assert.rejects(call(change({ ...winner, content: "altered" })), /PT409/);

  const revised = { ...winner, version: 1, index: 2, content: "revised packet" };
  assert.equal(await call(`${change(revised)}->>'packet_version'`), "2");
  assert.equal(await sql(`SELECT body FROM public.application_packets WHERE application_id = '${winner.application}' AND version = 1;`), "packet");
  await assert.rejects(call(change({ ...winner, action: "report", version: 1 })), /PT409/);

  const release = { ...winner, program: null, target: null, action: "release", version: 2 };
  assert.equal(await call(`${change(release)}->>'status'`), "draft");
  assert.equal(await call(`${change(release)}->>'status'`), "draft");
  assert.equal(await call(`${change(loser)}->>'status'`), "founder_action_required");
  const report = { ...loser, program: null, target: null, action: "report", version: 1, content: "confirmation" };
  assert.equal(await call(`${change(report)}->>'status'`), "founder_reported");
  assert.equal(await call(`${change(report)}->>'reported_reference'`), "confirmation");
  assert.equal(await sql(`SELECT count(*) ${credits} AND consumed_at IS NOT NULL;`), "0");
  await assert.rejects(call(change({ ...report, content: "other reference" })), /PT409/);
  await assert.rejects(call(change({ ...report, action: "release" })), /PT409/);
  assert.equal(await call(`(public.list_funding_applications('${owner}')->'applications'->0) ? 'packet_body'`), "f");

  const verify = `public.verify_funding_application_receipt('operator', '${loser.application}', 1, 'independent-evidence')`;
  await assert.rejects(sql(`SET ROLE authenticated; SELECT ${verify};`), /42501/);
  await assert.rejects(call(`public.verify_funding_application_receipt('operator', '${loser.application}', 2, 'invalid-version')`), /PT409/);
  assert.equal(await call(`${verify}->>'status'`), "delivery_verified");
  assert.equal(await call(`${verify}->>'status'`), "delivery_verified");
  await assert.rejects(call(change({ ...winner, version: 2, index: 3 })), /PT409/);
  assert.equal(await sql(`SELECT count(*) ${credits} AND consumed_at IS NOT NULL;`), "1");
  assert.equal(await sql(`SELECT count(*) FROM public.application_audit_events WHERE application_id = '${loser.application}' AND event = 'founder_reported';`), "1");
  assert.equal(await sql(`SELECT count(*) FROM public.application_audit_events WHERE application_id = '${loser.application}' AND event = 'credit_consumed';`), "1");
});

test("removed destinations leave saved packets readable and reportable, while a replacement requires new approval", { skip: !socketDirectory }, async () => {
  assert.equal(await sql("SELECT current_database() || ':' || COALESCE(inet_server_addr()::text, 'local');"), `${database}:local`);
  const archiveOwner = `delivery_archive_${randomUUID()}`;
  const unrelatedOwner = `delivery_unrelated_${randomUUID()}`;
  const rebindOwner = `delivery_rebind_${randomUUID()}`;
  const draftOwner = `delivery_draft_${randomUUID()}`;
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name)
    VALUES ('${archiveOwner}', 'Archive'), ('${unrelatedOwner}', 'Other'), ('${rebindOwner}', 'Rebind'), ('${draftOwner}', 'Draft');`);
  const removed = "removed-program";
  const archivedApp = await call(`${create(archiveOwner, removed)}->>'id'`);
  const detail = (owner) => `public.get_funding_application_by_id('${owner}', '${archivedApp}')`;
  const approved = { application: archivedApp, actor: archiveOwner, program: removed, action: "approve", version: 0 };
  await assert.rejects(call(change(approved)), /PT409/);
  const historicApproval = `public.change_funding_application_internal(${quote(archiveOwner)}, ${quote(archivedApp)},
    ${quote(removed)}, ${quote(destination)}, 0, 'approve', ${requestKey(1)}, 'packet')`;
  await assert.rejects(call(historicApproval), /42501/);
  await sql(`SELECT ${historicApproval};`);
  assert.equal(await call(`${change(approved)}->>'packet_version'`), "1");
  assert.equal(await call(`${detail(archiveOwner)}->>'packet_profile_confirmed_at' IS NULL`), "t");
  assert.equal(await call(`${detail(archiveOwner)}->>'packet_profile_revision' IS NULL`), "t");
  await assert.rejects(sql(`SET ROLE anon; SELECT ${detail(archiveOwner)};`), /42501/);
  assert.equal(await call(`${detail(unrelatedOwner)} IS NULL`), "t");
  assert.equal(await call(`${detail(archiveOwner)}->>'packet_destination_url'`), destination);
  const historical = { ...approved, program: null, target: null, action: "report", version: 1, content: "old confirmation" };
  await assert.rejects(call(change({ ...historical, actor: unrelatedOwner })), /PT404/);
  await assert.rejects(call(change({ ...historical, version: 2 })), /PT409/);
  assert.equal(await call(`${change(historical)}->>'status'`), "founder_reported");
  assert.equal(await call(`${detail(archiveOwner)}->>'reported_reference'`), "old confirmation");

  const replacement = "https://replacement.test/new-apply";
  await assert.rejects(call(change({
    ...approved, target: replacement, action: "rebind", version: 1,
  })), /PT409/);
  const program = "changed-program";
  const application = await call(`${create(rebindOwner, program)}->>'id'`);
  const revision = await call(`${confirm(rebindOwner, profileFacts)}->>'revision'`);
  const approve = { application, actor: rebindOwner, revision, program, action: "approve", version: 0 };
  await call(change(approve));
  const rebind = { ...approve, target: replacement, action: "rebind", version: 1 };
  await assert.rejects(call(change({ ...rebind, actor: unrelatedOwner })), /PT404/);
  await assert.rejects(call(change({ ...rebind, program: "wrong-program" })), /PT409/);
  await assert.rejects(call(change({ ...rebind, action: "approve", index: 2 })), /PT409/);
  const changed = JSON.parse(await call(change(rebind)));
  assert.equal(changed.status, "draft");
  assert.equal(changed.destination_url, replacement);
  assert.equal(changed.packet_destination_url, destination);
  assert.equal(await call(`${change(rebind)}->>'status'`), "draft");
  assert.equal(await sql(`SELECT count(*) FROM public.application_credit_entitlements WHERE application_id = '${application}';`), "0");
  await assert.rejects(call(change({ ...historical, actor: rebindOwner, application })), /PT409/);
  const newApproval = { ...rebind, action: "approve", index: 2 };
  const newSnapshot = JSON.parse(await call(change(newApproval)));
  assert.equal(newSnapshot.packet_version, 2);
  assert.equal(newSnapshot.packet_destination_url, replacement);
  assert.equal(await sql(`SELECT destination_url FROM public.application_packets WHERE application_id = '${application}' AND version = 1;`), destination);
  assert.equal(await call(`${change({ ...historical, actor: rebindOwner, application, version: 2 })}->>'status'`), "founder_reported");
  assert.equal(await sql(`SELECT count(*) FROM public.application_audit_events WHERE application_id = '${application}' AND event = 'destination_rebound';`), "1");

  const draft = await call(`${create(draftOwner, program)}->>'id'`);
  const draftRevision = await call(`${confirm(draftOwner, profileFacts)}->>'revision'`);
  const adoptForDraft = { ...rebind, application: draft, actor: draftOwner, version: 0, revision: draftRevision };
  assert.equal(await call(`${change(adoptForDraft)}->>'destination_url'`), replacement);
  assert.equal(await call(`${change({ ...adoptForDraft, action: "approve" })}->>'packet_version'`), "1");
});

test("confirmed startup facts are private and survive assessment-driven profile refreshes", { skip: !socketDirectory }, async () => {
  const profileOwner = `confirmed_profile_${randomUUID()}`;
  const someoneElse = `profile_isolation_${randomUUID()}`;
  const confirmed = JSON.stringify({ name: "Confirmed Company", country: "India", stage: "prototype" });
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name)
    VALUES ('${profileOwner}', 'Initial Name'), ('${someoneElse}', 'Other');`);
  const originalId = await sql(`SELECT id FROM public.startup_profiles WHERE clerk_user_id = '${profileOwner}';`);
  await sql(`SET ROLE service_role; UPDATE public.startup_profiles SET confirmed_application_profile = ${quote(confirmed)}::jsonb
    WHERE clerk_user_id = '${profileOwner}';`);
  await sql(`SET ROLE service_role; INSERT INTO public.startup_profiles (clerk_user_id, startup_name)
    VALUES ('${profileOwner}', 'Refreshed Name')
    ON CONFLICT (clerk_user_id) DO UPDATE SET startup_name = EXCLUDED.startup_name;`);
  assert.equal(await sql(`SELECT id FROM public.startup_profiles WHERE clerk_user_id = '${profileOwner}';`), originalId);
  assert.equal(await sql(`SELECT confirmed_application_profile->>'name' FROM public.startup_profiles WHERE clerk_user_id = '${profileOwner}';`), "Confirmed Company");
  assert.equal(await sql(`SELECT confirmed_application_profile IS NULL FROM public.startup_profiles WHERE clerk_user_id = '${someoneElse}';`), "t");
  await assert.rejects(sql(`SET ROLE authenticated; SELECT confirmed_application_profile FROM public.startup_profiles;`), /42501/);
  await assert.rejects(sql(`SET ROLE anon; UPDATE public.startup_profiles SET confirmed_application_profile = '{}'::jsonb;`), /42501/);
  await assert.rejects(sql(`SET ROLE service_role; UPDATE public.startup_profiles SET confirmed_application_profile = 'false'::jsonb
    WHERE clerk_user_id = '${profileOwner}';`), /23514/);
});


test("the same program alias creates one record while SOSV tracks sharing a portal remain distinct", { skip: !socketDirectory }, async () => {
  const owner = `shared_portal_${randomUUID()}`;
  const checkedAt = Date.parse("2026-11-18T18:34:32Z");
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name) VALUES ('${owner}', 'Shared portal founder');`);

  async function createFromWorkflow(workflow) {
    const route = getApplicationDestination(workflow, checkedAt);
    assert.ok(route);
    return sql(`SET ROLE service_role; SELECT public.create_funding_application(
      '${owner}', ${quote(route.slug)}, ${quote(route.name)}, ${quote(route.workflowSlug)}, ${quote(route.url)}
    )->>'id';`);
  }

  const haxId = await createFromWorkflow("hax");
  assert.equal(await createFromWorkflow("sosv-hax"), haxId);
  const indieBioId = await createFromWorkflow("indiebio");
  assert.equal(await createFromWorkflow("sosv-indiebio"), indieBioId);
  assert.notEqual(haxId, indieBioId);
});

test("approval atomically binds the confirmed venture revision and pinned assessment evidence", { skip: !socketDirectory }, async () => {
  const actor = `lineage_${randomUUID()}`;
  const outsider = `lineage_other_${randomUUID()}`;
  const profile = { ...profileFacts, name: "Same display name" };
  const sourceId = randomUUID();
  const sameNameOtherVenture = randomUUID();
  const otherOwnerAssessment = randomUUID();
  const assessment = (id, owner, text) => `INSERT INTO public.assessments
    (id, clerk_user_id, claim_token, startup_name, readiness_score, verdict, confidence, completion_state, evidence_coverage, rubric_version, raw_session)
    VALUES (${quote(id)}, ${quote(owner)}, ${quote(randomUUID())}, ${quote(profile.name)}, 30, 'early', 'low', 'partial', 20, 'fixture',
      ${quote(JSON.stringify({ answers: { traction: { text }, "founder-fit": { text: { invalid: "Not a founder excerpt" } } } }))}::jsonb)`;

  await sql(`INSERT INTO public.startup_profiles(clerk_user_id, startup_name) VALUES (${quote(actor)}, ${quote(profile.name)});
    ${assessment(sourceId, actor, "Original traction evidence")};
    ${assessment(otherOwnerAssessment, outsider, "Private to another account")};`);
  await assert.rejects(call(confirm(actor, profile, null, sourceId, false)), /PT409/);
  await assert.rejects(call(confirm(actor, profile, null, otherOwnerAssessment)), /PT404/);
  await assert.rejects(sql(`SET ROLE authenticated; SELECT ${confirm(actor, profile, null, sourceId)};`), /42501/);

  const initial = JSON.parse(await call(confirm(actor, profile, null, sourceId)));
  assert.equal(initial.assessmentId, sourceId);
  assert.match(initial.revision, /^[a-f0-9-]{36}$/);
  const readStartupField = (field) => sql(`SELECT ${field} FROM public.startup_profiles WHERE clerk_user_id = ${quote(actor)};`);
  const startupId = await readStartupField("id");

  await sql(`${assessment(sameNameOtherVenture, actor, "Other venture with the same name")};
    UPDATE public.assessments SET raw_session = '{"answers":{"traction":{"text":"Assessment revised after link"}}}' WHERE id = ${quote(sourceId)};`);
  assert.equal(await readStartupField("confirmed_application_profile->>'assessmentId'"), sourceId);
  assert.equal(await readStartupField("confirmed_assessment_evidence->>'traction'"), "Original traction evidence");
  assert.equal(await readStartupField("NOT (confirmed_assessment_evidence ? 'founderFit')"), "t");

  const application = await call(`${create(actor, "lineage-program")}->>'id'`);
  const approve = { actor, application, program: "lineage-program", action: "approve", version: 0, revision: initial.revision };
  const bypass = `public.change_funding_application(${quote(actor)}, ${quote(application)}, 'lineage-program',
    ${quote(destination)}, 0, 'approve', ${requestKey(1)}, 'packet')`;
  await assert.rejects(call(bypass), /PT409/);

  const renamed = { ...profile, name: "A correction to our startup name" };
  const readyLock = `hashtextextended(${quote(actor)}, 42)`;
  const update = sql(`BEGIN; SET ROLE service_role; SELECT ${confirm(actor, renamed, initial.revision, sourceId)};
    SELECT pg_advisory_xact_lock(${readyLock}); SELECT pg_sleep(1); COMMIT;`);
  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (await sql(`SELECT NOT pg_try_advisory_lock(${readyLock});`) === "t") break;
    if (attempt === 9) assert.fail("The profile update did not acquire its transaction lock.");
  }
  await assert.rejects(call(change(approve)), /PT409.*startup profile changed/is);
  const corrected = JSON.parse((await update).split("\n")[0]);
  assert.notEqual(corrected.revision, initial.revision);
  assert.equal(corrected.assessmentId, sourceId);
  assert.equal(await readStartupField("id"), startupId);
  assert.equal(await readStartupField("confirmed_assessment_evidence->>'traction'"), "Original traction evidence");
  assert.equal(await call(`public.get_funding_application_by_id(${quote(actor)}, ${quote(application)})->>'packet_version'`), "0");
  assert.equal(await sql(`SELECT count(*) FROM public.application_credit_entitlements WHERE application_id = ${quote(application)};`), "0");
  await assert.rejects(call(confirm(actor, renamed, initial.revision, sourceId)), /PT409/);

  const exactApproval = { ...approve, revision: corrected.revision };
  const approved = JSON.parse(await call(change(exactApproval)));
  assert.equal(approved.packet_version, 1);
  assert.equal(approved.packet_has_assessment, true);
  assert.equal(approved.packet_profile_revision, corrected.revision);
  assert.equal(approved.packet_profile_confirmed_at, corrected.confirmedAt);

  const secondSource = randomUUID();
  await sql(`${assessment(secondSource, actor, "A new confirmed assessment of the same venture")};`);
  const repinned = JSON.parse(await call(confirm(actor, renamed, corrected.revision, secondSource)));
  const readApplication = `public.get_funding_application_by_id(${quote(actor)}, ${quote(application)})`;
  const reopened = JSON.parse(await call(readApplication));
  const repinnedPreparation = {
    profileRevision: repinned.revision,
    body: await readStartupField("confirmed_assessment_evidence->>'traction'"),
    review: [],
  };
  assert.equal(reopened.packet_profile_revision, corrected.revision);
  assert.equal(reopenPacketDraft(reopened, repinnedPreparation), null);
  assert.match(startPreparedPacket(repinnedPreparation).body, /new confirmed assessment/);

  const profileOnly = JSON.parse(await call(confirm(actor, { ...renamed, stage: "early_revenue" }, repinned.revision)));
  assert.equal(profileOnly.assessmentId, null);
  assert.equal(await readStartupField("confirmed_assessment_evidence IS NULL"), "t");
  assert.equal(await call(`${change(exactApproval)}->>'packet_version'`), "1");
  await assert.rejects(call(change({ ...exactApproval, revision: profileOnly.revision })), /PT409/);

  assert.equal(await call(`${readApplication}->>'packet_profile_revision'`), corrected.revision);
  const released = JSON.parse(await call(change({ ...exactApproval, action: "release", version: 1 })));
  assert.equal(released.status, "draft");
  assert.equal(released.packet_profile_revision, corrected.revision);
  const profileOnlyPreparation = { body: "Fresh profile-only packet", profileRevision: profileOnly.revision, review: [] };
  assert.equal(reopenPacketDraft(released, profileOnlyPreparation), null);
  const fresh = startPreparedPacket(profileOnlyPreparation);
  const reapproved = JSON.parse(await call(change({ ...exactApproval, revision: fresh.profileRevision, version: 1, index: 2, content: fresh.body })));
  assert.equal(reapproved.packet_profile_revision, profileOnly.revision);
  assert.equal(reapproved.packet_has_assessment, false);
  assert.equal(reapproved.packet_version, 2);
  assert.equal(await call(`(public.list_funding_applications(${quote(actor)})->'applications'->0) ? 'packet_profile_revision'`), "f");

  const sealed = JSON.parse(await sql(`SELECT to_jsonb(p) FROM public.application_packets p WHERE application_id = ${quote(application)} AND version = 1;`));
  assert.equal(sealed.profile_revision, corrected.revision);
  assert.equal(sealed.assessment_id, sourceId);
  assert.deepEqual(sealed.profile_snapshot, corrected);
});
