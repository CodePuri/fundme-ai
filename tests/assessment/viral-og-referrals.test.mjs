import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(".");

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("share route includes dynamic next/og scorecard and Twitter/OG image metadata", () => {
  const ogPath = path.join(ROOT, "app/share/[shareToken]/opengraph-image.tsx");
  assert.ok(fs.existsSync(ogPath), "Dynamic OG image route must exist");

  const ogSrc = read("app/share/[shareToken]/opengraph-image.tsx");
  assert.ok(ogSrc.includes("ImageResponse"), "Must generate dynamic ImageResponse from next/og");
  assert.ok(ogSrc.includes('from "next/og"') || ogSrc.includes("from 'next/og'"), "Must use built-in next/og");
  assert.ok(ogSrc.includes("getPublicShareReport"), "Must load scorecard via getPublicShareReport");
  assert.ok(ogSrc.includes("#fcfaf7"), "Must use warm #fcfaf7 brand background");
  assert.ok(ogSrc.includes("#ff6b3d"), "Must highlight score in #ff6b3d");
  assert.ok(ogSrc.includes("Audited on tryfundme.in"), "Must include Audited on tryfundme.in footer");
  assert.ok(!ogSrc.includes('runtime = "edge"') && !ogSrc.includes("runtime = 'edge'"), "Avoid Edge runtime for next/og");

  const sharePage = read("app/share/[shareToken]/page.tsx");
  assert.ok(sharePage.includes("opengraph-image"), "Must wire dynamic opengraph-image URL in metadata");
  assert.ok(sharePage.includes("twitter"), "Must wire Twitter card images metadata");
});

test("Neon migration 006 defines share_referral_conversions and safe SECURITY DEFINER conversion RPC", () => {
  const sqlPath = path.join(ROOT, "database/neon/006-viral-share-referrals.sql");
  assert.ok(fs.existsSync(sqlPath), "006-viral-share-referrals.sql must exist");

  const sql = read("database/neon/006-viral-share-referrals.sql");
  assert.ok(sql.includes("share_referral_conversions"), "Must create share_referral_conversions table");
  assert.ok(sql.includes("referred_clerk_user_id text PRIMARY KEY"), "Must enforce 1 conversion per referred user");
  assert.ok(sql.includes("record_share_referral_conversion"), "Must define record_share_referral_conversion RPC");
  assert.ok(sql.includes("SECURITY DEFINER"), "RPC must be SECURITY DEFINER");
  assert.ok(sql.includes("SET search_path TO ''"), "RPC must lock search_path");
  assert.ok(sql.includes("GRANT EXECUTE ON FUNCTION public.record_share_referral_conversion"), "Must grant execute to fundme_runtime");
  assert.ok(sql.includes("fundme_runtime"), "Must target fundme_runtime role");
  assert.ok(sql.includes("application_credit_grants"), "Must grant +1 bonus credit via application_credit_grants");
  assert.ok(sql.includes("share_referral_code"), "Must map assessments.share_referral_code");
});

test("founders repository and analyze/save endpoints extract and record referral conversions safely", () => {
  const foundersSrc = read("lib/db/founders.ts");
  assert.ok(foundersSrc.includes("record_share_referral_conversion"), "foundersRepository must wrap record_share_referral_conversion");
  assert.ok(foundersSrc.includes("attach_assessment_referral_code"), "foundersRepository must wrap attach_assessment_referral_code");

  const analyzeSrc = read("app/api/assessment/analyze/route.ts");
  assert.ok(analyzeSrc.includes("referralCode"), "Analyze route must extract referralCode");
  assert.ok(analyzeSrc.includes("attach_assessment_referral_code"), "Analyze route must attach referralCode to pending assessment");

  const saveSrc = read("app/api/assessment/save/route.ts");
  assert.ok(saveSrc.includes("referralCode"), "Save route must accept referralCode");
  assert.ok(saveSrc.includes("record_share_referral_conversion"), "Save route must record share referral conversion");
});

test("funding readiness report exposes 1-click viral social share controls and Referral Bonus badge", () => {
  const reportSrc = read("components/assessment/funding-readiness-report.tsx");
  assert.ok(reportSrc.includes("Share on X"), "Must include Share on X control");
  assert.ok(reportSrc.includes("Share on LinkedIn"), "Must include Share on LinkedIn control");
  assert.ok(reportSrc.includes("Copy Scorecard Link"), "Must include Copy Scorecard Link control");
  assert.ok(reportSrc.includes("Referral Bonus (+1 Free Filing)"), "Must display Referral Bonus (+1 Free Filing) badge");
});

