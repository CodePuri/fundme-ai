import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../../", import.meta.url);

test("homepage-v2 contains all required motion sections and legal links", async () => {
  const [content, pageContent] = await Promise.all([
    readFile(new URL("components/public/homepage-v2/homepage-v2.tsx", root), "utf8"),
    readFile(new URL("app/v2/page.tsx", root), "utf8"),
  ]);

  assert.ok(content.includes("InteractiveHeroSimulator"));
  assert.ok(content.includes("DirectoryMatrixPicker"));
  assert.ok(content.includes("VerifiedProofShowcase"));
  assert.ok(content.includes("ValueComparisonScoreboard"));
  assert.ok(content.includes("PricingPackCard"));
  assert.ok(content.includes('href="/terms"'));
  assert.ok(content.includes('href="/privacy"'));
  assert.ok(content.includes('href="/refunds"'));
  assert.ok(content.includes('href="/contact"'));

  assert.ok(pageContent.includes("HomepageV2"));
});
