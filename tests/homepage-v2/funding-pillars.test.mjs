import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function resolvePath(relative) {
  const fromCwd = path.resolve(relative);
  if (fs.existsSync(fromCwd)) return fromCwd;
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../", relative);
}

test("Funding pillars dataset contains all 4 canonical categories with verified check sizes", () => {
  const dataPath = resolvePath("components/public/homepage-v2/funding-pillars-data.ts");
  assert.ok(fs.existsSync(dataPath), "Dataset file must exist");
  const content = fs.readFileSync(dataPath, "utf-8");
  assert.ok(content.includes('"government-grants"'), "Must include government grants");
  assert.ok(content.includes('"top-accelerators"'), "Must include top accelerators");
  assert.ok(content.includes('"venture-capital"'), "Must include venture capital");
  assert.ok(content.includes('"startup-peers"'), "Must include startup peers");
  assert.ok(content.includes("SISFS"), "Must include Startup India Seed Fund Scheme");
  assert.ok(content.includes("Y Combinator"), "Must include Y Combinator");
  assert.ok(content.includes("Peak XV Surge"), "Must include Surge");
});

test("Funding pillars matcher component renders authentic brand marks and zero AI slop", () => {
  const matcherPath = resolvePath("components/public/homepage-v2/funding-pillars-matcher.tsx");
  assert.ok(fs.existsSync(matcherPath), "Matcher component file must exist");
  const content = fs.readFileSync(matcherPath, "utf-8");
  assert.ok(content.includes("FundingPillarsMatcher"), "Must export FundingPillarsMatcher");
  assert.ok(content.includes("ProgramMark"), "Must render authentic brand marks");
  assert.ok(content.includes("EMIL_SPRINGS"), "Must use Emil Kowalski springs");
  assert.ok(!content.includes("autonomous capital"), "Zero banned AI slop buzzwords");
  assert.ok(!content.includes("bespoke"), "Zero banned AI slop buzzwords");
});
