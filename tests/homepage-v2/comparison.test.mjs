import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { COMPARISON_TIERS } from "../../components/public/homepage-v2/comparison-data.ts";

test("comparison matrix accurately states VC Boom benchmark and FundMe price", async () => {
  const vcBoom = COMPARISON_TIERS.find((t) => t.name.toLowerCase().includes("vc boom"));
  const fundme = COMPARISON_TIERS.find((t) => t.name.toLowerCase().includes("fundme"));
  assert.ok(vcBoom && fundme);
  assert.ok(vcBoom.price.includes("$297"));
  assert.ok(fundme.price.includes("₹3,000"));
  assert.equal(fundme.guarantee, "100% Money-Back Guarantee on Unsubmitted Entries");

  const [compSource, pricingSource] = await Promise.all([
    readFile(
      new URL("../../components/public/homepage-v2/value-comparison-scoreboard.tsx", import.meta.url),
      "utf8"
    ),
    readFile(
      new URL("../../components/public/homepage-v2/pricing-pack-card.tsx", import.meta.url),
      "utf8"
    ),
  ]);

  assert.ok(compSource.includes("ValueComparisonScoreboard"));
  assert.ok(pricingSource.includes("PricingPackCard"));
  assert.ok(pricingSource.includes("3,000"));
  assert.ok(pricingSource.includes("15 Submissions"));
});
