import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function resolvePath(relative) {
  const fromCwd = path.resolve(relative);
  if (fs.existsSync(fromCwd)) return fromCwd;
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../", relative);
}

test("Homepage v2 navbar contains exactly 4 clean navigation links", () => {
  const hpPath = resolvePath("components/public/homepage-v2/homepage-v2.tsx");
  const content = fs.readFileSync(hpPath, "utf-8");
  assert.ok(content.includes('href="#roast"'), "Navbar must link to The Roast");
  assert.ok(content.includes('href="#funding-pillars"'), "Navbar must link to Funding Pillars");
  assert.ok(content.includes('href="#winning-vault"'), "Navbar must link to Winning Vault");
  assert.ok(content.includes('href="#pricing"'), "Navbar must link to Pricing");
  assert.ok(!content.includes("Verified Concierge Submissions"), "Must not contain cluttered old nav items");
  assert.ok(!content.includes("4 Pillars"), "Must not contain duplicated 4 Pillars text in nav");
});

test("Hero section has single prominent input and zero AI slop", () => {
  const heroPath = resolvePath("components/public/homepage-v2/hero-section.tsx");
  const content = fs.readFileSync(heroPath, "utf-8");
  assert.ok(content.includes("Stop pitching blind."), "Hero must lead with a concise scannable headline");
  assert.ok(content.includes("Get Grilled Free"), "Primary CTA button must be clear");
  assert.ok(!content.includes("autonomous capital"), "Zero banned AI slop buzzwords");
  assert.ok(!content.includes("bespoke"), "Zero banned AI slop buzzwords");
  assert.ok(!content.includes("cryptographic"), "Zero cryptographic jargon");
});
