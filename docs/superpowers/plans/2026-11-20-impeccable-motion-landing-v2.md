# Impeccable Motion Landing Page (v2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a motion-rich, high-converting alternative landing page (`/v2`) for FundMe inspired by the design excellence of Paul Bakaus's **Impeccable** design framework, Emil Kowalski's **Animation on the Web** physics standards, **VC Boom**'s interactive scoring & deck preview mechanics, and **Submitator**'s directory control and verified proof patterns.

**Architecture:** Isolate the entire v2 experience under `components/public/homepage-v2/` and expose it via a dedicated preview route `app/v2/page.tsx`. Use Framer Motion 12 with physics-based springs and composite-only transformations (`transform`, `opacity`), strictly respecting hydration safeguards and `prefers-reduced-motion`. The existing validated production homepage (`components/public/homepage/public-homepage.tsx`) and all 87 existing assessment tests remain completely undisturbed.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5.9, Tailwind CSS 4, Framer Motion 12.10, Lucide React, Sonner.

---

## Global Constraints

- **Design Standard (`pbakaus/impeccable`):** Anti-AI-slop design vocabulary. Concrete tactile UI over abstract shapes; high-contrast type hierarchy; intentional whitespace; documented design tokens in `DESIGN.md`.
- **Motion Standard (`emilkowalski/skills`):** Springs over linear easings; micro-interactions under 250ms; composite-only properties (`transform`, `opacity`) to maintain 60/120fps; layout animations via `layoutId`.
- **Framer Motion Hydration Safeguard:** Never conditionally toggle or omit structural Framer Motion props (`initial`, `animate`, `whileInView`) based on SSR-differing client state; conditionally set `transition: { duration: 0 }` instead.
- **Commercial Offer Truth:** ₹3,000 one-time for 15 submissions across 4 categories (Directories, Accelerators, VCs, Grants) with verified delivery proof and 100% money-back guarantee. Benchmark against VC Boom ($297–$697 / ~₹25k–₹58k) at less than 15% price. 1st filing free.
- **Build Configuration Protection:** Never modify `postcss.config.mjs`, `next.config.ts`, `tsconfig.json`, or `package.json`. Clean build (`pnpm run build`) must exit 0.

---

## File Structure

```
DESIGN.md                                             # Impeccable design system tokens & motion guidelines
app/v2/
└── page.tsx                                          # Public preview route (/v2)
components/public/homepage-v2/
├── motion-primitives.ts                              # Emil Kowalski spring configs & composite animation helpers
├── interactive-hero-simulator.tsx                    # VC Boom-style interactive deck & URL readiness scoring widget
├── directory-matrix-picker.tsx                       # Submitator-style 4-category live submission selector
├── verified-proof-showcase.tsx                       # Realistic submission receipts, portal screenshots & money-back badge
├── value-comparison-scoreboard.tsx                   # VC Boom vs Submitator vs FundMe animated comparison matrix
├── pricing-pack-card.tsx                             # ₹3,000 15-pack checkout & guarantee presentation
└── homepage-v2.tsx                                   # Master assembled v2 landing page
tests/homepage-v2/
├── motion-primitives.test.mjs                        # Verification for spring dynamics, reduced-motion & tokens
└── v2-routes.test.mjs                                # Verification for /v2 route access & public Clerk matcher
```

---

## Tasks

### Task 1: Impeccable Design System Documentation & Motion Primitives

**Files:**
- Create: `DESIGN.md`
- Create: `components/public/homepage-v2/motion-primitives.ts`
- Create: `tests/homepage-v2/motion-primitives.test.mjs`

**Interfaces:**
- Produces:
  - `SPRINGS`: `{ snappy: Transition, gentle: Transition, bouncy: Transition, micro: Transition }`
  - `EASINGS`: `{ briskOut: [number, number, number, number], smoothSettle: [number, number, number, number] }`
  - `tiltProps(shouldReduceMotion: boolean | null)`: 3D cursor tilt animation helper
  - `counterAnimation(val: number, isVisible: boolean)`: Hook for ticking numbers

