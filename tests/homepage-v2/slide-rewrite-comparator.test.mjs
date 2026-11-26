import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { SLIDE_REWRITE_DATA } from "../../components/public/homepage-v2/slide-rewrite-data.ts";

function resolvePath(relative) {
  const fromCwd = path.resolve(relative);
  if (fs.existsSync(fromCwd)) return fromCwd;
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../", relative);
}

test("slide rewrite data defines 3 critical slides with high-contrast before/after content", async () => {
  assert.ok(SLIDE_REWRITE_DATA.length >= 3, "Must define at least 3 slide rewrites");

  const tamSlide = SLIDE_REWRITE_DATA.find((s) => s.id === "tam");
  assert.ok(tamSlide, "Must define TAM slide");
  assert.match(tamSlide.before.headline, /1% of the \$85B/i, "Before draft must feature 1% of $85B TAM red flag");
  assert.match(tamSlide.after.headline, /bottom-up beachhead/i, "After draft must feature bottom-up beachhead");

  const tractionSlide = SLIDE_REWRITE_DATA.find((s) => s.id === "traction");
  assert.ok(tractionSlide, "Must define traction slide");
  assert.match(tractionSlide.before.headline, /waitlist/i, "Before draft must feature vanity waitlist red flag");
  assert.match(tractionSlide.after.headline, /42% weekly recurring usage/i, "After draft must feature 42% recurring usage");

  // Callout verification
  const tamBeforeCallouts = tamSlide.before.callouts.map((c) => c.text);
  assert.ok(tamBeforeCallouts.some((t) => t.includes("1% of $85B")), "Must have 1% of $85B callout");

  const tractionAfterCallouts = tractionSlide.after.callouts.map((c) => c.text);
  assert.ok(tractionAfterCallouts.some((t) => t.includes("42% Weekly Recurring Usage")), "Must have 42% usage callout");
});

test("slide rewrite comparator component enforces Emil springs and zero AI slop", async () => {
  const compFile = resolvePath("components/public/homepage-v2/slide-rewrite-comparator.tsx");
  assert.ok(fs.existsSync(compFile), "Component file must exist");
  const content = fs.readFileSync(compFile, "utf8");

  // Motion physics
  assert.match(content, /EMIL_SPRINGS\.pillSnap/, "Must use EMIL_SPRINGS.pillSnap for pill tabs");
  assert.match(content, /EMIL_SPRINGS\.tactileTap/, "Must use EMIL_SPRINGS.tactileTap for micro-interactions");

  // View modes & accessible pill indicator
  assert.match(content, /side-by-side/, "Must support side-by-side view mode");
  assert.match(content, /Ghosted/, "Must support Ghosted view mode");
  assert.match(content, /Partner-Ready/, "Must support Partner-Ready view mode");
  assert.match(content, /<motion\.span[\s\S]*layoutId="comparatorViewModeIndicator"/, "Must render pill indicator inside active button via motion.span");
  assert.doesNotMatch(content, /33\.33%|66\.66%/, "Must not use hardcoded 33.33%/66.66% pill offsets that break on mobile");
  assert.match(content, /min-h-11/, "Buttons must preserve >=44px touch targets");

  // Zero AI slop
  assert.doesNotMatch(content, /supercharge|seamless|leverage|tapestry|empower|cutting-edge/i, "Must have zero AI slop");
});

test("roast solution steps embeds SlideRewriteComparator in Step 2", async () => {
  const stepsFile = resolvePath("components/public/homepage-v2/roast-solution-steps.tsx");
  assert.ok(fs.existsSync(stepsFile), "roast-solution-steps.tsx must exist");
  const content = fs.readFileSync(stepsFile, "utf8");

  assert.match(content, /SlideRewriteComparator/, "Must import and render SlideRewriteComparator");
  assert.match(content, /slide-rewrite/, "Must link to slide-rewrite anchor");
});
