import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);

test("middleware protects all /app/* routes except /app/preview when Clerk is absent", () => {
  const mw = fs.readFileSync(path.resolve("middleware.ts"), "utf8");
  assert.ok(
    !mw.includes("'/app/applications', '/app/applications/(.*)'") &&
      !mw.includes('"/app/applications", "/app/applications/(.*)"'),
    "Should match /app/(.*) broadly, not an incomplete subset",
  );
  assert.ok(
    mw.includes('"/app", "/app/(.*)"') ||
      mw.includes('"/app/:path*"') ||
      mw.includes('"/app/(.*)"'),
    "Must guard all /app/* routes fail-closed",
  );
  assert.ok(mw.includes("/app/preview"), "Must allow /app/preview");
  assert.ok(mw.includes("503"), "Must fail closed with 503 when Clerk keys are absent");
});

test("public routes expose /roast, /api/roast, /proof, /api/applications/tracker-summary, and /api/cron/billing safely", async () => {
  const pub = fs.readFileSync(path.resolve("lib/assessment/public-routes.ts"), "utf8");
  for (const route of [
    "/roast",
    "/roast/(.*)",
    "/api/roast",
    "/proof",
    "/proof/(.*)",
    "/api/applications/tracker-summary",
    "/api/applications/submit-batch",
    "/api/cron/billing",
    "/api/email/inbound-reply",
  ]) {
    assert.ok(pub.includes(`"${route}"`), `Missing public route pattern: ${route}`);
  }

  const { createRouteMatcher } = require("@clerk/nextjs/server");
  const { NextRequest } = require("next/server");
  const { CLERK_PUBLIC_ROUTE_PATTERNS, isClerkIndependentPublicPath } = await import(
    "../../lib/assessment/public-routes.ts"
  );
  const isPublicRoute = createRouteMatcher(CLERK_PUBLIC_ROUTE_PATTERNS);

  for (const pathname of [
    "/roast",
    "/roast/sample",
    "/proof",
    "/proof/DOCKET-123",
    "/api/roast",
    "/api/applications/tracker-summary",
    "/api/applications/submit-batch",
    "/api/cron/billing",
    "/api/email/inbound-reply",
  ]) {
    assert.equal(isPublicRoute(new NextRequest(`https://tryfundme.in${pathname}`)), true, pathname);
  }

  for (const pathname of ["/roastevil", "/proofevil", "/app", "/app/settings", "/app/previewevil"]) {
    assert.equal(isPublicRoute(new NextRequest(`https://tryfundme.in${pathname}`)), false, pathname);
    assert.equal(isClerkIndependentPublicPath(pathname), false, pathname);
  }

  assert.equal(isClerkIndependentPublicPath("/proof"), true);
  assert.equal(isClerkIndependentPublicPath("/proof/DOCKET-123"), true);
  assert.equal(isClerkIndependentPublicPath("/roast"), true);
  assert.equal(isClerkIndependentPublicPath("/app/preview"), true);
});

test("cron billing route uses typed billingRepository.list_due_fundme_subscription_intents", () => {
  const cron = fs.readFileSync(path.resolve("app/api/cron/billing/route.ts"), "utf8");
  const billingRepo = fs.readFileSync(path.resolve("lib/db/billing.ts"), "utf8");
  assert.ok(!cron.includes("db.query("), "Must call typed billingRepository method instead of db.query");
  assert.ok(cron.includes("list_due_fundme_subscription_intents"), "Must call list_due_fundme_subscription_intents");
  assert.ok(billingRepo.includes("list_due_fundme_subscription_intents"), "billingRepository must define list_due_fundme_subscription_intents");
  assert.ok(billingRepo.includes("{ scalar, rows }"), "billingRepository must inject rows executor");
});

test("tracker-summary uses ApplicationList.applications and real DB status enums", () => {
  const summary = fs.readFileSync(path.resolve("app/api/applications/tracker-summary/route.ts"), "utf8");
  assert.ok(summary.includes(".applications"), "Must read ApplicationList.applications");
  for (const status of ["draft", "founder_action_required", "founder_reported", "delivery_verified"]) {
    assert.ok(summary.includes(`"${status}"`), `Expected real DB status ${status}`);
  }
  assert.ok(!summary.includes('"ready_to_file"'), "Must not use nonexistent ready_to_file status");

  const settings = fs.readFileSync(path.resolve("app/app/settings/page.tsx"), "utf8");
  assert.ok(settings.includes('tone="neutral"'), "Settings Badge must use valid tone='neutral'");
});

test("next.config.ts removes ignoreBuildErrors and configures serverExternalPackages for pdf-parse", () => {
  const nextConfig = fs.readFileSync(path.resolve("next.config.ts"), "utf8");
  assert.ok(!nextConfig.includes("ignoreBuildErrors: true"), "Must remove ignoreBuildErrors: true");
  assert.ok(nextConfig.includes("serverExternalPackages"), "Must configure serverExternalPackages");
  assert.ok(nextConfig.includes("pdf-parse"), "Must externalize pdf-parse");
  assert.ok(nextConfig.includes("pdfjs-dist"), "Must externalize pdfjs-dist");
});

test("vercel.json schedules /api/cron/billing and enables cx/fundme-concierge-launch deployment", () => {
  const vercel = JSON.parse(fs.readFileSync(path.resolve("vercel.json"), "utf8"));
  assert.equal(vercel.git?.deploymentEnabled?.["cx/fundme-concierge-launch"], true);
  assert.ok(
    Array.isArray(vercel.crons) &&
      vercel.crons.some((c) => c.path === "/api/cron/billing" && typeof c.schedule === "string"),
    "Must schedule /api/cron/billing cron",
  );
});

test("Turnstile helper fails closed when secret is configured and verifies via transport", async () => {
  const { verifyTurnstileToken } = await import("../../lib/security/turnstile.ts");
  const missingResult = await verifyTurnstileToken("", "1.2.3.4", {
    secretKey: "1x0000000000000000000000000000000AA",
  });
  assert.equal(missingResult.ok, false);

  const bypassWhenUnset = await verifyTurnstileToken("", "1.2.3.4", { secretKey: "" });
  assert.equal(bypassWhenUnset.ok, true);

  const accepted = await verifyTurnstileToken("valid-token", "1.2.3.4", {
    secretKey: "secret-key",
    transport: async () => new Response(JSON.stringify({ success: true }), { status: 200 }),
  });
  assert.equal(accepted.ok, true);

  const rejected = await verifyTurnstileToken("bad-token", "1.2.3.4", {
    secretKey: "secret-key",
    transport: async () => new Response(JSON.stringify({ success: false }), { status: 200 }),
  });
  assert.equal(rejected.ok, false);
});
