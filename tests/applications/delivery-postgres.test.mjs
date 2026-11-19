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
const neon = process.env.FUNDME_APPLICATION_TEST_NEON === "1";
const database = neon ? "fundme_neon" : "fundme_application_test";

async function sql(statement, role) {
  const connection = neon ? ["-U", role === "service_role" ? "fundme_runtime"
    : role ? "fundme_untrusted" : "fundme_migrator"] : [];
  const query = role && !neon ? `SET ROLE ${role}; ${statement}` : statement;
  assert.ok(socketDirectory, "Use a dedicated local PostgreSQL Unix socket.");
  assert.match(port ?? "", /^[0-9]{4,5}$/);
  const socketPath = resolve(socketDirectory, `.s.PGSQL.${port}`);
  assert.ok(statSync(socketPath).isSocket());
  const { stdout } = await execFileAsync("psql", [
    "-XAtq", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
    "-h", socketDirectory, "-p", port, "-d", database, ...connection, "-c", query,
  ]);
  return stdout.trim();
}

const owner = `test_delivery_owner_${randomUUID()}`;
const otherOwner = `test_delivery_other_${randomUUID()}`;
const destination = "https://example.test/apply";
const catalogVersions = new Map();
const create = (owner, program, target = destination) =>
  `public.create_catalog_funding_application(${quote(owner)}, ${quote(program)}, ${quote(program)}, ${quote(program)}, ${quote(target)}, ${quote(catalogVersions.get(program))})`;
const quote = (value) => value == null ? 'NULL' : `'${value.replaceAll("'", "''")}'`;
const requestKey = (index) => `'00000000-0000-4000-8000-00000000000${index}'`;

const call = (expression) => sql(`SELECT ${expression};`, "service_role");

async function publishTestCycle(program, target = destination) {
  const previous = await call(`item->>'catalogVersion' FROM jsonb_array_elements(public.read_fundme_opportunity_catalog()) item WHERE item->>'slug' = ${quote(program)}`);
  const checkedAt = await sql(`SELECT to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"');`);
  const sourceUrl = "https://example.test/official";
  const record = { slug: program, name: program, checkedAt, sourceUrl, intake: { status: "open", url: target } };
  const evidence = { programKey: program, cycleKey: "fixture-cycle", reviewedAt: checkedAt, excerpt: "Published terms for the isolated test application cycle.", sourceUrl };
  const version = await call(`public.publish_fundme_opportunity('fixture-operator', '${randomUUID()}', ${quote(program)},
    ${quote(previous || null)}, ${quote(JSON.stringify(record))}, ${quote(JSON.stringify(evidence))})->>'version'`);
  catalogVersions.set(program, version);
}

const profileFacts = { name: "Confirmed venture", description: "Confirmed description", country: "India", stage: "prototype", sector: "hard_tech" };
const confirm = (actor, profile, revision = null, assessment = null, sameVenture = true) =>
  `public.confirm_application_startup(${quote(actor)}, ${quote(JSON.stringify(profile))}, ${quote(revision)}, ${quote(assessment)}, ${sameVenture})`;

function change({ application, program, action, version, index = 1, content = "packet", actor = owner, target = destination, revision = null }) {
  const args = `${quote(actor)}, ${quote(application)}, ${quote(program)}, ${quote(target)}, ${version}`;
  const catalogVersion = quote(catalogVersions.get(program));
  if (action === "approve") return `public.approve_catalog_funding_application(${args}, ${requestKey(index)}, ${quote(content)}, ${quote(revision)}, ${catalogVersion})`;
  if (action === "rebind") return `public.rebind_catalog_funding_application(${args}, ${requestKey(index)}, ${quote(content)}, ${catalogVersion})`;
  return `public.change_funding_application(${args}, ${quote(action)}, ${requestKey(index)}, ${quote(content)})`;
}

