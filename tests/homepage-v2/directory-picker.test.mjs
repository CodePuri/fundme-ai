import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { SUBMISSION_CATEGORIES } from "../../components/public/homepage-v2/matrix-picker-data.ts";

test("matrix picker covers all 4 required submission categories", async () => {
  assert.equal(SUBMISSION_CATEGORIES.length, 4);
  const ids = SUBMISSION_CATEGORIES.map((c) => c.id);
  assert.deepEqual(ids, ["directories", "accelerators", "vcs", "grants"]);
  for (const cat of SUBMISSION_CATEGORIES) {
    assert.ok(cat.destinations.length >= 4, `${cat.id} must have at least 4 curated destinations`);
  }

  const source = await readFile(
    new URL("../../components/public/homepage-v2/directory-matrix-picker.tsx", import.meta.url),
    "utf8"
  );
  assert.ok(source.includes("DirectoryMatrixPicker"));
  assert.ok(source.includes("activeCategoryTab"));
  assert.ok(source.includes("450,000+"));
});
