# FundMe Landing Page v2: Pitch Deck Roast & Investor Match Redesign Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform FundMe Landing Page v2 (`/v2`) from a cluttered, compliance-heavy directory into a high-converting, emotion-driven solution that attacks the founder's biggest pain point ("You spent weeks on your deck, but nobody opened it"), delivers the dream ("Get your deck grilled before the investors do, then connect with active investors"), fixes the broken navbar, replaces cheap initials with real SVG brand logos, and eliminates all cryptographic/jargon clutter using Emil Kowalski motion physics and Sonner toasts.

**Architecture:** A streamlined, breathless, high-status presentation layer in `components/public/homepage-v2/` structured into 5 cohesive modules:
1. **Clean, Uncluttered Navbar & Hero Section**: Minimal 4-link navbar, punchy pain-point headline, floating accelerator marks with generous breathing room, and an interactive quick-drop deck roasting bar.
2. **Interactive Pitch Deck Roaster (VC Boom Elevation)**: Slide-by-slide brutal teardown preview (what VCs think vs. what you wrote) with an animated spring-driven Readiness Score dial.
3. **The 3-Step Solution Framework**: Clear, visual roadmap from brutal deck roast → narrative rewrite → direct investor matchmaking.
4. **Investor & Accelerator Network Showcase**: Clean directory of active seed funds, angel networks, and accelerators featuring **100% verified SVG brand logos** (no cheap text initials).
5. **Transparent Pricing & Free Deck Roast Modal**: Free deck roast entry point, single ₹3,000 / $35 Pro Investor Launch Pack with 100% money-back guarantee, and Sonner toast micro-feedback loops.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Lucide React, Sonner (`toast`), Curated SVG Brand Assets.

## Global Constraints

- **Scope Boundary:** All implementation strictly lives in `components/public/homepage-v2/`, `app/v2/page.tsx`, and `tests/homepage-v2/` inside git worktree `/Users/totem/Desktop/Code/Fundme/.worktrees/concierge-launch` on branch `cx/fundme-concierge-launch`.
- **Zero Production Breakage:** NEVER modify `components/public/homepage/public-homepage.tsx` or core build configuration files (`next.config.ts`, `package.json`, `tsconfig.json`, `postcss.config.mjs`).
- **Framer Motion Hydration Safeguard:** Never conditionally strip `initial`, `animate`, or `whileInView` props; for reduced motion, pass `{ duration: 0 }`.
- **Zero AI Slop & Zero Nerd Jargon:** Completely eliminate words like "cryptographic", "SHA-256 seal", "AES-256", "ZDR", "GFR 2017", "leverage", "autonomous OS", "game-changing". Speak to founders like a seasoned venture partner.
- **Genuine Brand Logos Only:** All fund cards must render verified SVG marks (Peak XV, YC, Techstars, Accel, Blume, 100X.VC, Google for Startups) rather than colored text initials.
- **Sonner Toast Feedback:** All key actions (currency switch, roast generation, link copying) trigger Sonner toasts.
- **Verification Requirement:** Every task must pass unit tests (`node --test tests/homepage-v2/*.test.mjs`), core assessment tests (`pnpm run test:assessment`), and Next.js production build (`pnpm run build` exits 0).

---

### Task 1: Streamlined Header & Pain-Point Hero Section

**Files:**
- Modify: `components/public/homepage-v2/hero-section.tsx`
- Modify: `components/public/homepage-v2/hero-floating-cards.tsx`
- Modify: `components/public/homepage-v2/homepage-v2.tsx` (header navigation)
- Test: `tests/homepage-v2/hero-section.test.mjs`

