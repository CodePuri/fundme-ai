import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Submitator data defines directory tiers and verified submission metrics", () => {
  const dataPath = path.resolve("components/public/homepage-v2/submitator-data.ts");
  assert.ok(fs.existsSync(dataPath), "Data file must exist");
  const content = fs.readFileSync(dataPath, "utf-8");
  assert.ok(content.includes("Product Hunt"), "Must include Product Hunt");
  assert.ok(content.includes("BetaList"), "Must include BetaList");
  assert.ok(content.includes("Indie Hackers"), "Must include Indie Hackers");
  assert.ok(content.includes("100+ Startup Directories"), "Must include 100+ directory promise");
});

test("Submitator engine component renders turnkey filing and 100% money-back guarantee", () => {
  const compPath = path.resolve("components/public/homepage-v2/submitator-engine.tsx");
  assert.ok(fs.existsSync(compPath), "Engine component file must exist");
  const content = fs.readFileSync(compPath, "utf-8");
  assert.ok(content.includes("100% Money-Back Guarantee"), "Must feature money-back guarantee");
  assert.match(content, /Turnkey Directory (&amp;|&|\{"&"\}) Accelerator Submissions/, "Must feature turnkey title");
  assert.ok(content.includes("Verified Submission Docket"), "Must feature verified proof docket");
  assert.ok(content.includes("toast"), "Must use Sonner toast feedback");
  assert.ok(!content.includes("autonomous capital"), "Zero AI slop buzzwords");
  assert.ok(!content.includes("bespoke"), "Zero AI slop buzzwords");
});
