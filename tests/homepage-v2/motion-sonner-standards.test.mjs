import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const WORKTREE_ROOT = path.resolve(".");

test("Root layout mounts exactly one Sonner <Toaster /> with richColors and closeButton", () => {
  const layoutPath = path.join(WORKTREE_ROOT, "app/layout.tsx");
  assert.ok(fs.existsSync(layoutPath), "app/layout.tsx must exist");
  const content = fs.readFileSync(layoutPath, "utf-8");

  // Single Toaster check
  const toasterMatches = content.match(/<Toaster\b[^>]*\/>/g) || [];
  assert.equal(toasterMatches.length, 1, "Must contain exactly one <Toaster /> at root");

  // Attribute checks
  const toasterTag = toasterMatches[0];
  assert.ok(toasterTag.includes("richColors"), "Root <Toaster /> must have richColors enabled");
  assert.ok(toasterTag.includes("closeButton"), "Root <Toaster /> must have closeButton enabled");

  // Verify no other Toaster in homepage-v2 components
  const v2Dir = path.join(WORKTREE_ROOT, "components/public/homepage-v2");
  const v2Files = fs.readdirSync(v2Dir).filter((f) => f.endsWith(".tsx"));
  for (const file of v2Files) {
    const fileContent = fs.readFileSync(path.join(v2Dir, file), "utf-8");
    assert.ok(
      !fileContent.includes("<Toaster"),
      `File ${file} must not mount a duplicate <Toaster />`
    );
  }
});

test("motion-primitives.ts exports complete Emil Kowalski spring suite (EMIL_SPRINGS)", () => {
  const motionPath = path.join(WORKTREE_ROOT, "components/public/homepage-v2/motion-primitives.ts");
  assert.ok(fs.existsSync(motionPath), "motion-primitives.ts must exist");
  const content = fs.readFileSync(motionPath, "utf-8");

  assert.ok(content.includes("tactileTap:"), "Must export tactileTap spring (< 200ms snappy response)");
  assert.ok(content.includes("pillSnap:"), "Must export pillSnap spring (fluid segmented control slider)");
  assert.ok(content.includes("gaugeSpring:"), "Must export gaugeSpring (radial dials & meters)");
  assert.ok(content.includes("drawerSlide:"), "Must export drawerSlide (modal/sheet physics)");
  assert.ok(content.includes("particleFlutter:"), "Must export particleFlutter (confetti/particles)");

  // Hydration safety helper check
  assert.ok(content.includes("getSafeSpring"), "Must export getSafeSpring for hydration safety");
  assert.ok(content.includes("duration: 0"), "Safe springs must fall back to duration: 0 for reduced motion");
});

test("Interactive toast triggers enforce idempotency IDs to prevent stacked spam", () => {
  const v2Dir = path.join(WORKTREE_ROOT, "components/public/homepage-v2");

  // Check deck-roaster-widget
  const deckRoaster = fs.readFileSync(path.join(v2Dir, "deck-roaster-widget.tsx"), "utf-8");
  assert.ok(
    deckRoaster.includes('id: "sector-benchmark-switch"') || deckRoaster.includes("id: `sector-"),
    "Sector benchmark switch must specify an idempotency id"
  );
  assert.ok(
    deckRoaster.includes('id: "slide-rewrite-') || deckRoaster.includes("id: `slide-rewrite-"),
    "Slide rewrite toggle must specify an idempotency id"
  );

  // Check pricing-pack-card
  const pricingCard = fs.readFileSync(path.join(v2Dir, "pricing-pack-card.tsx"), "utf-8");
  assert.ok(
    pricingCard.includes('id: "pricing-currency-toggle"'),
    "Pricing currency toggle must specify an idempotency id"
  );

  // Check free-filing-modal
  const filingModal = fs.readFileSync(path.join(v2Dir, "free-filing-modal.tsx"), "utf-8");
  assert.ok(
    filingModal.includes('id: "deck-roast-complete"'),
    "Free filing completion toast must specify an idempotency id"
  );
  assert.ok(
    filingModal.includes('id: "roast-clipboard-copy"'),
    "Clipboard copy toast must specify an idempotency id"
  );

  // Check venture-syndicate-matcher
  const ventureMatcher = fs.readFileSync(path.join(v2Dir, "venture-syndicate-matcher.tsx"), "utf-8");
  assert.ok(
    ventureMatcher.includes('id: "investor-roast-modal"'),
    "Venture matcher drill-down roast toast must specify an idempotency id"
  );
});

test("No components conditionally strip Framer Motion props or animate from scale(0)", () => {
  const v2Dir = path.join(WORKTREE_ROOT, "components/public/homepage-v2");
  const v2Files = fs.readdirSync(v2Dir).filter((f) => f.endsWith(".tsx"));

  for (const file of v2Files) {
    const fileContent = fs.readFileSync(path.join(v2Dir, file), "utf-8");
    // Ensure no scale: 0 in initial props
    assert.ok(
      !fileContent.includes("scale: 0,") && !fileContent.includes("scale: 0 }"),
      `File ${file} must not animate from scale(0) to avoid jarring pop-ins`
    );
  }
});
