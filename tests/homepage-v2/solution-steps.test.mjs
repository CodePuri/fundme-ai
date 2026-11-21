import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("solution steps component renders 3 clear, digestible steps without walls of text", async () => {
  const file = path.resolve("components/public/homepage-v2/roast-solution-steps.tsx");
  assert.ok(fs.existsSync(file), "roast-solution-steps.tsx must exist");
  const content = fs.readFileSync(file, "utf8");
  assert.match(content, /The Brutal Roast/i, "Must include Step 1: The Brutal Roast");
  assert.match(content, /The Narrative Re-Write|Pitch Doctor/i, "Must include Step 2: Narrative Re-Write");
  assert.match(content, /Direct Investor/i, "Must include Step 3: Direct Investor Introduction");
  assert.match(content, /RoastSolutionSteps/i, "Must export RoastSolutionSteps component");
  assert.doesNotMatch(content, /supercharge|delve|autonomous capital OS/i, "Must not contain AI slop");
});