test("WinningApplicationsVault uses live POST /api/roast yc-benchmark and accessible button cards", () => {
  const vaultSrc = read("components/public/homepage-v2/winning-applications-vault.tsx");
  assert.ok(vaultSrc.includes("/api/roast"), "Must call live POST /api/roast");
  assert.ok(vaultSrc.includes("yc-benchmark"), "Must send mode: yc-benchmark");
  assert.ok(vaultSrc.includes("toast.promise"), "Must use Sonner toast.promise()");
  assert.ok(vaultSrc.includes("Compare My Answer to YC Standard"), "Must render YC Standard CTA label");
  assert.ok(!vaultSrc.includes('input.toLowerCase().includes("ai-powered")') && !vaultSrc.includes('includes("ai-powered")'), "Must remove fake client ai-powered heuristic");
  assert.ok(!vaultSrc.includes("setTimeout("), "Must remove simulated setTimeout");
  assert.ok(!/<div\b[^>]*onClick=/s.test(vaultSrc), "Must replace clickable div cards with accessible <button type='button'>");
});

test("root app/page.tsx serves HomepageV2 and homepage-v2.tsx includes Clerk auth, mobile nav, grid FAQ, and footer clearance", () => {
  const rootPage = read("app/page.tsx");
  assert.ok(rootPage.includes("HomepageV2"), "Root / must render HomepageV2");
  assert.ok(!rootPage.includes("PublicHomepage"), "Root / must replace legacy PublicHomepage");

  const v2Page = read("app/v2/page.tsx");
  assert.ok(v2Page.includes("HomepageV2") || v2Page.includes('redirect("/")'), "/v2 must stay consistent with /");

  const hpSrc = read("components/public/homepage-v2/homepage-v2.tsx");
  assert.ok(hpSrc.includes('href="/"'), "Header brand link must point to /");
  assert.ok(!hpSrc.includes('href="/v2"'), "Header brand link must not point to /v2");
  assert.ok(hpSrc.includes("UserButton"), "Must render Clerk UserButton when signed in");
  assert.ok(hpSrc.includes("Dashboard"), "Must link to Dashboard when signed in");
  assert.ok(hpSrc.includes("md:hidden"), "Must include responsive mobile header menu");
  assert.ok(hpSrc.includes("pb-24 sm:pb-0"), "Footer must clear sticky mobile CTA bar");
  assert.ok(hpSrc.includes("grid-template-rows") || hpSrc.includes("gridTemplateRows"), "FAQ must animate via CSS grid-template-rows");
  assert.ok(!hpSrc.includes('height: "auto"'), "FAQ must not animate height: auto");
});

test("ShareScorecardOgImage renders 1200x630 PNG scorecard for both valid and missing tokens", async (t) => {
  const base = new URL("../../", import.meta.url);
  const ts = (await import("typescript")).default;
  let activeReport = {
    shareToken: "sh_demo_001",
    startupName: "PayPilot AI",
    readinessScore: 78,
    verdict: "Partner-Ready With Minor Proof Gaps",
    conciseVerdict: "Strong B2B wedge and clear revenue velocity.",
    confidence: "high",
    evidenceCoverage: 82,
    strongestDimension: "traction-proof",
    weakestDimension: "market-clarity",
    tractionState: "positive",
    dimensions: [
      { id: "traction-proof", label: "Traction proof", score: 88, explanation: "Paid pilots verified." },
    ],
    publicActions: [],
    generatedAt: "2026-11-26T00:00:00.000Z",
    referralCode: "PREVIEW-1234ABCD",
  };

  globalThis.fundmeOgFixture = {
    getPublicShareReport: async () => activeReport,
  };

  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === "@/lib/assessment/share-server") {
        return {
          url: `data:text/javascript,${encodeURIComponent(
            "export const getPublicShareReport = (...args) => globalThis.fundmeOgFixture.getPublicShareReport(...args);"
          )}`,
          shortCircuit: true,
        };
      }
      if (specifier === "next/og") return next("next/og.js", context);
      if (specifier.startsWith("@/")) return next(new URL(`${specifier.slice(2)}.ts`, base).href, context);
      return next(specifier, context);
    },
    load(url, context, next) {
      if (url.includes("opengraph-image.tsx")) {
        const filePath = fileURLToPath(url);
        const source = fs.readFileSync(filePath, "utf8");
        const transpiled = ts.transpileModule(source, {
          compilerOptions: {
            jsx: ts.JsxEmit.ReactJSX,
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2022,
          },
        });
        return { format: "module", source: transpiled.outputText, shortCircuit: true };
      }
      return next(url, context);
    },
  });

  t.after(() => {
    hooks.deregister();
    delete globalThis.fundmeOgFixture;
  });

  const { default: ShareScorecardOgImage, size, contentType } = await import(
    `../../app/share/[shareToken]/opengraph-image.tsx?test=${Date.now()}`
  );
  assert.deepEqual(size, { width: 1200, height: 630 });
  assert.equal(contentType, "image/png");

  const validRes = await ShareScorecardOgImage({ params: Promise.resolve({ shareToken: "sh_demo_001" }) });
  assert.equal(validRes.status, 200);
  assert.match(validRes.headers.get("content-type") || "", /image\/png/);
  const validBuf = Buffer.from(await validRes.arrayBuffer());
  assert.equal(validBuf.subarray(0, 4).toString("hex"), "89504e47", "Must output valid PNG signature bytes");

  activeReport = null;
  const fallbackRes = await ShareScorecardOgImage({ params: Promise.resolve({ shareToken: "sh_missing" }) });
  assert.equal(fallbackRes.status, 200);
  const fallbackBuf = Buffer.from(await fallbackRes.arrayBuffer());
  assert.equal(fallbackBuf.subarray(0, 4).toString("hex"), "89504e47", "Fallback card must also output valid PNG");
});

