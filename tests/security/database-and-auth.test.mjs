import test from "node:test";
import assert from "node:assert/strict";
import { getPublicShareReport, createOrGetShareToken } from "../../lib/assessment/share-server.ts";
import { claimAssessmentForUser, saveAssessmentToDatabase, getLatestAssessmentForUser, getAssessmentByClaimToken } from "../../lib/assessment/database.ts";
import { checkRateLimit } from "../../lib/security/rate-limit.ts";
import { sanitizeAnalyticsProperties } from "../../lib/analytics/contracts.ts";
import { assertStagingIntegrationEnvironment } from "../helpers/staging-integration-environment.mjs";

assertStagingIntegrationEnvironment();

test("Security: Anonymous caller CANNOT create a share token for an existing claimed assessment", async () => {
  const userA = "user_owner_alice_" + Date.now();
  const mockReport = {
    rubricVersion: "fundme-demo-rubric@1",
    generatedAt: new Date().toISOString(),
    readinessScore: 65,
    verdict: "Promising",
    conciseVerdict: "Promising.",
    evidenceCoverage: 60,
    confidence: "medium",
    completionState: "complete",
    tractionState: "unverified",
    strongestDimension: "problem-clarity",
    weakestDimension: "traction-proof",
    dimensions: [],
    evidence: [],
    findings: [],
    founderReview: { credibility: "", founderMarketFit: "", profilePositioning: "" },
    startupReview: { problem: "", solution: "", market: "", differentiation: "", traction: "", fundingNarrative: "" },
    deckReview: { status: "not-provided", summary: "", findings: [] },
    actions: [],
  };

  const saved = await saveAssessmentToDatabase({
    claimToken: "claim-alice-private-" + Date.now(),
    clerkUserId: userA,
    founderName: "Alice",
    startupName: "AliceCo",
    report: mockReport,
  });

  // Anonymous attempt (clerkUserId undefined / omitted) must be rejected
  await assert.rejects(
    async () => {
      await createOrGetShareToken({
        assessmentId: saved.id,
        clerkUserId: undefined,
      });
    },
    /Access denied/
  );
});

test("Security: Authenticated Founder B cannot hijack or share Founder A assessment", async () => {
  const userA = "user_sec_alice_" + Date.now();
  const userB = "user_sec_bob_" + Date.now();
  const claimTokenA = "claim-alice-auth-" + Date.now();

  const mockReport = {
    rubricVersion: "fundme-demo-rubric@1",
    generatedAt: new Date().toISOString(),
    readinessScore: 70,
    verdict: "Strong",
    conciseVerdict: "Strong.",
    evidenceCoverage: 70,
    confidence: "high",
    completionState: "complete",
    tractionState: "verified",
    strongestDimension: "founder-credibility",
    weakestDimension: "traction-proof",
    dimensions: [],
    evidence: [],
    findings: [],
    founderReview: { credibility: "", founderMarketFit: "", profilePositioning: "" },
    startupReview: { problem: "", solution: "", market: "", differentiation: "", traction: "", fundingNarrative: "" },
    deckReview: { status: "not-provided", summary: "", findings: [] },
    actions: [],
  };

  const savedA = await saveAssessmentToDatabase({
    claimToken: claimTokenA,
    clerkUserId: userA,
    founderName: "Alice",
    startupName: "AliceCo",
    report: mockReport,
  });

  // 1. Bob cannot claim Alice assessment
  await assert.rejects(
    async () => {
      await claimAssessmentForUser({
        clerkUserId: userB,
        claimToken: claimTokenA,
      });
    },
    /already been claimed by another account/
  );

  // 2. Bob cannot generate share token for Alice assessment
  await assert.rejects(
    async () => {
      await createOrGetShareToken({
        assessmentId: savedA.id,
        clerkUserId: userB,
      });
    },
    /Access denied/
  );

  // 3. Bob cannot fetch Alice assessment via getLatestAssessmentForUser
  const bobLatest = await getLatestAssessmentForUser(userB);
  assert.equal(bobLatest.hasAssessment, false);

  // 4. Bob cannot fetch Alice claimed assessment via getAssessmentByClaimToken
  await assert.rejects(
    async () => {
      await getAssessmentByClaimToken(claimTokenA, userB);
    },
    /Access denied/
  );
});

test("Security: Public share token returns strictly sanitized representation without private data", async () => {
  const mockReport = {
    rubricVersion: "fundme-demo-rubric@1",
    generatedAt: new Date().toISOString(),
    readinessScore: 68,
    verdict: "Promising opportunity",
    conciseVerdict: "Promising.",
    evidenceCoverage: 75,
    confidence: "high",
    completionState: "complete",
    tractionState: "verified",
    strongestDimension: "founder-credibility",
    weakestDimension: "market-clarity",
    dimensions: [{ id: "founder-credibility", label: "Founder credibility", score: 85 }],
    evidence: [{ id: "ev1", quote: "Private founder transcript..." }],
    findings: [{ id: "f1", title: "Strong background", rawQuote: "Private quote" }],
    founderReview: { credibility: "Strong", founderMarketFit: "Aligned", profilePositioning: "Solid" },
    startupReview: { problem: "", solution: "", market: "", differentiation: "", traction: "", fundingNarrative: "" },
    deckReview: { status: "not-provided", summary: "", findings: [] },
    actions: [{ horizon: "fix-now", title: "Polish deck", detail: "Update financial model" }],
  };

  const testClaim = "claim-share-sec-" + Date.now();
  const saved = await saveAssessmentToDatabase({
    claimToken: testClaim,
    clerkUserId: "user_share_owner_valid",
    founderName: "Owner",
    startupName: "OwnerCo",
    report: mockReport,
  });

  const { shareToken } = await createOrGetShareToken({
    assessmentId: saved.id,
    clerkUserId: "user_share_owner_valid",
  });

  const publicReport = await getPublicShareReport(shareToken);
  assert.ok(publicReport, "Public share report must resolve");
  assert.equal(publicReport.startupName, "OwnerCo");
  assert.equal(publicReport.readinessScore, 68);

  const repObj = publicReport;
  assert.equal(repObj.clerk_user_id, undefined);
  assert.equal(repObj.claim_token, undefined);
  assert.equal(repObj.claimToken, undefined);
  assert.equal(repObj.raw_session, undefined);
  assert.equal(repObj.rawSession, undefined);
  assert.equal(repObj.email, undefined);
});

test("Security: Rate Limiter blocks excessive requests per IP window", () => {
  const mockReq = {
    headers: new Headers({ "x-forwarded-for": "198.51.100.42" }),
  };

  const config = { maxRequests: 5, windowMs: 1000 };

  for (let i = 0; i < 5; i++) {
    const res = checkRateLimit(mockReq, "test-action", config);
    assert.equal(res.allowed, true);
  }

  const blocked = checkRateLimit(mockReq, "test-action", config);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
});