test("PostgreSQL isolates tenants and settles one reservation only on verified delivery", { skip: !socketDirectory }, async () => {
  assert.equal(await sql("SELECT current_database() || ':' || COALESCE(inet_server_addr()::text, 'local');"), `${database}:local`);
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name) VALUES ('${owner}', 'Owner'), ('${otherOwner}', 'Other');`);

  await Promise.all([publishTestCycle("first-program"), publishTestCycle("second-program")]);
  const first = await call(`${create(owner, "first-program")}->>'id'`);
  const second = await call(`${create(owner, "second-program")}->>'id'`);
  assert.equal(await call(`${create(owner, "first-program")}->>'id'`), first);
  assert.equal(await call(`jsonb_array_length(public.list_funding_applications('${owner}')->'applications')`), "2");
  assert.equal(await call(`jsonb_array_length(public.list_funding_applications('${otherOwner}')->'applications')`), "0");
  assert.equal(await call(`public.get_funding_application('${otherOwner}', 'first-program') IS NULL`), "t");
  await assert.rejects(sql(`SELECT public.list_funding_applications('${owner}');`, "authenticated"), /42501/);
  await assert.rejects(sql("SELECT * FROM public.funding_applications;", "anon"), /42501/);
  await assert.rejects(sql("SELECT * FROM public.application_packets;", "service_role"), /42501/);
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

  const verifyInternal = `public.verify_funding_application_receipt('operator', '${loser.application}', 1, 'independent-evidence')`;
  await assert.rejects(sql(`SELECT ${verifyInternal};`, "authenticated"), /42501/);
  await assert.rejects(call(verifyInternal), /42501/);
  const leaseId = randomUUID();
  const operator = (actor, request, action, fields) => `public.run_application_operator_action('${actor}', '${request}', '${action}', ${quote(JSON.stringify({
    applicationId: loser.application, version: 1, reason: "Independent receipt review", ...fields,
  }))})`;
  await assert.rejects(call(operator("operator", leaseId, "claim", { version: 2 })), /PT409/);
  await call(operator("operator", leaseId, "claim", {}));
  await assert.rejects(call(operator("second-operator", randomUUID(), "claim", {})), /PT409/);
  await assert.rejects(call(operator("second-operator", randomUUID(), "verify", { leaseId, reference: "cannot-settle" })), /PT409/);
  const verifyId = randomUUID();
  const verify = operator("operator", verifyId, "verify", { leaseId, reference: "independent-evidence" });
  assert.equal(await call(`${verify}->>'requestId'`), verifyId);
  assert.equal(await call(`${verify}->>'requestId'`), verifyId);
  assert.equal(await call(`public.get_funding_application_by_id('${owner}', '${loser.application}')->>'status'`), "delivery_verified");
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
  const archivedApp = await sql(`SELECT public.create_funding_application('${archiveOwner}', '${removed}', '${removed}', '${removed}', '${destination}')->>'id';`);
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
  await assert.rejects(sql(`SELECT ${detail(archiveOwner)};`, "anon"), /42501/);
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
  await publishTestCycle(program);
  const application = await call(`${create(rebindOwner, program)}->>'id'`);
  const revision = await call(`${confirm(rebindOwner, profileFacts)}->>'revision'`);
  const approve = { application, actor: rebindOwner, revision, program, action: "approve", version: 0 };
  await call(change(approve));
  const draft = await call(`${create(draftOwner, program)}->>'id'`);
  await publishTestCycle(program, replacement);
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
  await sql(`UPDATE public.startup_profiles SET confirmed_application_profile = ${quote(confirmed)}::jsonb
    WHERE clerk_user_id = '${profileOwner}';`, neon ? undefined : "service_role");
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name)
    VALUES ('${profileOwner}', 'Refreshed Name')
    ON CONFLICT (clerk_user_id) DO UPDATE SET startup_name = EXCLUDED.startup_name;`, neon ? undefined : "service_role");
  assert.equal(await sql(`SELECT id FROM public.startup_profiles WHERE clerk_user_id = '${profileOwner}';`), originalId);
  assert.equal(await sql(`SELECT confirmed_application_profile->>'name' FROM public.startup_profiles WHERE clerk_user_id = '${profileOwner}';`), "Confirmed Company");
  assert.equal(await sql(`SELECT confirmed_application_profile IS NULL FROM public.startup_profiles WHERE clerk_user_id = '${someoneElse}';`), "t");
  await assert.rejects(sql(`SELECT confirmed_application_profile FROM public.startup_profiles;`, "authenticated"), /42501/);
  await assert.rejects(sql(`UPDATE public.startup_profiles SET confirmed_application_profile = '{}'::jsonb;`, "anon"), /42501/);
  await assert.rejects(sql(`UPDATE public.startup_profiles SET confirmed_application_profile = 'false'::jsonb
    WHERE clerk_user_id = '${profileOwner}';`, neon ? undefined : "service_role"), /23514/);
});


