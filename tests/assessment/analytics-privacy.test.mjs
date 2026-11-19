import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("product analytics retains only approved conversion breakdowns", async () => {
  const analytics = await import("../../lib/analytics/contracts.ts");
  const clean = analytics.sanitizeAnalyticsProperties({
    source: "hero",
    hasReferral: true,
    scoreBucket: "medium",
    utm_source: "founder-community",
    readinessScore: 72,
    referralCode: "referral-private-token",
    shareToken: "share-private-token",
    founderName: "Private Founder",
    workspaceUrl: "https://tryfundme.in/app/preview?claim_token=private",
  });

  assert.deepEqual(clean, {
    source: "hero",
    hasReferral: true,
    scoreBucket: "medium",
    utm_source: "founder-community",
  });
});

test("PostHog disables automatic collection surfaces", async () => {
  const source = await readFile(new URL("../../lib/analytics/posthog.ts", import.meta.url), "utf8");
  assert.match(source, /capture_pageview:\s*false/);
  assert.match(source, /capture_pageleave:\s*false/);
  assert.match(source, /autocapture:\s*false/);
  assert.match(source, /disable_session_recording:\s*true/);
});

test("Next configuration does not define a build-time env map", async () => {
  const source = await readFile(new URL("../../next.config.ts", import.meta.url), "utf8");

  assert.doesNotMatch(source, /\benv\s*:/);
});
test("native runtime requires its own pooled Neon login and preserves certificate verification", async (t) => {
  const { runtimeDatabaseConfig } = await import("../../lib/db/server.ts");
  const original = {
    DATABASE_URL: process.env.DATABASE_URL,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
  t.after(() => {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  delete process.env.DATABASE_URL;
  process.env.SUPABASE_URL = "https://synthetic-legacy-provider.example";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "synthetic-legacy-server-key";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "synthetic-legacy-public-key";
  assert.throws(runtimeDatabaseConfig, /DATABASE_URL is required/);

  process.env.DATABASE_URL = "postgresql://fundme_runtime:synthetic@ep-test.ap-south-1.aws.neon.tech/fundme";
  assert.throws(runtimeDatabaseConfig, /pooled Neon runtime login/);
  process.env.DATABASE_URL = "postgresql://fundme_owner:synthetic@ep-test-pooler.ap-south-1.aws.neon.tech/fundme";
  assert.throws(runtimeDatabaseConfig, /pooled Neon runtime login/);
  process.env.DATABASE_URL = "postgresql://fundme_runtime:synthetic@ep-test-pooler.ap-south-1.aws.neon.tech/fundme?sslmode=no-verify";
  assert.deepEqual(runtimeDatabaseConfig().ssl, { rejectUnauthorized: true });
});

test("allowlisted analytics fields cannot carry identifiers or fixture claims", async () => {
  const { sanitizeAnalyticsProperties } = await import("../../lib/analytics/contracts.ts");
  assert.deepEqual(sanitizeAnalyticsProperties({
    source: "founder@example.invalid",
    utm_source: "user_private_clerk_identifier",
    utm_medium: "https://example.invalid/?token=private",
    scoreBucket: "medium",
    hasReferral: "opaque-private-referral",
    fixture: true,
  }), { scoreBucket: "medium" });
});

test("PostHog capture strips automatic URLs, identifiers and person properties", async () => {
  const { scrubPostHogCapture } = await import("../../lib/analytics/contracts.ts");
  const anonymous = "d922ed18-e7c8-44e9-ab99-ce69e5fe67b3";
  const uuid = "fd459cee-45aa-41f8-9bfa-e1c094a6c2d0";
  assert.equal(typeof scrubPostHogCapture, "function");
  assert.deepEqual(scrubPostHogCapture({
    uuid,
    event: "result_viewed",
    properties: {
      $current_url: "https://tryfundme.in/app/preview?claim_token=private",
      $pathname: "/share/private",
      $referrer: "https://example.invalid/?email=founder@example.invalid",
      distinct_id: "user_private_clerk_identifier",
      scoreBucket: "medium",
    },
    $set: { email: "founder@example.invalid" },
    $set_once: { referral: "private-opaque-link" },
  }, anonymous), {
    uuid, event: "result_viewed",
    properties: { scoreBucket: "medium", distinct_id: anonymous, $process_person_profile: false, $geoip_disable: true },
  });
  assert.equal(scrubPostHogCapture({ uuid, event: "$pageview", properties: {} }, anonymous), null);
  assert.equal(scrubPostHogCapture({ uuid, event: "delivery_verified", properties: {} }, anonymous), null);
});
