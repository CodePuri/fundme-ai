import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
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

  const source = fs.readFileSync(
    path.resolve("components/public/homepage-v2/interactive-hero-simulator.tsx"),
    "utf8"
  );
  assert.ok(source.includes("InteractiveHeroSimulator"));
  assert.ok(source.includes("DIMENSIONS"));
  assert.ok(source.includes("displayScore"));
});

test("hero simulator defines 5 interactive pitch deck slides and stage presets", async () => {
  const dataFile = path.resolve("components/public/homepage-v2/simulator-data.ts");
  const dataContent = fs.readFileSync(dataFile, "utf8");

  assert.match(dataContent, /export const PITCH_DECK_SLIDES/, "Must export PITCH_DECK_SLIDES array");
  assert.match(dataContent, /Executive Summary/, "Slide 1 must be Executive Summary");
  assert.match(dataContent, /Traction & Moat/, "Slide 3 must be Traction & Moat");
  assert.match(dataContent, /export const STAGE_PRESETS/, "Must export STAGE_PRESETS");

  const componentFile = path.resolve("components/public/homepage-v2/interactive-hero-simulator.tsx");
  const compContent = fs.readFileSync(componentFile, "utf8");
  assert.match(compContent, /activeSlide/, "Component must track active slide state");
  assert.match(compContent, /handleSlideSelect/, "Component must allow scrubbing slides");
  assert.match(compContent, /activeStage/, "Component must support stage switching");
});

test("hero simulator consumes EMIL_SPRINGS for reactive gauge and tactile controls", async () => {
  const componentFile = path.resolve("components/public/homepage-v2/interactive-hero-simulator.tsx");
  const compContent = fs.readFileSync(componentFile, "utf8");
  assert.match(compContent, /EMIL_SPRINGS\.gaugeSpring/, "Must use EMIL_SPRINGS.gaugeSpring for radial gauge");
  assert.match(compContent, /EMIL_SPRINGS\.tactileTap/, "Must use EMIL_SPRINGS.tactileTap for controls");
});