test("the same program alias creates one record while SOSV tracks sharing a portal remain distinct", { skip: !socketDirectory }, async () => {
  const owner = `shared_portal_${randomUUID()}`;
  const checkedAt = Date.parse("2026-11-18T18:34:32Z");
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name) VALUES ('${owner}', 'Shared portal founder');`);

  async function createFromWorkflow(workflow) {
    const route = getApplicationDestination(workflow, checkedAt);
    assert.ok(route);
    // Seed alias regression uses historical routing so a natural seed expiry cannot affect deduplication.
    return sql(`SELECT public.create_funding_application(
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
  await assert.rejects(sql(`SELECT ${confirm(actor, profile, null, sourceId)};`, "authenticated"), /42501/);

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

  await publishTestCycle("lineage-program");
  const application = await call(`${create(actor, "lineage-program")}->>'id'`);
  const approve = { actor, application, program: "lineage-program", action: "approve", version: 0, revision: initial.revision };
  const bypass = `public.change_funding_application(${quote(actor)}, ${quote(application)}, 'lineage-program',
    ${quote(destination)}, 0, 'approve', ${requestKey(1)}, 'packet')`;
  await assert.rejects(call(bypass), /42501/);

  const renamed = { ...profile, name: "A correction to our startup name" };
  const readyLock = `hashtextextended(${quote(actor)}, 42)`;
  const update = sql(`BEGIN; SELECT ${confirm(actor, renamed, initial.revision, sourceId)};
    SELECT pg_advisory_xact_lock(${readyLock}); SELECT pg_sleep(1); COMMIT;`, "service_role");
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


test("Twenty concurrent approvals contend for one additional credit and refunds reverse only their own grant", { skip: !socketDirectory }, async () => {
  const suffix = randomUUID().slice(0, 8);
  const paidOwner = `paid_${suffix}`;
  const subscription = `sub_${suffix}`;
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name) VALUES ('${paidOwner}', 'Paid founder');`);
  const revision = await call(`${confirm(paidOwner, profileFacts)}->>'revision'`);
  const prepareApproval = async (program) => {
    await publishTestCycle(program);
    const application = await call(`${create(paidOwner, program)}->>'id'`);
    return change({ application, program, action: "approve", version: 0, actor: paidOwner, revision });
  };
  await call(await prepareApproval("free-test"));
  const intent = await call(`public.begin_fundme_subscription('${paidOwner}', 'acc_test', 'plan_test', 14900, 'INR', 1, 6, 'monthly', 1, 'Original terms', 'cycle_end', 'none', 0, 1999999999)->>'id'`);
  await call(`public.bind_fundme_subscription('${intent}', '${subscription}', NULL)`);
  const now = Math.floor(Date.now() / 1000);
  const event = (id, type, at, status, charge, refund) => `public.process_fundme_subscription_event(
    '${intent}', 'acc_test', '${subscription}', ${quote(id ? `${id}-${suffix}` : null)}, '${type}', ${at}, ${quote(status)}, NULL,
    ${quote(charge ? JSON.stringify(charge) : null)}, ${quote(refund ? JSON.stringify(refund) : null)})`;
  const old = { payment: `pay_old${suffix}`, invoice: `inv_old${suffix}`, start: now - 100, end: now - 10, amount: 14900, currency: "INR", plan: "plan_test" };
  const current = { payment: `pay_current${suffix}`, invoice: `inv_current${suffix}`, start: now - 10, end: now + 1000, amount: 14900, currency: "INR", plan: "plan_test" };
  assert.equal(await call(event("charge-current", "subscription.charged", now, "active", current)), "t");
  assert.equal(await call(event("late-activate", "subscription.activated", now - 1, "active")), "t");
  assert.equal(await call(event("charge-current", "subscription.charged", now, "active", current)), "f");
  assert.equal(await call(event("duplicate-invoice", "subscription.charged", now, "active", current)), "t");
  assert.equal(await call(`public.track_fundme_subscription_payment('${intent}', '${subscription}', '${old.payment}', '${old.invoice}', 'plan_test', 14900, 'INR')`), "t");
  assert.equal(await call(`public.fundme_refund_subscription('acc_test', '${old.payment}')->>'id'`), intent);
  await call(event("late-cancel", "subscription.cancelled", now - 50, "cancelled"));
  await call(event("old-refund", "refund.processed", now + 5, null, null, { id: `rfnd_old${suffix}`, payment: old.payment, amount: 14900 }));
  await call(event("old-charge", "subscription.charged", now - 100, "active", old));
  const balance = () => call(`public.application_credit_balance('${paidOwner}')`).then(JSON.parse);
  assert.equal((await balance()).credits, 1);
  assert.equal((await balance()).subscription.status, "active");
  const approvals = await Promise.all(Array.from({ length: 20 }, (_, index) => prepareApproval(`paid-program-${index}`)));
  const results = await Promise.allSettled(approvals.map(call));
  assert.equal(results.filter(({ status }) => status === "fulfilled").length, 1);
  for (const result of results.filter(({ status }) => status === "rejected")) assert.match(result.reason.message, /PT409/);
  assert.equal((await balance()).credits, 0);
  const refund = { id: `rfnd_current${suffix}`, payment: current.payment, amount: 14900 };
  assert.equal(await call(event("refund-current", "refund.processed", now + 6, null, null, refund)), "t");
  assert.equal(await call(event("refund-current-duplicate", "refund.processed", now + 6, null, null, refund)), "t");
  assert.equal((await balance()).credits, 0);
  assert.equal((await balance()).reserved, 2);
  assert.equal(await sql(`SELECT count(*) FROM public.fundme_billing_refunds WHERE refund_id = '${refund.id}';`), "1");
});

test("Operator pause and failure resolution preserve the packet history and release the reservation", { skip: !socketDirectory }, async () => {
  const actor = `pause_${randomUUID()}`;
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name) VALUES ('${actor}', 'Founder');`);
  const revision = await call(`${confirm(actor, profileFacts)}->>'revision'`);
  const program = "paused-workflow-test";
  await publishTestCycle(program);
  const operation = (name, details, request = randomUUID()) =>
    `public.run_application_operator_action('operator', '${request}', '${name}', ${quote(JSON.stringify({ reason: "Test operation", ...details }))})`;
  await assert.rejects(sql(`SELECT ${operation("pause", { slug: program, paused: true })};`, "authenticated"), /42501/);
  const application = await call(`${create(actor, program)}->>'id'`);
  await call(operation("pause", { slug: program, paused: true }));
  const approve = { application, program, action: "approve", version: 0, actor, revision };
  await assert.rejects(call(change(approve)), /PT409/);
  assert.equal(await call(`${create(actor, program)}->>'id'`), application);
  await call(operation("pause", { slug: program, paused: false }));
  await call(change(approve));
  await call(change({ ...approve, action: "report", version: 1, content: "founder-ref" }));
  const versioned = { applicationId: application, version: 1 };
  const firstLease = randomUUID();
  await call(operation("claim", versioned, firstLease));
  await call(operation("needs_action", { ...versioned, leaseId: firstLease }));
  assert.equal(await call(`public.get_funding_application_by_id('${actor}', '${application}')->>'review_state'`), "needs_action");
  const reclaimed = randomUUID();
  await call(operation("claim", versioned, reclaimed));
  await call(operation("failed", { ...versioned, leaseId: reclaimed }));
  const closed = JSON.parse(await call(`public.get_funding_application_by_id('${actor}', '${application}')`));
  assert.equal(closed.status, "delivery_failed");
  assert.equal(closed.reported_reference, "founder-ref");
  assert.equal(await call(`public.application_credit_balance('${actor}')->>'free'`), "available");
});