- [ ] **Step 1: Write the failing test for motion primitives**

```javascript
// tests/homepage-v2/motion-primitives.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { EASINGS, SPRINGS } from "../../components/public/homepage-v2/motion-primitives.ts";

test("motion primitives follow Emil Kowalski spring standards", () => {
  assert.ok(SPRINGS.snappy.type === "spring", "snappy must be a spring");
  assert.ok(SPRINGS.snappy.stiffness >= 250 && SPRINGS.snappy.stiffness <= 400);
  assert.ok(SPRINGS.snappy.damping >= 20 && SPRINGS.snappy.damping <= 35);
  
  assert.ok(SPRINGS.gentle.type === "spring", "gentle must be a spring");
  assert.ok(SPRINGS.gentle.damping > SPRINGS.snappy.damping);

  assert.equal(EASINGS.briskOut.length, 4);
  assert.equal(EASINGS.briskOut[0], 0.16);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/motion-primitives.test.mjs`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `DESIGN.md` and `motion-primitives.ts`**

Create `DESIGN.md` capturing the color tokens, typography scales, surface depth, and animation budget.
Create `components/public/homepage-v2/motion-primitives.ts`:

```typescript
import type { Transition } from "framer-motion";

export const EASINGS = {
  briskOut: [0.16, 1, 0.3, 1] as [number, number, number, number],
  smoothSettle: [0.22, 1, 0.36, 1] as [number, number, number, number],
};

export const SPRINGS: Record<"snappy" | "gentle" | "bouncy" | "micro", Transition> = {
  snappy: { type: "spring", stiffness: 320, damping: 28, mass: 0.8 },
  gentle: { type: "spring", stiffness: 180, damping: 24, mass: 1 },
  bouncy: { type: "spring", stiffness: 400, damping: 15, mass: 0.6 },
  micro: { type: "spring", stiffness: 500, damping: 30, mass: 0.5 },
};

export function getSafeSpring(name: keyof typeof SPRINGS, reduceMotion: boolean | null): Transition {
  if (reduceMotion) {
    return { duration: 0 };
  }
  return SPRINGS[name];
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/motion-primitives.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add DESIGN.md components/public/homepage-v2/motion-primitives.ts tests/homepage-v2/motion-primitives.test.mjs
git commit -m "feat(homepage-v2): add design system spec and emil kowalski motion primitives"
```

---

### Task 2: Public Preview Route & Clerk Bypass Configuration

**Files:**
- Modify: `lib/assessment/public-routes.ts`
- Create: `app/v2/page.tsx`
- Create: `tests/homepage-v2/v2-routes.test.mjs`

**Interfaces:**
- Consumes: `CLERK_PUBLIC_ROUTE_PATTERNS`, `isClerkIndependentPublicPath`
- Produces: Accessible `/v2` route for unauthenticated visitors and subagents

- [ ] **Step 1: Write the failing test for `/v2` route accessibility**

```javascript
// tests/homepage-v2/v2-routes.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { CLERK_PUBLIC_ROUTE_PATTERNS, isClerkIndependentPublicPath } from "../../lib/assessment/public-routes.ts";

test("/v2 preview route is publicly accessible without Clerk redirection", () => {
  assert.ok(CLERK_PUBLIC_ROUTE_PATTERNS.includes("/v2"), "/v2 must be in CLERK_PUBLIC_ROUTE_PATTERNS");
  assert.ok(CLERK_PUBLIC_ROUTE_PATTERNS.includes("/v2/(.*)"), "/v2/(.*) must be in CLERK_PUBLIC_ROUTE_PATTERNS");
  assert.equal(isClerkIndependentPublicPath("/v2"), true, "/v2 must be a Clerk-independent public path");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/v2-routes.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Update `public-routes.ts` and create `app/v2/page.tsx` stub**

Add `/v2` and `/v2/(.*)` to `CLERK_PUBLIC_ROUTE_PATTERNS` and `isClerkIndependentPublicPath` in `lib/assessment/public-routes.ts`.
Create `app/v2/page.tsx`:

```tsx
export const metadata = {
  title: "FundMe v2 | 15 Verified Submissions for ₹3,000",
  description: "Next-generation fundraising submission concierge with verified delivery proof.",
};

