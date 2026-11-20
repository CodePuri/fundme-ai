import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PROOF_ITEMS } from "../../components/public/homepage-v2/proof-showcase-data.ts";

test("proof showcase provides concrete evidence artifacts across categories", async () => {
  assert.ok(PROOF_ITEMS.length >= 3);
  assert.ok(PROOF_ITEMS.some((p) => p.type === "directory"));
  assert.ok(PROOF_ITEMS.some((p) => p.type === "accelerator"));
  assert.ok(PROOF_ITEMS.some((p) => p.type === "grant"));

  const source = await readFile(
    new URL("../../components/public/homepage-v2/verified-proof-showcase.tsx", import.meta.url),
    "utf8"
  );
  assert.ok(source.includes("VerifiedProofShowcase"));
  assert.ok(source.includes("Money-Back Guarantee"));
  assert.ok(source.includes("₹200"));
});