test("Top-up orders stay bound to their buyer and a refund arriving first is reversed exactly once", { skip: !socketDirectory }, async () => {
  const buyer = `topup_${randomUUID()}`;
  const outsider = `other_topup_${randomUUID()}`;
  await sql(`INSERT INTO public.startup_profiles (clerk_user_id, startup_name) VALUES ('${buyer}', 'Buyer'), ('${outsider}', 'Other');`);
  const order = randomUUID();
  const suffix = order.slice(0, 8);
  const paidOrder = `order_${suffix}`;
  const payment = `pay_${suffix}`;
  const refund = `rfnd_${suffix}`;
  await call(`public.begin_fundme_topup('${buyer}', '${order}', 'acc_topup', 1000, 'INR', 3)`);
  assert.equal(await call(`public.get_fundme_topup('${outsider}', '${order}', NULL) IS NULL`), "t");
  await call(`public.bind_fundme_topup('${order}', '${paidOrder}')`);
  const credit = (event, amount = 1000, refundId = null, refundAmount = null, orderId = paidOrder) =>
    `public.process_fundme_topup_event('${order}', 'acc_topup', '${orderId}', ${quote(event)}, '${payment}', ${amount}, 'INR',
      '[]', ${quote(refundId)}, ${refundAmount ?? "NULL"})`;
  assert.equal(await call(credit(`mismatch-${suffix}`, 990)), "f");
  assert.equal(await call(credit(`wrong-order-${suffix}`, 1000, null, null, "order_other")), "f");
  assert.equal(await call(credit(`out-of-order-refund-${suffix}`, 1000, refund, 1000)), "t");
  assert.equal(await call(credit(`paid-${suffix}`)), "t");
  assert.equal(await call(credit(`paid-${suffix}`)), "f");
  assert.equal(await call(credit(null)), "t");
  assert.equal(await call(`public.application_credit_balance('${buyer}')->>'credits'`), "0");
  assert.equal(await sql(`SELECT count(*) FROM public.application_credit_grants WHERE topup_id = '${order}' AND revoked_at IS NOT NULL;`), "1");
  assert.equal(await sql(`SELECT count(*) FROM public.fundme_billing_refunds WHERE refund_id = '${refund}';`), "1");
  assert.equal(await sql(`SELECT count(*) FROM public.fundme_billing_events WHERE event_id IN ('mismatch-${suffix}', 'wrong-order-${suffix}');`), "0");
});