test("save route forwards referralCode to record_share_referral_conversion and survives invalid referral failures", async (t) => {
  const base = new URL("../../", import.meta.url);
  const recordedCalls = [];
  let shouldThrowOnReferral = false;

  const fixtures = {
    "@clerk/nextjs/server": "export const auth = f.auth; export const currentUser = f.currentUser;",
    "@/lib/db/database": "export const getDatabase = f.getDatabase;",
    "@/lib/assessment/database": `
      export class AssessmentClaimError extends Error {
        constructor(message, tokenMissing) { super(message); this.tokenMissing = tokenMissing; }
      }
      export const claimAssessmentForUser = f.claimAssessmentForUser;
      export const saveAssessmentToDatabase = f.saveAssessmentToDatabase;`,
    "@/lib/analytics/events": "export const logAnalyticsEvent = () => {};",
    "@/lib/email/brevo": "export const sendAssessmentSavedEmail = async () => ({ ok: true });",
    "@/lib/email/security": "export const configuredEmailOrigin = () => null; export const recipientHash = () => 'h'; export const verifiedPrimaryEmail = () => null;",
  };

  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (Object.hasOwn(fixtures, specifier)) {
        return {
          url: `data:text/javascript,${encodeURIComponent(`const f = globalThis.fundmeSaveReferralFixture;\n${fixtures[specifier]}`)}`,
          shortCircuit: true,
        };
      }
      if (specifier === "next/server") return next("next/server.js", context);
      if (specifier.startsWith("@/")) return next(new URL(`${specifier.slice(2)}.ts`, base).href, context);
      return next(specifier, context);
    },
  });

  globalThis.fundmeSaveReferralFixture = {
    auth: async () => ({ userId: "user_referred_01" }),
    currentUser: async () => null,
    claimAssessmentForUser: async () => ({
      assessmentId: "assess_claimed_01",
      assessment: { id: "assess_claimed_01", startup_name: "Acme AI", readiness_score: 74, verdict: "Ready" },
    }),
    saveAssessmentToDatabase: async () => ({ id: "assess_direct_01", ok: true }),
    getDatabase: () => ({
      async record_share_referral_conversion(args) {
        recordedCalls.push(args);
        if (shouldThrowOnReferral) throw new Error("Invalid referral error");
        return { data: { ok: true, credited: true } };
      },
    }),
  };

  t.after(() => {
    hooks.deregister();
    delete globalThis.fundmeSaveReferralFixture;
  });

  const { POST } = await import(`../../app/api/assessment/save/route.ts?test=${Date.now()}`);

  const claimRes = await POST(new Request("https://tryfundme.in/api/assessment/save", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ claimToken: "claim_tok_1", referralCode: "PREVIEW-REF11111" }),
  }));
  assert.equal(claimRes.status, 200);
  assert.deepEqual(recordedCalls.at(-1), {
    p_referral_code: "PREVIEW-REF11111",
    p_referred_user_id: "user_referred_01",
    p_claim_token: "claim_tok_1",
  });

  shouldThrowOnReferral = true;
  const directRes = await POST(new Request("https://tryfundme.in/api/assessment/save", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      session: {
        claimToken: "claim_tok_2",
        input: { founderName: "Riya", startupName: "RiyaCo" },
        report: { readinessScore: 68, verdict: "Good" },
        earlyAccess: { email: "", status: "idle", referralCode: "PREVIEW-REF22222" },
      },
    }),
  }));
  assert.equal(directRes.status, 200, "Save must never crash if referral conversion fails");
  assert.deepEqual(recordedCalls.at(-1), {
    p_referral_code: "PREVIEW-REF22222",
    p_referred_user_id: "user_referred_01",
    p_claim_token: "claim_tok_2",
  });
});
