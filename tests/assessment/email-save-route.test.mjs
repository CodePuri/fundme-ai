import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

test("both assessment save paths email only the verified primary and link to the authenticated owner's workspace", async (t) => {
  const base = new URL("../../", import.meta.url);
  const fixtures = {
    "@clerk/nextjs/server": "export const auth = f.auth; export const currentUser = f.currentUser;",
    "@/lib/db/database": "export const getDatabase = f.getDatabase;",
    "@/lib/assessment/database": `
      export const AssessmentClaimError = f.AssessmentClaimError;
      export const claimAssessmentForUser = f.claimAssessmentForUser;
      export const saveAssessmentToDatabase = f.saveAssessmentToDatabase;
      export const getLatestAssessmentForUser = f.getLatestAssessmentForUser;
      export const getAssessmentByClaimToken = f.getAssessmentByClaimToken;`,
    "@/lib/analytics/referrals": "export const recordReferralSignup = () => {};",
    "@/lib/analytics/events": "export const logAnalyticsEvent = () => {};",
  };
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (Object.hasOwn(fixtures, specifier)) {
        return { url: `data:text/javascript,${encodeURIComponent("const f = globalThis.fundmeEmailRouteFixture;" + fixtures[specifier])}`, shortCircuit: true };
      }
      if (specifier === "next/server") return next("next/server.js", context);
      if (specifier.startsWith("@/")) return next(new URL(`${specifier.slice(2)}.ts`, base).href, context);
      return next(specifier, context);
    },
  });

  const requests = [];
  const claimed = [];
  let assessmentId;
  let claimFailure;
  const savedTokens = [];
  const savedAssessments = [];
  const dispatches = [];
  let owner = "test-owner";
  const secondary = { emailAddress: "secondary@example.test", verification: { status: "verified" } };
  const primary = { emailAddress: "primary@example.test", verification: { status: "verified" } };
  const user = { id: owner, firstName: "Founder", emailAddresses: [secondary, primary], primaryEmailAddress: primary };
  class AssessmentClaimError extends Error {
    constructor(message, tokenMissing) {
      super(message);
      this.tokenMissing = tokenMissing;
    }
  }
  globalThis.fundmeEmailRouteFixture = {
    AssessmentClaimError,
    auth: () => ({ userId: owner }),
    currentUser: () => user,
    claimAssessmentForUser(input) {
      claimed.push(input);
      if (claimFailure) throw claimFailure;
      assessmentId = "claimed-assessment";
      return { assessmentId, assessment: { startup_name: "Fixture", readiness_score: 70 } };
    },
    saveAssessmentToDatabase(input) {
      const { claimToken, clerkUserId } = input;
      assert.equal(clerkUserId, owner);
      savedTokens.push(claimToken);
      savedAssessments.push(input);
      assessmentId = "direct-assessment";
      return { id: assessmentId, ok: true };
    },
    getDatabase: () => ({
      begin_fundme_assessment_email(args) {
        dispatches.push(args);
        assert.equal(args.p_id, assessmentId);
        assert.equal(args.p_owner, owner);
        return { data: "synthetic-dispatch" };
      },
      finish_fundme_assessment_email(args) {
        assert.equal(args.p_id, assessmentId);
        return { data: true };
      },
    }),
    getLatestAssessmentForUser(actor) {
      assert.equal(actor, owner);
      return { hasAssessment: true, assessment: { id: assessmentId } };
    },
    getAssessmentByClaimToken() {
      assert.fail("Tokenless workspace must use the signed-in owner's assessment.");
    },
  };
  t.after(() => { hooks.deregister(); delete globalThis.fundmeEmailRouteFixture; });
  for (const [name, value] of Object.entries({
    BREVO_API_KEY: "synthetic", BREVO_FROM_EMAIL: "notifications@email.tryfundme.in",
    NEXT_PUBLIC_APP_URL: "https://fundme.example.test",
  })) {
    const previous = process.env[name];
    process.env[name] = value;
    t.after(() => previous === undefined ? delete process.env[name] : process.env[name] = previous);
  }
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.brevo.com/v3/smtp/email");
    requests.push(JSON.parse(options.body));
    return Response.json({ messageId: "synthetic" }, { status: 201 });
  });

  const { POST } = await import("../../app/api/assessment/save/route.ts");
  const { GET } = await import("../../app/api/assessment/latest/route.ts");
  const direct = { session: { claimToken: "private-direct-token", input: { startupName: "Fixture" }, report: { readinessScore: 70, verdict: "Fixture" } } };
  const claim = { claimToken: "private-claim-token" };
  const save = (body) => POST(new Request("https://request.example.test/api/assessment/save", {
    method: "POST",
    headers: { host: "forwarded.example.test", "x-forwarded-proto": "http" },
    body: JSON.stringify(body),
  }));

  for (const body of [claim, direct]) {
    const response = await save(body);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).assessmentId, assessmentId);
    const email = requests.at(-1);
    const workspace = "https://fundme.example.test/app/preview";
    assert.deepEqual(email.to, [{ email: primary.emailAddress }]);
    assert.ok(email.htmlContent.includes(`href="${workspace}"`));
    assert.ok(email.textContent.includes(workspace));
    assert.doesNotMatch(JSON.stringify(email), /claim_token|private-(?:direct|claim)-token|(?:request|forwarded)\.example/);
    const latest = new URL("/api/assessment/latest", workspace);
    assert.equal((await (await GET(new Request(latest))).json()).assessment.id, assessmentId);
    owner = null;
    assert.equal((await GET(new Request(latest))).status, 401);
    owner = user.id;
  }
  assert.equal(claimed[0].userEmail, primary.emailAddress);
  user.emailAddresses = [secondary];
  user.primaryEmailAddress = { ...primary, verification: { status: "unverified" } };
  assert.equal((await save(claim)).status, 200);
  assert.equal((await save(direct)).status, 200);
  assert.equal(claimed.at(-1).userEmail, null);
  user.primaryEmailAddress = primary;
  for (const origin of ["http://fundme.example.test", "https://fundme.example.test/app", "https://user@fundme.example.test", ""]) {
    process.env.NEXT_PUBLIC_APP_URL = origin;
    assert.equal((await save(direct)).status, 200);
  }
  assert.equal(requests.length, 2);

  const previousSaves = savedTokens.length;
  claimFailure = new Error("Synthetic failure after a possibly committed claim.");
  const ambiguous = await save({ ...direct, ...claim });
  assert.equal(ambiguous.status, 503);
  assert.equal(savedTokens.length, previousSaves);
  assert.deepEqual(await ambiguous.json(), { ok: false, error: "Assessment claim is temporarily unavailable." });

  claimFailure = new AssessmentClaimError("Already claimed by another account.", false);
  assert.equal((await save({ ...direct, ...claim })).status, 400);
  assert.equal(savedTokens.length, previousSaves);

  claimFailure = new AssessmentClaimError("Assessment not found for the provided claim token.", true);
  assert.equal((await save(claim)).status, 400);
  assert.equal((await save({ ...direct, ...claim })).status, 200);
  assert.deepEqual(savedTokens.slice(previousSaves), [claim.claimToken]);

  process.env.NEXT_PUBLIC_APP_URL = "https://fundme.example.test";
  await t.test("incomplete direct saves persist and email the same defaults", async () => {
    const incomplete = await save({ session: { input: {}, report: {} } });
    assert.equal(incomplete.status, 200);
    assert.equal(savedAssessments.at(-1).founderName, "Founder");
    assert.equal(savedAssessments.at(-1).startupName, "Your startup");
    assert.deepEqual(savedAssessments.at(-1).report, { readinessScore: 0, verdict: "Pending Assessment" });
    assert.deepEqual(savedAssessments.at(-1).rawSession.report, savedAssessments.at(-1).report);
    assert.equal(requests.at(-1).subject, "Your FundMe Funding Readiness Diagnosis (0/100) — Your startup");
    assert.match(requests.at(-1).textContent, /^Hi Founder,[\s\S]+Readiness Score: 0\/100\nVerdict: Pending Assessment\n/);
  });

  await t.test("invalid email fields are rejected before any save, claim or dispatch", async () => {
    const counts = [savedAssessments.length, claimed.length, dispatches.length, requests.length];
    const invalidSessions = [
      { input: {}, report: { verdict: { label: "Invalid" } } },
      { input: {}, report: { readinessScore: "70" } },
      { input: { startupName: [] }, report: {} },
    ];
    for (const session of invalidSessions) {
      const invalid = { session };
      assert.equal((await save(invalid)).status, 400);
      assert.equal((await save({ ...invalid, ...claim })).status, 400);
      assert.deepEqual([savedAssessments.length, claimed.length, dispatches.length, requests.length], counts);
    }
  });
});