test("Signed Razorpay handler settles a charge before activation and deduplicates retries in PostgreSQL", { skip: !socketDirectory }, async (context) => {
  const { createHmac } = await import("node:crypto");
  const { registerHooks } = await import("node:module");
  const project = new URL("../../", import.meta.url);
  const dbModule = new URL("lib/assessment/database.ts", project).href;
  const clerkModule = "data:text/javascript,export async function auth(){return {userId:globalThis.fundmeTestOwner}}";
  const hooks = registerHooks({
    resolve(specifier, options, nextResolve) {
      if (specifier === "@clerk/nextjs/server") return { url: clerkModule, shortCircuit: true };
      if (specifier === "next/server") return nextResolve("next/server.js", options);
      if (specifier.startsWith("@/")) {
        return nextResolve(new URL(`${specifier.slice(2)}.ts`, project).href, options);
      }
      if (specifier.startsWith(".") && options.parentURL?.startsWith(project.href) && !/\.[a-z]+$/.test(specifier)) {
        return nextResolve(`${specifier}.ts`, options);
      }
      return nextResolve(specifier, options);
    },
    load(url, options, nextLoad) {
      if (url === dbModule) return {
        format: "module", source: "export function getSupabaseAdmin(){return globalThis.fundmeTestDb}", shortCircuit: true,
      };
      return nextLoad(url, options);
    },
  });
  context.after(() => hooks.deregister());

  const owner = `handler_${randomUUID()}`;
  const suffix = randomUUID().slice(0, 8);
  const subscriptionId = `sub_${suffix}`;
  const signingKey = "synthetic_webhook_signature_test_secret";
  const env = {
    FUNDME_RAZORPAY_WEBHOOK_SECRET: signingKey,
    FUNDME_RAZORPAY_KEY_ID: "rzp_test_synthetic",
    FUNDME_RAZORPAY_KEY_SECRET: "synthetic_test_key_secret",
    FUNDME_RAZORPAY_ACCOUNT_ID: "acc_handler",
    FUNDME_RAZORPAY_PLAN_ID: "plan_handler",
    FUNDME_RAZORPAY_AMOUNT: "12300",
    FUNDME_RAZORPAY_CURRENCY: "INR",
    FUNDME_RAZORPAY_PLAN_PERIOD: "monthly",
    FUNDME_RAZORPAY_PLAN_INTERVAL: "2",
    FUNDME_SUBSCRIPTION_ALLOWANCE: "2",
    FUNDME_SUBSCRIPTION_CYCLES: "6",
    FUNDME_SUBSCRIPTION_TERMS: "Synthetic subscription terms",
    FUNDME_SUBSCRIPTION_EXPIRY: "cycle_end",
    FUNDME_SUBSCRIPTION_ROLLOVER: "none",
    FUNDME_SUBSCRIPTION_GRACE_DAYS: "0",
    FUNDME_OPERATOR_USER_IDS: "fixture_operator",
    FUNDME_BILLING_ENABLED: "false",
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "synthetic",
    CLERK_SECRET_KEY: "synthetic",
  };
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key];
    process.env[key] = value;
    context.after(() => previous === undefined ? delete process.env[key] : process.env[key] = previous);
  }
  let simulateAcknowledgementFailure = false;
  let failBeforeDispatch = false;
  globalThis.fundmeTestOwner = owner;
  globalThis.fundmeTestDb = {
    async rpc(name, params) {
      if (name === "transition_fundme_cancellation_attempt" && params.p_next === "unknown" && failBeforeDispatch) {
        return { data: null, error: { code: "synthetic-before-dispatch" } };
      }
      if (name === "process_fundme_subscription_event" && params.p_event === "customer_cancel" && simulateAcknowledgementFailure) {
        return { data: null, error: { code: "synthetic-write-failure" } };
      }
      const paramsSql = Object.entries(params).map(([key, value]) => {
        assert.match(key, /^p_[a-z_]+$/);
        return `${key} => ${typeof value === "number" || typeof value === "boolean"
          ? value : quote(value === null || typeof value === "string" ? value : JSON.stringify(value))}`;
      }).join(", ");
      assert.match(name, /^[a-z_]+$/);
      try {
        const output = await call(`to_jsonb(public.${name}(${paramsSql}))`);
        return { data: output ? JSON.parse(output) : null, error: null };
      } catch (failure) {
        const expected = /ERROR:\s+(PT(?:404|409)): ([^\n]+)/.exec(failure.stderr ?? "");
        if (!expected) throw failure;
        return { data: null, error: { code: expected[1], message: expected[2] } };
      }
    },
  };
  context.after(() => {
    delete globalThis.fundmeTestOwner;
    delete globalThis.fundmeTestDb;
  });

  const startup = await sql(`INSERT INTO public.startup_profiles(clerk_user_id, startup_name) VALUES ('${owner}', 'Webhook proof') RETURNING id;`);
  const now = Math.floor(Date.now() / 1000);
  const intent = await call(`public.begin_fundme_subscription('${owner}', 'acc_handler', 'plan_handler', 12300, 'INR', 2, 6,
    'monthly', 2, 'Frozen original terms', 'cycle_end', 'none', 0, ${now + 86400})->>'id'`);
  await call(`public.bind_fundme_subscription('${intent}', '${subscriptionId}', 'https://rzp.io/i/test')`);
  const subscription = { id: subscriptionId, plan_id: "plan_handler", quantity: 1, status: "active",
    notes: { app: "fundme", fundme_intent: intent, fundme_buyer: startup } };
  const invoices = Array.from({ length: 6 }, (_, index) => ({
    id: `inv_${suffix}${index}`, payment_id: `pay_${suffix}${index}`, status: "paid",
    currency: "INR", amount: 12300, amount_paid: 12300, amount_due: 0,
    billing_start: now - index * 100 - 50, billing_end: now - index * 100 + 50,
  }));
  const paymentFor = (invoice) => ({
    id: invoice.payment_id, invoice_id: invoice.id, status: "captured", currency: "INR", amount: 12300,
  });
  const lateRefund = { id: `rfnd_${suffix}`, payment_id: invoices[5].payment_id, status: "processed", amount: 12300 };
  const recoveries = new Map();
  let cancellationPosts = 0;
  let cancellationMarker = false;
  let checkoutResult = "reject";
  let checkoutPosts = 0;
  const createdSubscriptions = [];
  context.mock.method(globalThis, "fetch", async (input, request) => {
    const url = new URL(input);
    assert.equal(url.hostname, "api.razorpay.com", "Reject unexpected network calls");
    if (url.pathname === "/v1/plans/plan_handler") {
      return Response.json({ id: "plan_handler", item: { amount: 12300, currency: "INR" }, period: "monthly", interval: 2 });
    }
    if (url.pathname === "/v1/subscriptions") {
      if (request.method === "GET") return Response.json({ items: createdSubscriptions });
      assert.equal(request.method, "POST");
      checkoutPosts += 1;
      const body = JSON.parse(request.body);
      if (checkoutResult === "reject") {
        assert.equal(body.total_count, 6);
        return Response.json({ error: { code: "BAD_REQUEST_ERROR" } }, { status: 400 });
      }
      if (checkoutResult === "forbidden") {
        return Response.json({ error: { code: "BAD_REQUEST_ERROR", description: "Access denied" } }, { status: 403 });
      }
      assert.equal(body.total_count, 5);
      const created = { id: `sub_creation${checkoutPosts}${suffix}`, plan_id: body.plan_id, quantity: body.quantity,
        status: "created", short_url: "https://rzp.io/i/new", notes: body.notes };
      createdSubscriptions.push(created);
      if (checkoutResult === "lost") throw new Error("Synthetic provider connection loss after create");
      return Response.json(created);
    }
    if (url.pathname === "/v1/invoices") return Response.json({ items: url.searchParams.get("subscription_id") === subscriptionId ? invoices : [] });
    const [, , , requestedSubscription, operation] = url.pathname.split("/");
    const recovery = recoveries.get(requestedSubscription);
    if (recovery) {
      if (operation === "cancel") {
        recovery.posts += 1;
        if (recovery.reject) return Response.json({ error: { code: "BAD_REQUEST_ERROR" } }, { status: 401 });
        if (recovery.ambiguous) throw new Error("Synthetic provider connection loss");
      } else assert.equal(operation, undefined);
      return Response.json(recovery.subscription);
    }
    if (url.pathname === `/v1/subscriptions/${subscriptionId}/cancel`) {
      assert.deepEqual(JSON.parse(request.body), { cancel_at_cycle_end: true });
      cancellationPosts += 1;
      return Response.json(subscription);
    }
    if (url.pathname === `/v1/subscriptions/${subscriptionId}/retrieve_scheduled_changes`) {
      return Response.json(subscription);
    }
    if (url.pathname === `/v1/subscriptions/${subscriptionId}`) {
      return Response.json({ ...subscription, has_scheduled_changes: true, change_scheduled_at: now + 50,
        ...(cancellationMarker ? { cancel_at_cycle_end: true } : {}) });
    }
    const invoice = invoices.find((row) => url.pathname === `/v1/payments/${row.payment_id}`
      || url.pathname === `/v1/payments/${row.payment_id}/refunds`);
    assert.ok(invoice, url.pathname);
    if (url.pathname.endsWith("/refunds")) return Response.json({ items: invoice === invoices[5] ? [lateRefund] : [] });
    return Response.json(paymentFor(invoice));
  });
  const webhook = await import("../../app/api/billing/razorpay/webhook/route.ts");
  const billing = await import("../../app/api/billing/route.ts");
  const postBilling = (action, quoteId) => billing.POST(new Request("https://fundme.test/api/billing", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, quoteId }),
  }));
  const send = (event, tag, extra = {}) => {
    const body = JSON.stringify({ account_id: "acc_handler", event, created_at: now + (event === "subscription.charged" ? 1 : 0),
      payload: { subscription: { entity: subscription }, ...extra } });
    const signature = createHmac("sha256", signingKey).update(body).digest("hex");
    return webhook.POST(new Request("https://fundme.test/api/billing/razorpay/webhook", {
      method: "POST", headers: { "x-razorpay-signature": signature, "x-razorpay-event-id": `${tag}-${suffix}` }, body,
    }));
  };
  const initial = await billing.GET();
  const initialData = await initial.json();
  assert.equal(initialData.checkoutEnabled, false);
  assert.deepEqual(initialData.balance.subscription.offer, {
    amount: 12300, currency: "INR", allowance: 2, period: "monthly", interval: 2, cycles: 6, terms: "Frozen original terms",
    expiry: "cycle_end", rollover: "none", graceDays: 0,
  });

  const charge = { payment: { entity: paymentFor(invoices[0]) } };
  assert.equal((await send("subscription.charged", "charge", charge)).status, 200);
  assert.equal((await send("subscription.activated", "activated")).status, 200);
  assert.equal((await send("subscription.charged", "charge", charge)).status, 200);
  assert.equal((await send("subscription.charged", "duplicate-payment", charge)).status, 200);
  const grantCount = () => sql(`SELECT count(*) FROM public.application_credit_grants WHERE subscription_id = '${intent}';`);
  assert.equal(await grantCount(), "1");
  assert.equal(await sql(`SELECT count(*) FROM public.fundme_billing_events WHERE provider_id = '${subscriptionId}';`), "3");

  simulateAcknowledgementFailure = true;
  const cancelled = await postBilling("cancel");
  assert.equal(cancelled.status, 200);
  const unresolved = (await cancelled.json()).balance.subscription;
  assert.equal(unresolved.cancelPending, true);
  assert.equal(unresolved.cancelScheduled, false);
  assert.equal((await postBilling("cancel")).status, 200);
  assert.equal(cancellationPosts, 1);

  simulateAcknowledgementFailure = false;
  const first = await postBilling("reconcile");
  assert.equal(first.status, 200);
  const firstBalance = (await first.json()).balance.subscription;
  assert.equal(firstBalance.cancelPending, true, "An unspecified pending provider change is not cancellation proof");
  assert.equal(firstBalance.reconciliationPending, true);
  assert.equal(await grantCount(), "4");

  cancellationMarker = true;
  const second = await postBilling("reconcile");
  assert.equal(second.status, 200);
  const secondBalance = (await second.json()).balance.subscription;
  assert.equal(secondBalance.cancelScheduled, true);
  assert.equal(secondBalance.cancelPending, false);
  assert.equal(secondBalance.reconciliationPending, false);
  assert.equal(await grantCount(), "6");
  assert.equal(await sql(`SELECT count(*) FROM public.fundme_billing_refunds WHERE refund_id = '${lateRefund.id}';`), "1");
  assert.equal(await sql(`SELECT count(*) FROM public.application_credit_grants WHERE subscription_id = '${intent}'
    AND payment_id = '${lateRefund.payment_id}' AND revoked_at IS NOT NULL;`), "1");

  async function newRecovery(label) {
    const recoveryOwner = `cancel_${label}_${suffix}`;
    globalThis.fundmeTestOwner = recoveryOwner;
    const buyer = await sql(`INSERT INTO public.startup_profiles(clerk_user_id, startup_name)
      VALUES ('${recoveryOwner}', 'Cancellation proof') RETURNING id;`);
    const recoveryId = await call(`public.begin_fundme_subscription('${recoveryOwner}', 'acc_handler', 'plan_handler', 12300, 'INR', 2, 6,
      'monthly', 2, 'Frozen original terms', 'cycle_end', 'none', 0, ${now + 86400})->>'id'`);
    const providerId = `sub_${label}${suffix}`;
    await call(`public.bind_fundme_subscription('${recoveryId}', '${providerId}', NULL)`);
    const recovery = { id: recoveryId, posts: 0, reject: false, ambiguous: false, subscription: {
      ...subscription, id: providerId, notes: { app: "fundme", fundme_intent: recoveryId, fundme_buyer: buyer },
    } };
    recoveries.set(providerId, recovery);
    return recovery;
  }

  const interrupted = await newRecovery("interrupted");
  failBeforeDispatch = true;
  assert.equal((await postBilling("cancel")).status, 503);
  assert.equal(interrupted.posts, 0);
  const interruptedBalance = async () => (await (await billing.GET()).json()).balance.subscription;
  assert.equal((await interruptedBalance()).cancelDispatch, "leased");
  failBeforeDispatch = false;
  assert.equal((await postBilling("reconcile")).status, 200);
  assert.equal(interrupted.posts, 0, "A second worker cannot dispatch an active lease");
  await sql(`UPDATE public.fundme_subscription_intents
    SET cancel_dispatch_until = now() - interval '1 second' WHERE id = '${interrupted.id}';`);
  assert.equal((await interruptedBalance()).cancelDispatch, "ready");
  assert.equal((await postBilling("reconcile")).status, 200);
  assert.equal(interrupted.posts, 1);
  assert.equal((await interruptedBalance()).cancelScheduled, true);

  const rejected = await newRecovery("rejected");
  rejected.reject = true;
  const declined = await postBilling("cancel");
  assert.equal(declined.status, 200);
  assert.equal((await declined.json()).balance.subscription.cancelDispatch, "rejected");
  assert.equal(rejected.posts, 1);
  rejected.reject = false;
  const retried = await postBilling("cancel");
  assert.equal(retried.status, 200);
  assert.equal((await retried.json()).balance.subscription.cancelScheduled, true);
  assert.equal(rejected.posts, 2);

  const ambiguous = await newRecovery("ambiguous");
  ambiguous.ambiguous = true;
  assert.equal((await postBilling("cancel")).status, 200);
  assert.equal((await postBilling("reconcile")).status, 200);
  assert.equal((await postBilling("cancel")).status, 200);
  assert.equal(ambiguous.posts, 1, "Unknown acknowledgement is never automatically resent");
  const [exception] = JSON.parse(await call("public.list_fundme_cancellation_exceptions()"));
  assert.equal(exception.intent_id, ambiguous.id);
  const resolution = (confirmedNotAccepted) => `public.run_application_operator_action('operator', '${randomUUID()}', 'retry_cancellation', ${quote(JSON.stringify({
    intentId: ambiguous.id, attemptId: exception.attempt_id, confirmedNotAccepted, reason: "Checked the provider audit log",
  }))})`;
  await assert.rejects(call(resolution(true)), /PT409/, "The in-flight review window must elapse");
  await sql(`UPDATE public.fundme_subscription_intents
    SET cancel_dispatch_until = now() - interval '1 second' WHERE id = '${ambiguous.id}';`);
  await assert.rejects(call(resolution(false)), /PT409/);
  await call(resolution(true));
  ambiguous.ambiguous = false;
  const resolved = await postBilling("reconcile");
  assert.equal(resolved.status, 200);
  assert.equal((await resolved.json()).balance.subscription.cancelScheduled, true);
  assert.equal(ambiguous.posts, 2);

  await context.test("Definitive checkout rejection frees the slot while a lost response stays recoverable", async () => {
    const fetchSubscription = async () => (await (await billing.GET()).json()).balance.subscription;
    const quoteId = async () => (await (await billing.GET()).json()).offer.quoteId;
    const checkout = async () => postBilling("checkout", await quoteId());
    process.env.FUNDME_BILLING_ENABLED = "true";
    const checkoutOwner = `checkout_${suffix}`;
    globalThis.fundmeTestOwner = checkoutOwner;
    const buyer = await sql(`INSERT INTO public.startup_profiles(clerk_user_id, startup_name)
      VALUES ('${checkoutOwner}', 'Checkout retry proof') RETURNING id;`);

    assert.equal((await checkout()).status, 503);
    assert.equal((await fetchSubscription()).status, "checkout_rejected");
    assert.equal(await sql(`SELECT count(*) FROM public.fundme_subscription_intents
      WHERE startup_id = '${buyer}' AND status = 'checkout_rejected' AND provider_id IS NULL
      AND checkout_rejection_status = 400 AND checkout_rejected_at IS NOT NULL;`), "1");
    const rejectedId = await sql(`SELECT id FROM public.fundme_subscription_intents WHERE startup_id = '${buyer}';`);
    await assert.rejects(call(`public.bind_fundme_subscription('${rejectedId}', 'sub_rejected', NULL)`), /PT409/);
    assert.equal((await postBilling("reconcile")).status, 404);
    assert.equal(createdSubscriptions.length, 0);

    process.env.FUNDME_SUBSCRIPTION_CYCLES = "5";
    checkoutResult = "forbidden";
    assert.equal((await checkout()).status, 503);
    assert.equal(await sql(`SELECT count(*) FROM public.fundme_subscription_intents
      WHERE startup_id = '${buyer}' AND status = 'checkout_rejected' AND checkout_rejection_status = 403;`), "1");
    assert.equal(createdSubscriptions.length, 0);

    checkoutResult = "create";
    const fresh = await checkout();
    assert.equal(fresh.status, 200);
    assert.equal((await fresh.json()).checkoutUrl, "https://rzp.io/i/new");
    assert.equal((await fetchSubscription()).status, "created");
    assert.equal(await call(`public.reject_fundme_subscription_checkout('${checkoutOwner}',
      '${createdSubscriptions[0].notes.fundme_intent}', 400)`), "f", "A bound checkout cannot be closed");
    assert.equal(createdSubscriptions.length, 1);
    assert.equal(checkoutPosts, 3);

    const lostOwner = `checkout_lost_${suffix}`;
    globalThis.fundmeTestOwner = lostOwner;
    await sql(`INSERT INTO public.startup_profiles(clerk_user_id, startup_name) VALUES ('${lostOwner}', 'Lost response proof');`);
    checkoutResult = "lost";
    assert.equal((await checkout()).status, 503);
    assert.equal((await fetchSubscription()).status, "checkout_pending");
    assert.equal(await call(`public.reject_fundme_subscription_checkout('${checkoutOwner}',
      '${createdSubscriptions[1].notes.fundme_intent}', 400)`), "f", "A different founder cannot close the intent");
    assert.equal((await checkout()).status, 409);
    assert.equal(checkoutPosts, 4, "The second attempt did not send a create request");
    assert.equal((await postBilling("reconcile")).status, 200);
    assert.equal((await fetchSubscription()).status, "created");
    assert.equal(checkoutPosts, 4);
  });

  await context.test("Operator API reaches the 101st receipt through 100 older needs-action rows", async (fixture) => {
    const operator = await import("../../app/api/operator/applications/route.ts");
    const applications = Array.from({ length: 101 }, () => randomUUID()).sort();
    const updatedAt = "2001-01-01T00:00:00.123456+00:00";
    const applicationIds = `ANY(ARRAY[${applications.map(quote).join(",")}]::uuid[])`;
    fixture.after(() => sql(`
      DELETE FROM public.application_operator_queue WHERE application_id = ${applicationIds};
      DELETE FROM public.application_delivery_receipts WHERE application_id = ${applicationIds};
      DELETE FROM public.application_packets WHERE application_id = ${applicationIds};
      DELETE FROM public.funding_applications WHERE id = ${applicationIds};
    `));
    await sql(`
      INSERT INTO public.funding_applications
        (id, startup_id, opportunity_slug, opportunity_name, workflow_slug, destination_url, status, packet_version, updated_at)
      SELECT id, '${startup}', 'proof-' || id, 'Receipt pagination proof', 'proof', '${destination}', 'founder_reported', 1, '${updatedAt}'
        FROM unnest(ARRAY[${applications.map(quote).join(",")}]::uuid[]) AS id;
      INSERT INTO public.application_packets(application_id, version, request_id, body, destination_url)
        SELECT id, 1, gen_random_uuid(), 'Receipt pagination proof', '${destination}'
        FROM public.funding_applications WHERE startup_id = '${startup}';
      INSERT INTO public.application_delivery_receipts(application_id, packet_version, kind, reference)
        SELECT id, 1, 'founder_reported', 'Receipt pagination proof'
        FROM public.funding_applications WHERE startup_id = '${startup}';
      INSERT INTO public.application_operator_queue(application_id, state)
        SELECT id, 'needs_action' FROM public.funding_applications WHERE startup_id = '${startup}' AND id <> '${applications[100]}';
    `);
    const receipts = (cursor) => operator.GET(new Request(`https://fundme.test/api/operator/applications${cursor
      ? `?${new URLSearchParams(cursor)}` : ""}`));
    assert.equal((await receipts()).status, 403);
    globalThis.fundmeTestOwner = "fixture_operator";
    assert.equal((await receipts({ afterAt: updatedAt })).status, 400);
    assert.equal((await receipts({ afterAt: "2001-02-30T00:00:00Z", afterId: applications[0] })).status, 400);
    const first = await receipts();
    assert.equal(first.status, 200);
    const page = await first.json();
    assert.deepEqual(page.rows.map((row) => row.id), applications.slice(0, 100));
    assert.ok(page.rows.every((row) => row.review_state === "needs_action" && row.reported_reference === null));
    assert.match(page.rows[99].updated_at, /\.123456(?:Z|[+-]\d{2}:\d{2})$/);
    assert.deepEqual(page.next, { afterAt: page.rows[99].updated_at, afterId: applications[99] });
    const second = await receipts(page.next);
    assert.equal(second.status, 200);
    const next = await second.json();
    assert.equal(next.rows[0].id, applications[100]);
    assert.equal(next.rows[0].review_state, "review");
    assert.ok(next.rows.every((row) => !applications.slice(0, 100).includes(row.id)));
    await assert.rejects(sql("SELECT public.list_application_operator_queue('fixture_operator', NULL, NULL);", "authenticated"), /42501/);
  });

});
