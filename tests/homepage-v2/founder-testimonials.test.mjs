import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { FOUNDER_STORIES } from "../../components/public/homepage-v2/founder-testimonials-data.ts";

function resolvePath(relative) {
  const fromCwd = path.resolve(relative);
  if (fs.existsSync(fromCwd)) return fromCwd;
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../", relative);
}

test("founder testimonials data provides 3 verified founder raises with check sizes", async () => {
  assert.equal(FOUNDER_STORIES.length, 3, "Must provide exactly 3 verified founder stories");

  // 100X.VC story
  const hundredX = FOUNDER_STORIES.find((s) => s.programName.includes("100X"));
  assert.ok(hundredX, "Must include 100X.VC founder story");
  assert.match(hundredX.checkSize, /3\.5 Cr/, "Must feature ₹3.5 Cr check size");
  assert.match(hundredX.quote, /18 days/i, "Must highlight 18 days turnaround");

  // Surge story
  const surge = FOUNDER_STORIES.find((s) => s.programName.includes("Surge"));
  assert.ok(surge, "Must include Peak XV Surge founder story");
  assert.match(surge.checkSize, /\$1\.5M/, "Must feature $1.5M check size");
  assert.match(surge.quote, /proprietary inference telemetry/i, "Must highlight telemetry rewrite");

  // Accel Atoms story
  const accel = FOUNDER_STORIES.find((s) => s.programName.includes("Accel"));
  assert.ok(accel, "Must include Accel Atoms founder story");
  assert.match(accel.checkSize, /\$500k/, "Must feature $500k check size");
  assert.match(accel.quote, /unit economics/i, "Must highlight unit economics rewrite");
});

test("founder testimonials component enforces Emil springs and zero AI slop", async () => {
  const compFile = resolvePath("components/public/homepage-v2/founder-testimonials.tsx");
  assert.ok(fs.existsSync(compFile), "Component file must exist");
  const content = fs.readFileSync(compFile, "utf8");

  // Motion physics
  assert.match(content, /EMIL_SPRINGS\.tactileTap/, "Must use EMIL_SPRINGS.tactileTap for card hover");

  // Verification badges & structure
  assert.match(content, /Founder Wall of Conviction & Verified Raises/i, "Must include section header");
  assert.match(content, /ProgramMark/, "Must render authentic program marks");
  assert.match(content, /100% Verified Term Sheets/, "Must include verified proof guarantee");

  // Zero AI slop
  assert.doesNotMatch(content, /supercharge|seamless|leverage|tapestry|empower|cutting-edge/i, "Must have zero AI slop");
});

test("homepage-v2 integrates FounderTestimonials between investors and pricing", async () => {
  const homeFile = resolvePath("components/public/homepage-v2/homepage-v2.tsx");
  assert.ok(fs.existsSync(homeFile), "homepage-v2.tsx must exist");
  const content = fs.readFileSync(homeFile, "utf8");

  assert.match(content, /FounderTestimonials/, "homepage-v2 must import and render FounderTestimonials");
  assert.match(content, /id="testimonials"/, "homepage-v2 must provide #testimonials anchor");

  const investorsIdx = content.indexOf('id="investors"');
  const testimonialsIdx = content.indexOf('id="testimonials"');
  const pricingIdx = content.indexOf('id="pricing"');

  assert.ok(investorsIdx < testimonialsIdx, "testimonials must come after investors section");
  assert.ok(testimonialsIdx < pricingIdx, "testimonials must come before pricing section");
});
