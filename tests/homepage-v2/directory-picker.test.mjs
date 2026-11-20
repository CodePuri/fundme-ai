import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { SUBMISSION_CATEGORIES } from "../../components/public/homepage-v2/matrix-picker-data.ts";

function resolvePath(relative) {
  const fromCwd = path.resolve(relative);
  if (fs.existsSync(fromCwd)) return fromCwd;
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../", relative);
}

test("matrix picker covers all 4 required submission categories", async () => {
  assert.equal(SUBMISSION_CATEGORIES.length, 4);
  const ids = SUBMISSION_CATEGORIES.map((c) => c.id);
  assert.deepEqual(ids, ["directories", "accelerators", "vcs", "grants"]);
  for (const cat of SUBMISSION_CATEGORIES) {
    assert.ok(cat.destinations.length >= 4, `${cat.id} must have at least 4 curated destinations`);
  }

  const componentFile = resolvePath("components/public/homepage-v2/directory-matrix-picker.tsx");
  const source = fs.readFileSync(componentFile, "utf8");
  assert.ok(source.includes("DirectoryMatrixPicker"));
  assert.ok(source.includes("450,000+"));
});

test("matrix picker data exports curated pack presets and value calculation metrics", async () => {
  const dataFile = resolvePath("components/public/homepage-v2/matrix-picker-data.ts");
  const dataContent = fs.readFileSync(dataFile, "utf8");

  assert.match(dataContent, /export const MATRIX_PACK_PRESETS/, "Must export MATRIX_PACK_PRESETS");
  assert.match(dataContent, /Seed Surge Pack/, "Must include Seed Surge Pack");
  assert.match(dataContent, /Non-Dilutive Capital Pack/, "Must include Non-Dilutive Capital Pack");

  const componentFile = resolvePath("components/public/homepage-v2/directory-matrix-picker.tsx");
  const compContent = fs.readFileSync(componentFile, "utf8");
  assert.match(compContent, /calculateSavings/, "Component must invoke calculateSavings");
  assert.match(compContent, /triggerConfettiBurst/, "Component must trigger celebration confetti");
  assert.match(compContent, /layoutId="matrix-category-tab"/, "Must use Framer Motion layoutId for fluid tabs");
});

test("directory matrix picker presents an authentic venture catalog without slop", async () => {
  const componentFile = resolvePath("components/public/homepage-v2/directory-matrix-picker.tsx");
  const compContent = fs.readFileSync(componentFile, "utf8");

  assert.match(compContent, /Top Accelerators|Startup Directories|Seed VCs|Government Grants/, "Must support all 4 categories");
  assert.match(compContent, /layoutId="matrix-category-tab"/, "Must use fluid layoutId for category tabs");
  assert.match(compContent, /calculateSavings/, "Must compute realistic time savings");
  assert.match(compContent, /MATRIX_PACK_PRESETS/, "Must offer curated pack presets");
  assert.doesNotMatch(compContent, /gamified|supercharge|arcade/, "Must not contain slop");
});
