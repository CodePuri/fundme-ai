import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("hero section renders floating accelerator cards with real program marks", async () => {
  const cardsFile = path.resolve("components/public/homepage-v2/hero-floating-cards.tsx");
  assert.ok(fs.existsSync(cardsFile), "hero-floating-cards.tsx must exist");
  const cardsContent = fs.readFileSync(cardsFile, "utf8");
  assert.match(cardsContent, /Y Combinator/, "Must include Y Combinator card");
  assert.match(cardsContent, /Techstars/, "Must include Techstars card");
  assert.match(cardsContent, /ProgramMark/, "Must render ProgramMark component");
});

test("hero section attacks pitch deck ghosting pain point and offers deck roast", async () => {
  const heroFile = path.resolve("components/public/homepage-v2/hero-section.tsx");
  assert.ok(fs.existsSync(heroFile), "hero-section.tsx must exist");
  const heroContent = fs.readFileSync(heroFile, "utf8");
  assert.match(heroContent, /stop pitching blind/i, "Must open with crisp immediate positioning headline");
  assert.match(heroContent, /grilled before/i, "Must highlight get grilled before VCs value proposition");
  assert.match(heroContent, /HeroFloatingCards/, "Must include HeroFloatingCards");
  assert.doesNotMatch(heroContent, /15 guaranteed investor filings/i, "Must remove 15 guaranteed filings claim");
  assert.doesNotMatch(heroContent, /supercharge|delve|transformative|autonomous capital OS/i, "Must not contain AI slop keywords");
});

test("header navigation is clean, focused, and uncrowded", async () => {
  const pageFile = path.resolve("components/public/homepage-v2/homepage-v2.tsx");
  assert.ok(fs.existsSync(pageFile), "homepage-v2.tsx must exist");
  const content = fs.readFileSync(pageFile, "utf8");
  assert.doesNotMatch(content, /Verified Concierge Submissions/i, "Must remove bloated header badge");
  assert.doesNotMatch(content, /href="#security"/i, "Must remove IP security link from navbar");
  assert.doesNotMatch(content, /href="#scoreboard"/i, "Must remove scoreboard link from navbar");
  assert.match(content, /The Roast/i, "Must include The Roast nav link");
  assert.match(content, /Grants & Funds/i, "Must include Grants & Funds nav link");
  assert.match(content, /Winning Vault/i, "Must include Winning Vault nav link");
  assert.match(content, /Pricing/i, "Must include Pricing nav link");
});
