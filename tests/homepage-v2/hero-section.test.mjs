import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("hero section renders floating accelerator cards and clean human copywriting", async () => {
  const cardsFile = path.resolve("components/public/homepage-v2/hero-floating-cards.tsx");
  assert.ok(fs.existsSync(cardsFile), "hero-floating-cards.tsx must exist");
  const cardsContent = fs.readFileSync(cardsFile, "utf8");
  assert.match(cardsContent, /Y Combinator/, "Must include Y Combinator card");
  assert.match(cardsContent, /Techstars/, "Must include Techstars card");
  assert.match(cardsContent, /ProgramMark/, "Must render ProgramMark component");

  const heroFile = path.resolve("components/public/homepage-v2/hero-section.tsx");
  assert.ok(fs.existsSync(heroFile), "hero-section.tsx must exist");
  const heroContent = fs.readFileSync(heroFile, "utf8");
  assert.match(heroContent, /Stop pitching blind/, "Must feature primary headline");
  assert.match(heroContent, /HeroFloatingCards/, "Must include HeroFloatingCards");
  assert.match(heroContent, /Claim 1st Complete Filing Free|Claim Free Filing/, "Must include Free Filing CTA");
  assert.doesNotMatch(heroContent, /supercharge|delve|transformative/, "Must not contain AI slop keywords");
});