**Interfaces:**
- Consumes: `BrandLockup` from `components/ui/brand-lockup.tsx`, `EMIL_SPRINGS` from `motion-primitives.ts`, `toast` from `sonner`.
- Produces:
  - Streamlined `Header`: Max 4 nav links (`The Roast`, `How It Works`, `Investors`, `Pricing`), currency toggle (`₹ / $`), sign-in link, and primary CTA `Roast My Deck Free →`.
  - `HeroSection`: High-contrast, emotional hero attacking the core pain point:
    - Headline: *"You spent weeks polishing your deck."* / Subtitle: *"Then nobody opened it. Or worse—they ghosted after slide 3."*
    - Value proposition: *"Get grilled before the VCs grill you. Find fatal blind spots in your pitch deck, test your narrative against 1,000+ partner rejections, and connect with investors ready to write checks."*
    - Interactive quick-deck drop input with instant CTA and Sonner feedback.

- [ ] **Step 1: Write the failing test for the streamlined header and pain-point hero**

```javascript
// tests/homepage-v2/hero-section.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("hero section attacks pitch deck ghosting pain point and offers deck roast", async () => {
  const heroFile = path.resolve("components/public/homepage-v2/hero-section.tsx");
  assert.ok(fs.existsSync(heroFile), "hero-section.tsx must exist");
  const content = fs.readFileSync(heroFile, "utf8");
  assert.match(content, /nobody opened it|ghosted/i, "Must highlight deck ghosting pain point");
  assert.match(content, /grilled before/i, "Must highlight get grilled before VCs value proposition");
  assert.doesNotMatch(content, /15 guaranteed investor filings/i, "Must remove 15 guaranteed filings claim");
});

test("header navigation is clean, focused, and uncrowded", async () => {
  const pageFile = path.resolve("components/public/homepage-v2/homepage-v2.tsx");
  const content = fs.readFileSync(pageFile, "utf8");
  assert.doesNotMatch(content, /Verified Concierge Submissions/i, "Must remove bloated header badge");
  assert.doesNotMatch(content, /IP Security/i, "Must remove IP security link from navbar");
  assert.doesNotMatch(content, /Scoreboard/i, "Must remove scoreboard link from navbar");
});
```

- [ ] **Step 2: Run the test to confirm it fails**
- [ ] **Step 3: Implement the streamlined header and pain-point hero**
- [ ] **Step 4: Verify tests pass**
- [ ] **Step 5: Commit changes**

---

### Task 2: Interactive Pitch Deck Roaster (VC Boom Elevation)

**Files:**
- Create: `components/public/homepage-v2/deck-roaster-widget.tsx`
- Create: `components/public/homepage-v2/deck-roaster-data.ts`
- Test: `tests/homepage-v2/deck-roaster.test.mjs`

**Interfaces:**
- Consumes: `EMIL_SPRINGS` from `motion-primitives.ts`, `toast` from `sonner`.
- Produces:
  - `DeckRoasterWidget`: Interactive widget letting founders click through 5 core slides (Problem, TAM/Market, Defensibility/Moat, Traction, Capital Ask) to see:
    - **What Founders Wrote** (wishful thinking)
    - **What VCs Actually Think** (unfiltered partner roast)
    - **The High-Conviction Fix** (concrete rewrite)
    - **Live Readiness Gauge (0-100)** with animated gradient spring dial.
    - Interactive "Test Your Deck" quick-analyzer input that triggers a realistic roast simulation with Sonner toast.

- [ ] **Step 1: Write the failing test for DeckRoasterWidget**
- [ ] **Step 2: Run the test to confirm failure**
- [ ] **Step 3: Implement data models and component**
- [ ] **Step 4: Verify test passes**
- [ ] **Step 5: Commit changes**

---

### Task 3: The 3-Step Solution Framework ("From Brutal Roast to Funded")

**Files:**
- Create: `components/public/homepage-v2/roast-solution-steps.tsx`
- Test: `tests/homepage-v2/solution-steps.test.mjs`

