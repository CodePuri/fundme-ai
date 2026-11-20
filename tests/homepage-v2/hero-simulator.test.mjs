import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DIMENSIONS } from "../../components/public/homepage-v2/simulator-data.ts";

test("simulator provides exactly 7 VC evaluation dimensions matching VC Boom standard", async () => {
  assert.equal(DIMENSIONS.length, 7);
  const names = DIMENSIONS.map((d) => d.name);
  assert.ok(names.includes("Team Credibility"));
  assert.ok(names.includes("Market Size"));
  assert.ok(names.includes("Wedge & Velocity"));
  assert.ok(names.includes("Narrative Clarity"));
  assert.ok(names.includes("Unit Economics"));
  assert.ok(names.includes("Timing & Why Now"));
  assert.ok(names.includes("Defensibility"));

  const source = await readFile(
    new URL("../../components/public/homepage-v2/interactive-hero-simulator.tsx", import.meta.url),
    "utf8"
  );
  assert.ok(source.includes("InteractiveHeroSimulator"));
  assert.ok(source.includes("DIMENSIONS"));
  assert.ok(source.includes("displayScore"));
});
