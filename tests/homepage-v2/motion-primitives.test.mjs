import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  EMIL_SPRINGS,
  springPresets,
  calculateSavings,
  triggerConfettiBurst,
  SPRINGS,
  EASINGS,
} from "../../components/public/homepage-v2/motion-primitives.ts";

test("motion-primitives defines Emil Kowalski spring constants and calculation helpers", async () => {
  const file = path.resolve("components/public/homepage-v2/motion-primitives.ts");
  const content = fs.readFileSync(file, "utf8");

  assert.match(content, /export const EMIL_SPRINGS/, "Must export EMIL_SPRINGS preset object");
  assert.match(content, /pillSnap/, "Must define pillSnap spring");
  assert.match(content, /gaugeSpring/, "Must define gaugeSpring for investor gauge");
  assert.match(content, /export function calculateSavings/, "Must export calculateSavings helper");
  assert.match(content, /export function triggerConfettiBurst/, "Must export triggerConfettiBurst helper");
});

test("EMIL_SPRINGS presets match Emil Kowalski physical guidelines", () => {
  assert.equal(EMIL_SPRINGS.tactileTap.stiffness, 450);
  assert.equal(EMIL_SPRINGS.tactileTap.damping, 28);
  assert.equal(EMIL_SPRINGS.tactileTap.mass, 0.8);

  assert.equal(EMIL_SPRINGS.pillSnap.stiffness, 380);
  assert.equal(EMIL_SPRINGS.pillSnap.damping, 30);
  assert.equal(EMIL_SPRINGS.pillSnap.mass, 0.9);

  assert.equal(EMIL_SPRINGS.gaugeSpring.stiffness, 140);
  assert.equal(EMIL_SPRINGS.gaugeSpring.damping, 18);
  assert.equal(EMIL_SPRINGS.gaugeSpring.mass, 1.2);

  assert.equal(EMIL_SPRINGS.drawerSlide.stiffness, 260);
  assert.equal(EMIL_SPRINGS.drawerSlide.damping, 26);
  assert.equal(EMIL_SPRINGS.drawerSlide.mass, 1);

  assert.equal(EMIL_SPRINGS.particleFlutter.stiffness, 180);
  assert.equal(EMIL_SPRINGS.particleFlutter.damping, 14);
  assert.equal(EMIL_SPRINGS.particleFlutter.mass, 0.6);
});

test("calculateSavings accurately models founder hours and capital saved", () => {
  // Clamping check: below minimum
  const minResult = calculateSavings(0);
  assert.equal(minResult.submissions, 1);
  assert.equal(minResult.hoursSaved, 5);

  // Clamping check: above maximum
  const maxResult = calculateSavings(100);
  assert.equal(maxResult.submissions, 30);
  assert.equal(maxResult.hoursSaved, 156);

  // Normal range: 10 submissions
  const res10 = calculateSavings(10);
  assert.equal(res10.submissions, 10);
  assert.equal(res10.hoursSaved, 52); // Math.round(10 * 5.2)
  assert.equal(res10.capitalSavedInr, 127000); // (52 * 2500) - 3000
  assert.equal(res10.capitalSavedUsd, 1477); // Math.round(127000 / 86)
  assert.equal(res10.vcBoomDeltaInr, 22500); // 25500 - 3000
});

test("triggerConfettiBurst safely executes in SSR without window", () => {
  assert.doesNotThrow(() => {
    triggerConfettiBurst(100, 100);
  });
});

test("legacy SPRINGS and EASINGS remain backwards compatible", () => {
  assert.ok(SPRINGS.snappy.type === "spring");
  assert.ok(SPRINGS.gentle.type === "spring");
  assert.equal(EASINGS.briskOut.length, 4);
});
