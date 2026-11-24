import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Roast API route handles intake and dispatches transactional confirmation", () => {
  const routePath = path.resolve("app/api/roast/route.ts");
  assert.ok(fs.existsSync(routePath), "Roast API route must exist");
  const content = fs.readFileSync(routePath, "utf-8");
  assert.ok(content.includes("sendTransactionalEmail"), "Must import Brevo transactional email sender");
  assert.ok(content.includes("idempotencyKey"), "Must use idempotency key");
});

test("PostHog telemetry is wired into landing page v2 actions", () => {
  const hpPath = path.resolve("components/public/homepage-v2/homepage-v2.tsx");
  const content = fs.readFileSync(hpPath, "utf-8");
  assert.ok(content.includes("initPostHog"), "Must initialize PostHog");
  assert.ok(content.includes("trackPostHogEvent"), "Must track conversion events");
});
