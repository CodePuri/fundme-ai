import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  COMPARISON_TIERS,
  MANUAL_DIY_BENCHMARK,
  ARBITRAGE_PRESETS,
  getTierPrice,
} from "../../components/public/homepage-v2/comparison-data.ts";

test("comparison matrix accurately states VC Boom benchmark and FundMe price", async () => {
  const vcBoom = COMPARISON_TIERS.find((t) => t.name.toLowerCase().includes("vc boom"));
  const fundme = COMPARISON_TIERS.find((t) => t.name.toLowerCase().includes("fundme"));
  assert.ok(vcBoom && fundme);
  assert.ok(vcBoom.price.includes("$297"));
  assert.ok(fundme.price.includes("₹3,000"));
  assert.equal(fundme.guarantee, "100% Money-Back Guarantee on Unsubmitted Entries");

  // Dual currency helpers
  assert.equal(getTierPrice(fundme, "inr"), "₹3,000 one-time");
  assert.equal(getTierPrice(fundme, "usd"), "$35 one-time");
  assert.ok(getTierPrice(vcBoom, "usd").includes("$297"));
  assert.ok(getTierPrice(vcBoom, "inr").includes("₹25,500"));

  // Manual DIY benchmark
  assert.ok(MANUAL_DIY_BENCHMARK.priceInr.includes("₹2,00,000+"));
  assert.ok(MANUAL_DIY_BENCHMARK.priceUsd.includes("$2,400+"));

  // Presets
  assert.equal(ARBITRAGE_PRESETS.length, 3);
  assert.deepEqual(ARBITRAGE_PRESETS.map((p) => p.count), [5, 15, 30]);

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

test("comparison scoreboard and pricing card support interactive slider and currency toggle", async () => {
  const [scoreboardContent, pricingContent] = await Promise.all([
    readFile(
      new URL("../../components/public/homepage-v2/value-comparison-scoreboard.tsx", import.meta.url),
      "utf8"
    ),
    readFile(
      new URL("../../components/public/homepage-v2/pricing-pack-card.tsx", import.meta.url),
      "utf8"
    ),
  ]);

  assert.match(scoreboardContent, /sliderValue|submissionCount/, "Scoreboard must contain interactive slider state");
  assert.match(scoreboardContent, /currency/, "Scoreboard must accept or manage currency toggle");
  assert.match(scoreboardContent, /calculateSavings/, "Scoreboard must use calculateSavings for live arbitrage calculations");
  assert.match(scoreboardContent, /EMIL_SPRINGS/, "Scoreboard must use EMIL_SPRINGS for fluid animations");
  assert.match(scoreboardContent, /hoursSaved/, "Scoreboard must display hours saved");
  assert.match(scoreboardContent, /capitalSavedInr|capitalSavedUsd/, "Scoreboard must display capital saved");
  assert.match(scoreboardContent, /VC Boom Arbitrage|vcBoomDelta/i, "Scoreboard must display VC Boom arbitrage comparison");

  assert.match(pricingContent, /3,000/, "Pricing card must display ₹3,000");
  assert.match(pricingContent, /\$35|35/, "Pricing card must display $35 in USD mode");
  assert.match(pricingContent, /₹200/, "Pricing card must state ₹200 per filing");
  assert.match(pricingContent, /\$2\.30/, "Pricing card must state $2.30 per filing in USD");
  assert.match(pricingContent, /100% Money-Back/, "Pricing card must emphasize 100% Money-Back guarantee");
  assert.match(pricingContent, /48h Filing SLA|Credits Never Expire/i, "Pricing card must display honest 48h SLA & non-expiring credits");
  assert.match(pricingContent, /Claim 1st Filing Free/, "Pricing card must include Claim 1st Filing Free CTA");
  assert.match(pricingContent, /Get 15 Filings for/, "Pricing card must include Get 15 Filings CTA");
});

test("value comparison scoreboard clearly contrasts FundMe against VC Boom and Manual DIY", async () => {
  const componentFile = path.resolve("components/public/homepage-v2/value-comparison-scoreboard.tsx");
  const compContent = fs.readFileSync(componentFile, "utf8");

  assert.match(compContent, /VC Boom|Submitator/, "Must benchmark against VC Boom and Submitator");
  assert.match(compContent, /calculateSavings/, "Must compute founder hours and capital saved");
  assert.match(compContent, /currency/, "Must support dual-currency toggle");
});
