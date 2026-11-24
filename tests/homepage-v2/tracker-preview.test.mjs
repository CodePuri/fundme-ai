import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Application tracker preview shows multi-state submission lifecycle and replies", () => {
  const compPath = path.resolve("components/public/homepage-v2/application-tracker-preview.tsx");
  assert.ok(fs.existsSync(compPath), "Tracker preview component must exist");
  const content = fs.readFileSync(compPath, "utf-8");
  assert.ok(content.includes("Pre-Flight Audit Passed"), "Must show pre-flight state");
  assert.ok(content.includes("Docket Generated"), "Must show docket proof state");
  assert.ok(content.includes("Partner Awaiting Review"), "Must show review state");
  assert.ok(content.includes("Partner Reply Received"), "Must show reply state");
  assert.ok(content.includes("Unified Application Tracker"), "Must label section clearly");
});