**Interfaces:**
- Consumes: Lucide icons (`Flame`, `PenTool`, `Send`, `CheckCircle2`), `EMIL_SPRINGS`.
- Produces:
  - `RoastSolutionSteps`: 3 clear, digestible steps replacing dense walls of text:
    - **Step 1: The Brutal Roast** — Slide-by-slide teardown exposing fatal red flags before your first partner meeting.
    - **Step 2: The Narrative Re-Write** — Transform hand-waving claims into undeniable traction proof.
    - **Step 3: Direct Investor Introduction** — Once your deck scores 80+, get submitted directly to matching, check-writing VCs and angel syndicates.

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run the test to confirm failure**
- [ ] **Step 3: Implement RoastSolutionSteps**
- [ ] **Step 4: Verify test passes**
- [ ] **Step 5: Commit changes**

---

### Task 4: Genuine Investor Network & Verified Brand SVGs

**Files:**
- Modify: `components/public/homepage-v2/venture-syndicate-matcher.tsx`
- Modify: `components/public/homepage-v2/venture-syndicate-data.ts`
- Modify: `lib/startup-program-brands.ts` (ensure real SVGs for Peak XV, YC, Techstars, Accel, Blume, 100X.VC)
- Test: `tests/homepage-v2/syndicate-matcher.test.mjs`

**Interfaces:**
- Consumes: Real SVG marks, `toast` from `sonner`.
- Produces:
  - Streamlined `VentureSyndicateMatcher` that drops the bulky 6-criteria compliance checklist.
  - Replaces all placeholder colored text initials (`AA`, `SI`, `BV`) with **verified inline SVG brand marks**.
  - Displays check sizes, partner focus, sweet spots, and an interactive "Check Match" action.

- [ ] **Step 1: Write the failing test for verified SVGs and removed checklist clutter**
- [ ] **Step 2: Run the test to confirm failure**
- [ ] **Step 3: Implement SVG brand marks and simplified fund cards**
- [ ] **Step 4: Verify test passes**
- [ ] **Step 5: Commit changes**

---

### Task 5: Simplified Pricing & Free Deck Roast Modal with Sonner

**Files:**
- Modify: `components/public/homepage-v2/pricing-pack-card.tsx`
- Modify: `components/public/homepage-v2/free-filing-modal.tsx` (refactor into DeckRoastModal)
- Test: `tests/homepage-v2/pricing-and-roast-modal.test.mjs`

**Interfaces:**
- Consumes: `toast` from `sonner`, `EMIL_SPRINGS`.
- Produces:
  - `PricingPackCard`: Simple, transparent value proposition:
    - Free Tier: 1 Complete Deck Roast & Readiness Score (Free forever, 0 credit card).
    - Pro Launch Pack: ₹3,000 / $35 (Full teardown, rewrite suggestions, 15 curated investor introductions, 100% money-back guarantee).
  - `DeckRoastModal`: Zero-friction modal to submit URL/deck for an instant roast with Sonner toast feedback and zero crypto jargon.

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run the test to confirm failure**
- [ ] **Step 3: Implement simplified pricing and modal**
- [ ] **Step 4: Verify test passes**
- [ ] **Step 5: Commit changes**

---

### Task 6: Master Assembly, Test Verification & Visual Capture

**Files:**
- Modify: `components/public/homepage-v2/homepage-v2.tsx`
- Modify: `app/v2/page.tsx`
- Test: Full suite verification
  - `node --test tests/homepage-v2/*.test.mjs`
  - `pnpm run test:assessment`
  - `pnpm run build`
- Script: Execute Chrome CDP capture script for fresh walkthrough video and screenshots

- [ ] **Step 1: Wire all revised components into `homepage-v2.tsx`**
- [ ] **Step 2: Run full unit test suite (100% passing)**
- [ ] **Step 3: Run core assessment suite (87/87 passing)**
- [ ] **Step 4: Run production build (exit code 0)**
- [ ] **Step 5: Execute visual evidence capture via Chrome CDP**
- [ ] **Step 6: Update preview audit artifacts and present final output to user**