export default function Page() {
  return (
    <div id="v2-root" className="min-h-screen bg-[#fcfaf7] text-[#171513]">
      <h1 className="p-8 text-2xl font-bold">FundMe v2 Motion Preview</h1>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/v2-routes.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/assessment/public-routes.ts app/v2/page.tsx tests/homepage-v2/v2-routes.test.mjs
git commit -m "feat(homepage-v2): add public /v2 preview route to clerk bypass configuration"
```

---

### Task 3: VC Boom-Inspired Interactive Deck & URL Readiness Simulator

**Files:**
- Create: `components/public/homepage-v2/interactive-hero-simulator.tsx`
- Modify: `app/v2/page.tsx`

**Behavior:**
- Interactive hero card where founders can paste a URL or drag & drop a sample pitch deck.
- Live simulated diagnosis across 7 VC investor dimensions (Team Credibility, Market Size, Wedge/Velocity, Unit Economics, Timing, Defensibility, Narrative Clarity).
- Animated radial score gauge (e.g. 84/100) filling with spring physics and numeric count-up.
- Dynamic checklist revealing strengths and 2 actionable fixes before submission.

- [ ] **Step 1: Write component unit test verifying score animation & interactive dimensions**

```javascript
// tests/homepage-v2/hero-simulator.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { DIMENSIONS } from "../../components/public/homepage-v2/interactive-hero-simulator.tsx";

test("simulator provides exactly 7 VC evaluation dimensions matching VC Boom standard", () => {
  assert.equal(DIMENSIONS.length, 7);
  const names = DIMENSIONS.map(d => d.name);
  assert.ok(names.includes("Team Credibility"));
  assert.ok(names.includes("Market Size"));
  assert.ok(names.includes("Wedge & Velocity"));
  assert.ok(names.includes("Narrative Clarity"));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/hero-simulator.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `interactive-hero-simulator.tsx`**

Implement with Framer Motion spring interactions, fluid dimension bars, and interactive state switching between "Entering URL" and "Simulating Analysis".

- [ ] **Step 4: Run test to verify it passes**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/hero-simulator.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/public/homepage-v2/interactive-hero-simulator.tsx tests/homepage-v2/hero-simulator.test.mjs
git commit -m "feat(homepage-v2): implement vc boom-style 7-dimension interactive readiness simulator"
```

---

### Task 4: Submitator-Inspired 4-Category Submission Matrix Picker

**Files:**
- Create: `components/public/homepage-v2/directory-matrix-picker.tsx`

**Behavior:**
- Interactive selector tabs for the 4 core categories:
  1. Startup Directories (Product Hunt, BetaList, SaaSHub, Launching Next, StartupBase)
  2. Top Accelerators (Y Combinator, Techstars, Antler, 500 Global)
  3. Pre-Seed & Seed VCs (Blume, 100X.VC, Peak XV Surge, Speciale Invest)
  4. Government Grants (Startup India Seed Fund, MeitY TIDE 2.0, BIRAC BIG, DST NIDHI)
- Checkboxes with animated selection states using `layoutId` pill indicators.
- Live tally: "15 of 15 Submissions Selected" with estimated domain authority reach counter.

- [ ] **Step 1: Write test for category coverage and directory catalog**

```javascript
// tests/homepage-v2/directory-picker.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { SUBMISSION_CATEGORIES } from "../../components/public/homepage-v2/directory-matrix-picker.tsx";

test("matrix picker covers all 4 required submission categories", () => {
  assert.equal(SUBMISSION_CATEGORIES.length, 4);
  const ids = SUBMISSION_CATEGORIES.map(c => c.id);
  assert.deepEqual(ids, ["directories", "accelerators", "vcs", "grants"]);
  for (const cat of SUBMISSION_CATEGORIES) {
    assert.ok(cat.destinations.length >= 4, `${cat.id} must have at least 4 curated destinations`);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/directory-picker.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `directory-matrix-picker.tsx`**

Implement tabs with sliding animated active background (`layoutId="activeCategoryTab"`), spring toggle switches, and reach indicator badges.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/directory-picker.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/public/homepage-v2/directory-matrix-picker.tsx tests/homepage-v2/directory-picker.test.mjs
git commit -m "feat(homepage-v2): add submitator-style 4-category live directory and program picker"
```

---

### Task 5: Verified Delivery Proof Showcase & 100% Money-Back Guarantee Card

**Files:**
- Create: `components/public/homepage-v2/verified-proof-showcase.tsx`

**Behavior:**
- Tactile preview card showing actual submission artifacts:
  - YC portal confirmation screen with timestamp
  - Product Hunt pending schedule receipt
  - Startup India official submission acknowledgement
- Interactive modal / zoom lightbox on click.
- Prominent **100% Money-Back Guarantee Seal**: "No proof = 100% refund (₹200 pro-rata or full refund SLA 7 days)."

- [ ] **Step 1: Write unit test for proof card guarantees and disclosures**

```javascript
// tests/homepage-v2/proof-showcase.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { PROOF_ITEMS } from "../../components/public/homepage-v2/verified-proof-showcase.tsx";

test("proof showcase provides concrete evidence artifacts across categories", () => {
  assert.ok(PROOF_ITEMS.length >= 3);
  assert.ok(PROOF_ITEMS.some(p => p.type === "directory"));
  assert.ok(PROOF_ITEMS.some(p => p.type === "accelerator"));
  assert.ok(PROOF_ITEMS.some(p => p.type === "grant"));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/proof-showcase.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `verified-proof-showcase.tsx`**

Build with clean SVG badges, subtle card hover tilt (`whileHover={{ y: -6, rotateX: 2 }}`), and expandable proof inspection drawers.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/proof-showcase.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/public/homepage-v2/verified-proof-showcase.tsx tests/homepage-v2/proof-showcase.test.mjs
git commit -m "feat(homepage-v2): add verified delivery proof showcase and guarantee card"
```

---

### Task 6: Value Comparison Scoreboard & ₹3,000 Pricing Card

**Files:**
- Create: `components/public/homepage-v2/value-comparison-scoreboard.tsx`
- Create: `components/public/homepage-v2/pricing-pack-card.tsx`

**Behavior:**
- Animated comparative matrix:
  - **VC Boom:** $297–$697 (~₹25,000–₹58,000) • AI deck score only • Cold email list only • Founder must email manually.
  - **Submitator:** $29–$99 • Directories only • Automated spam risk.
  - **FundMe Launch Pack:** ₹3,000 (~$35) • Tailored packet • Directories + Accelerators + VCs + Grants • Concierge filing with proof • 100% money back.
- Interactive pricing card with Razorpay checkout button hook and free tier trigger.

- [ ] **Step 1: Write test for comparison matrix metrics**

```javascript
// tests/homepage-v2/comparison.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { COMPARISON_TIERS } from "../../components/public/homepage-v2/value-comparison-scoreboard.tsx";

test("comparison matrix accurately states VC Boom benchmark and FundMe price", () => {
  const vcBoom = COMPARISON_TIERS.find(t => t.name.toLowerCase().includes("vc boom"));
  const fundme = COMPARISON_TIERS.find(t => t.name.toLowerCase().includes("fundme"));
  assert.ok(vcBoom && fundme);
  assert.ok(vcBoom.price.includes("$297"));
  assert.ok(fundme.price.includes("₹3,000"));
  assert.equal(fundme.guarantee, "100% Money-Back Guarantee on Unsubmitted Entries");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/comparison.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `value-comparison-scoreboard.tsx` and `pricing-pack-card.tsx`**

Build high-contrast comparison table with animated checkmarks, highlight badge for FundMe, and direct CTA.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/comparison.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/public/homepage-v2/value-comparison-scoreboard.tsx components/public/homepage-v2/pricing-pack-card.tsx tests/homepage-v2/comparison.test.mjs
git commit -m "feat(homepage-v2): add value comparison scoreboard and launch pack pricing card"
```

---

### Task 7: Master Page Assembly & Build Verification

**Files:**
- Create: `components/public/homepage-v2/homepage-v2.tsx`
- Modify: `app/v2/page.tsx`

**Behavior:**
- Assemble all sections into a unified, silky-smooth experience:
  - Sticky glass header with micro-indicator
  - Hero with animated floating badges & interactive deck simulator
  - Logo rail marquee with hover-pause
  - Submitator-style directory & program matrix
  - Verified delivery proof showcase
  - Value comparison scoreboard
  - ₹3,000 pricing card with 100% guarantee
  - FAQ & Impeccable footer with legal routes (`/terms`, `/privacy`, `/refunds`, `/contact`)
- Run clean production build (`rm -rf .next && pnpm run build`) and verify 0 errors.

- [ ] **Step 1: Write integration test for v2 page rendering and sections**

```javascript
// tests/homepage-v2/page-assembly.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("homepage-v2 contains all required motion sections and legal links", async () => {
  const content = await readFile("components/public/homepage-v2/homepage-v2.tsx", "utf8");
  assert.ok(content.includes("InteractiveHeroSimulator"));
  assert.ok(content.includes("DirectoryMatrixPicker"));
  assert.ok(content.includes("VerifiedProofShowcase"));
  assert.ok(content.includes("ValueComparisonScoreboard"));
  assert.ok(content.includes("PricingPackCard"));
  assert.ok(content.includes("href=\"/terms\""));
  assert.ok(content.includes("href=\"/refunds\""));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/page-assembly.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `homepage-v2.tsx` and wire into `app/v2/page.tsx`**

Assemble the components with smooth spring reveals and zero layout shifts.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/page-assembly.test.mjs`
Expected: PASS.

- [ ] **Step 5: Run full test and build verification**

Run:
```bash
node --import ./tests/helpers/server-only-register.mjs --test tests/homepage-v2/*.test.mjs
pnpm run test:assessment
pnpm run build
```
Expected: All tests pass, build exits 0.

- [ ] **Step 6: Commit**

```bash
git add components/public/homepage-v2/homepage-v2.tsx app/v2/page.tsx tests/homepage-v2/page-assembly.test.mjs
git commit -m "feat(homepage-v2): assemble complete impeccable motion landing page on /v2"
```

---

## How to Dispatch the Alternate Agent

To execute this plan with an alternate agent without blocking the current session:

1. **Option A: Dedicated Subagent (Recommended)**
   Invoke the `self` subagent with the prompt:
   ```json
   {
     "TypeName": "self",
     "Role": "Motion Landing Page Designer",
     "Prompt": "Execute the implementation plan at docs/superpowers/plans/2026-11-20-impeccable-motion-landing-v2.md using superpowers:subagent-driven-development and Ralph Loop. Do not modify the existing production homepage. Build all v2 components under components/public/homepage-v2/ and test on app/v2/page.tsx. Run tests and clean build before finishing."
   }
   ```

2. **Option B: Native Swarm Worker**
   Call `swarm` action `add`:
   ```json
   {
     "action": "add",
     "name": "motion-designer",
     "brief": "@motion-designer Own the implementation of Landing Page v2 from docs/superpowers/plans/2026-11-20-impeccable-motion-landing-v2.md. Follow pbakaus/impeccable design guidelines and Emil Kowalski motion physics. Deliver all code to components/public/homepage-v2/ and app/v2/page.tsx. Ensure pnpm run build passes with exit 0."
   }
   ```
