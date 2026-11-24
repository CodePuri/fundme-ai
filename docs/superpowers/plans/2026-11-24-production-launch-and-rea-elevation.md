# FundMe Production Launch & Multi-Agent Swarm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform FundMe Landing Page v2 (`/v2`) and underlying submission engines into a production-ready, launch-grade growth platform that reverses the best mechanics of VC Boom (ruthless deck grill & active investor matching) and Submitator (turnkey multi-directory/accelerator submission with docket proof and 100% guarantee), aligns with FundMe's canonical 4-pillar funding scope (niche startup peers, government grants, top accelerators, institutional VCs), centralizes all filings and replies into a single live tracker, features a viral "Winning YC Applications" benchmark vault, and integrates Brevo transactional email and PostHog privacy-safe telemetry.

**Architecture:** A streamlined Next.js App Router frontend built with Tailwind CSS, Framer Motion (Emil Kowalski physical springs), and Sonner toasts, connected to Neon PostgreSQL and Supabase backends. Submission payloads are processed through idempotent API routes (`/api/roast`, `/api/applications`, `/api/submissions/batch`) with transactional email dispatch via Brevo and privacy-scrubbed client telemetry via PostHog.

**Tech Stack:** Next.js 15 (React 19), TypeScript, Tailwind CSS, Framer Motion, Sonner (`ask-sonner` standard), Brevo API v3, PostHog, REA Reverse-Engineering Engine (Node 22 runtime), Playwright / Chrome DevTools Protocol.

---

## Global Constraints & Quality Invariants

- **Strict Scope Isolation:** All landing page changes reside in `components/public/homepage-v2/`, `app/v2/`, and supporting API routes (`app/api/roast/`, `app/api/applications/`). Production root homepage `components/public/homepage/public-homepage.tsx` remains untouched.
- **Build Configuration Protection:** Never delete, rename, or modify `postcss.config.mjs`, `next.config.ts`, `tsconfig.json`, or `package.json`.
- **Zero AI-Slop Standard:** Zero occurrences of banned buzzwords (`autonomous capital`, `bespoke`, `holistic`, `synergy`, `cryptographic verification`, `unparalleled`). High-contrast typography, authentic founder pain points, genuine brand SVGs.
- **Framer Motion Hydration Safety:** Never conditionally strip `initial` / `animate` / `whileInView` based on client state. Use duration: 0 or `useSafeReducedMotion`.
- **Sonner Toast Architecture (`ask-sonner` Standard):** Exactly one `<Toaster />` mounted at root (`layout.tsx`). All async mutations use `toast.promise()` or stable `id` options. Never call `toast()` in SSR or uncached `useEffect` double-invokes.
- **Verification Rule:** Evidence before assertions. Every task must pass unit tests (`node --test`), the core assessment suite (`pnpm run test:assessment`), and production build check before git commit.
- **Ralph Loop State Machine:** State is externalized to `PRD.md` and `progress.txt`. The `genius_observer_judge` must score >=95/100 across all 4 rubrics before a task is approved.

---

## Swarm Multi-Agent Division of Labor & Micro File Ownership

```mermaid
flowchart TD
    Coordinator["Coordinator (Orchestration & Ralph Loop Gatekeeper)"] --> Judge["Genius Observer & Judge (genius_observer_judge)<br/>Enforces 4 Rubrics >=95/100"]
    Judge --> Design["Senior Design Engineer (senior_design_engineer)<br/>hero-section.tsx, homepage-v2.tsx, funding-pillars-matcher.tsx"]
    Judge --> Backend["Senior Product Engineer (senior_product_engineer)<br/>lib/email/brevo.ts, app/api/roast/, app/api/applications/, posthog.ts"]
    Judge --> Vault["Growth & Content Engineer (winning_vault_author)<br/>winning-applications-vault.tsx, winning-applications-data.ts"]
    Judge --> Submitator["Automation Engineer (submitator_engine_author)<br/>submitator-engine.tsx, submitator-data.ts"]
    Judge --> Motion["Motion & Toast Engineer (motion_author)<br/>motion-primitives.ts, Sonner toast integrations"]
    Judge --> QA["Staff QA Engineer (verifier)<br/>tests/homepage-v2/, test:assessment, pnpm build, CDP capture"]
```

| Agent Name | Role | File Ownership & Scope | Micro Deliverables |
| :--- | :--- | :--- | :--- |
| **`genius_observer_judge`** | Genius Observer & Judge | Audit across all files, PRD, and progress | Runs 4-rubric evaluation (Founder conversion, VC thesis, Design taste, Technical QA) |
| **`senior_design_engineer`** | Senior Design Engineer | `components/public/homepage-v2/hero-section.tsx`, `homepage-v2.tsx`, `funding-pillars-matcher.tsx` | De-cluttered hero, 4-link navbar, authentic brand SVGs, typography hierarchy |
| **`senior_product_engineer`** | Senior Product Engineer | `lib/email/brevo.ts`, `app/api/roast/route.ts`, `app/api/applications/`, `lib/analytics/posthog.ts` | Brevo email dispatch, PostHog telemetry, unified application tracker API |
| **`winning_vault_author`** | Growth & Content Engineer | `components/public/homepage-v2/winning-applications-vault.tsx`, `winning-applications-data.ts` | Real YC/Grant winning applications, "Compare My Answer to YC Standard" widget |
| **`submitator_engine_author`** | Automation Engineer | `components/public/homepage-v2/submitator-engine.tsx`, `submitator-data.ts` | Turnkey 100+ directory submission flow, docket receipts, 100% money-back guarantee |
| **`motion_author`** | Motion & Toast Engineer | `components/public/homepage-v2/motion-primitives.ts`, Sonner toast wiring | Emil Kowalski physics (`EMIL_SPRINGS`), Sonner toast promises, idempotency |
| **`verifier`** | Staff QA Engineer | `tests/homepage-v2/`, Next.js build, Chrome CDP capture | Unit tests 100% pass, assessment suite 100% pass, build exit 0, retina screenshots |

---

## The Genius Observer / Judge Agent Evaluation Rubrics

The `genius_observer_judge` reviews every worker post against 4 strict rubrics:

1. **Rubric 1: ICP Founder Emotional Resonance & Conversion (0–100, Passing: >=95)**
   - Pain-Point Attack: Does the hero make founders immediately feel understood ("You spent weeks on your deck, then nobody opened it")?
   - Solution Clarity: Can a founder understand what FundMe does in under 3 seconds?
   - Anti-AI-Slop Filter: Zero instances of marketing buzzwords or generic promises.
2. **Rubric 2: Institutional Partner / VC Thesis Rigor (0–100, Passing: >=95)**
   - 4-Pillar Accuracy: Government Grants (SISFS ₹20L/₹50L, DST, MeitY), Accelerators (YC, Techstars, Surge), VCs (Peak XV, Blume, Accel Atoms, 100X.VC), Startup Peers.
   - Authentic check sizes, decision timelines, and partner red flags.
3. **Rubric 3: Design Engineering & Motion Taste (0–100, Passing: >=95)**
   - Paul Bakaus Impeccable principles: restraint, generous whitespace, high contrast, clean typography.
   - Emil Kowalski physics: snappy spring configurations (`EMIL_SPRINGS.pillSnap`, `gaugeSpring`).
   - Sonner toast standard (`ask-sonner`): single root `<Toaster />`, `richColors`, `toast.promise()`, idempotency `id`s.
4. **Rubric 4: Technical Correctness & Integration Integrity (0–100, Passing: >=95)**
   - Brevo SMTP v3 transactional dispatch with SHA-256 idempotency key and 8s timeout.
   - PostHog telemetry with privacy scrubbing.
   - Unified tracker syncing with `/app/tracker`.
   - 100% passing tests (`node --test`), 100% assessment tests (`test:assessment`), clean Next.js build exit 0.

---

## Detailed Task Breakdown

### Task 1: REA Reverse-Engineering Blueprint & Teardown Analysis [COMPLETED]
- [x] Run REA inspection on `https://www.vcboom.com/` and `https://submitator.com/`.
- [x] Document 7-dimension scoring rubrics and directory payload schemas in `docs/audits/rea-vcboom-submitator-teardown.md`.
- [x] Pass unit test `tests/homepage-v2/rea-teardown.test.mjs`.
- [x] Commit: `52434a7`.

---

### Task 2: De-Clutter Hero & Clean Up Header/Navbar (`senior_design_engineer` + `motion_author`)

**Files:**
- Modify: `components/public/homepage-v2/hero-section.tsx`
- Modify: `components/public/homepage-v2/homepage-v2.tsx`
- Test: `tests/homepage-v2/hero-cleanup.test.mjs`

**Interfaces:**
- Consumes: `EMIL_SPRINGS` from `./motion-primitives`, `BrandLockup` from `@/components/ui/brand-lockup`
- Produces: `HeroSection` with clean single input, zero visual clutter, pure typography, and streamlined 4-link navbar (`The Roast`, `Grants & Funds`, `Winning Vault`, `Pricing`).

- [ ] **Step 1: Write the failing test for clean hero and header**

```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Homepage v2 navbar contains exactly 4 clean navigation links", () => {
  const hpPath = path.resolve("components/public/homepage-v2/homepage-v2.tsx");
  const content = fs.readFileSync(hpPath, "utf-8");
  assert.ok(content.includes('href="#roast"'), "Navbar must link to The Roast");
  assert.ok(content.includes('href="#funding-pillars"'), "Navbar must link to Funding Pillars");
  assert.ok(content.includes('href="#winning-vault"'), "Navbar must link to Winning Vault");
  assert.ok(content.includes('href="#pricing"'), "Navbar must link to Pricing");
  assert.ok(!content.includes("Verified Concierge Submissions"), "Must not contain cluttered old nav items");
  assert.ok(!content.includes("4 Pillars"), "Must not contain duplicated 4 Pillars text in nav");
});

test("Hero section has single prominent input and zero AI slop", () => {
  const heroPath = path.resolve("components/public/homepage-v2/hero-section.tsx");
  const content = fs.readFileSync(heroPath, "utf-8");
  assert.ok(content.includes("You spent weeks polishing your deck"), "Hero must attack the pain point");
  assert.ok(content.includes("Get Grilled Free"), "Primary CTA button must be clear");
  assert.ok(!content.includes("autonomous capital"), "Zero banned AI slop buzzwords");
  assert.ok(!content.includes("bespoke"), "Zero banned AI slop buzzwords");
  assert.ok(!content.includes("cryptographic"), "Zero cryptographic jargon");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/homepage-v2/hero-cleanup.test.mjs`
Expected: FAIL

- [ ] **Step 3: Implement clean hero and streamlined navbar**

In `hero-section.tsx`:
- Simplify layout to high-contrast typography and generous whitespace.
- Clean up the input bar with single action `Get Grilled Free →`.
- Refine subtle accelerator badge floaters with wide boundaries so they do not crowd the central copy.
In `homepage-v2.tsx`:
- Clean navbar: BrandLockup on left, 4 links in center (`The Roast`, `Grants & Funds`, `Winning Vault`, `Pricing`), Currency toggle + `Get Grilled Free →` button on right.
- Ensure responsive mobile menu is elegant and functional.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/homepage-v2/hero-cleanup.test.mjs`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/public/homepage-v2/hero-section.tsx components/public/homepage-v2/homepage-v2.tsx tests/homepage-v2/hero-cleanup.test.mjs
git commit -m "feat(v2): declutter hero section and streamline navbar to 4 core links"
```

---

### Task 3: The 4-Pillar Funding Matching Engine (`senior_design_engineer` + `senior_product_engineer`)

**Files:**
- Create: `components/public/homepage-v2/funding-pillars-data.ts`
- Create: `components/public/homepage-v2/funding-pillars-matcher.tsx`
- Test: `tests/homepage-v2/funding-pillars.test.mjs`

**Interfaces:**
- Produces: `FundingPillarsMatcher` component and `FUNDING_PILLARS` dataset supporting 4 categories:
  1. `government-grants`: Non-dilutive capital (SISFS ₹20L/₹50L, DST NIDHI PRAYAS, MeitY TIDE 2.0, BIRAC BIG).
  2. `top-accelerators`: Elite cohorts (Y Combinator, Techstars, Peak XV Surge, Antler).
  3. `venture-capital`: Institutional seed checks (Accel Atoms, Blume Ventures, 100X.VC, Speciale Invest).
  4. `startup-peers`: Niche peer networks (AI Agents, B2B SaaS, DeepTech, Fintech).

- [ ] **Step 1: Write failing test for 4-pillar data and component**

```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Funding pillars dataset contains all 4 canonical categories with verified check sizes", () => {
  const dataPath = path.resolve("components/public/homepage-v2/funding-pillars-data.ts");
  assert.ok(fs.existsSync(dataPath), "Dataset file must exist");
  const content = fs.readFileSync(dataPath, "utf-8");
  assert.ok(content.includes('"government-grants"'), "Must include government grants");
  assert.ok(content.includes('"top-accelerators"'), "Must include top accelerators");
  assert.ok(content.includes('"venture-capital"'), "Must include venture capital");
  assert.ok(content.includes('"startup-peers"'), "Must include startup peers");
  assert.ok(content.includes("SISFS"), "Must include Startup India Seed Fund Scheme");
  assert.ok(content.includes("Y Combinator"), "Must include Y Combinator");
  assert.ok(content.includes("Peak XV Surge"), "Must include Surge");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/homepage-v2/funding-pillars.test.mjs`
Expected: FAIL

- [ ] **Step 3: Implement `funding-pillars-data.ts` and `funding-pillars-matcher.tsx`**

- Create `funding-pillars-data.ts` with authentic details (check sizes in INR/USD, turnaround SLAs, decision criteria, official program links).
- Create `funding-pillars-matcher.tsx` with clean category tabs (`Government Grants`, `Top Accelerators`, `Venture Capital`, `Niche Peer Networks`), verified SVG brand marks, check matching criteria, and instant submission modal triggers.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/homepage-v2/funding-pillars.test.mjs`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/public/homepage-v2/funding-pillars-data.ts components/public/homepage-v2/funding-pillars-matcher.tsx tests/homepage-v2/funding-pillars.test.mjs
git commit -m "feat(v2): implement canonical 4-pillar funding matching engine"
```

---

### Task 4: Winning Applications Resource Vault (`winning_vault_author`)

**Files:**
- Create: `components/public/homepage-v2/winning-applications-data.ts`
- Create: `components/public/homepage-v2/winning-applications-vault.tsx`
- Test: `tests/homepage-v2/winning-applications.test.mjs`

**Interfaces:**
- Produces: `WinningApplicationsVault` component providing authentic Y Combinator, Techstars, and Government Grant winning answers, side-by-side partner critiques, and an interactive "Compare My Answer to YC Standard" evaluation tool.

- [ ] **Step 1: Write failing test for winning applications vault**

```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Winning applications dataset includes authentic YC, Techstars, and Grant teardowns", () => {
  const dataPath = path.resolve("components/public/homepage-v2/winning-applications-data.ts");
  assert.ok(fs.existsSync(dataPath), "Data file must exist");
  const content = fs.readFileSync(dataPath, "utf-8");
  assert.ok(content.includes("What is your company going to make?"), "Must include core YC prompt");
  assert.ok(content.includes("Why will this be huge?"), "Must include market scale prompt");
  assert.ok(content.includes("Why Partners Backed It"), "Must include partner reasoning");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/homepage-v2/winning-applications.test.mjs`
Expected: FAIL

- [ ] **Step 3: Implement `winning-applications-data.ts` and `winning-applications-vault.tsx`**

- Create `winning-applications-data.ts` with authentic winning application excerpts (Airbnb, Dropbox, modern AI batch winners) and rubric breakdowns.
- Create `winning-applications-vault.tsx` with:
  - Tabbed category switcher (`Y Combinator`, `Techstars`, `Government Grants`).
  - Interactive "Compare My Answer" input where founders type their one-liner and see instant grading against the winning standard with Sonner toast feedback.
  - Deep-dive breakdown of fatal traps (e.g., hand-wavy claims vs. precise traction numbers).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/homepage-v2/winning-applications.test.mjs`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/public/homepage-v2/winning-applications-data.ts components/public/homepage-v2/winning-applications-vault.tsx tests/homepage-v2/winning-applications.test.mjs
git commit -m "feat(v2): add winning applications resource vault and interactive benchmark comparator"
```

---

### Task 5: Turnkey Submitator Clone Engine & 100% Guarantee (`submitator_engine_author`)

**Files:**
- Create: `components/public/homepage-v2/submitator-engine.tsx`
- Create: `components/public/homepage-v2/submitator-data.ts`
- Test: `tests/homepage-v2/submitator-engine.test.mjs`

**Interfaces:**
- Produces: `SubmitatorEngine` component demonstrating the turnkey submission workflow: single company intake form -> automated distribution across 100+ directories and accelerator portals -> verified docket receipt generation -> 100% money-back guarantee.

- [ ] **Step 1: Write failing test for submitator clone engine**

```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Submitator engine component showcases turnkey filing and money-back guarantee", () => {
  const compPath = path.resolve("components/public/homepage-v2/submitator-engine.tsx");
  assert.ok(fs.existsSync(compPath), "Submitator engine component must exist");
  const content = fs.readFileSync(compPath, "utf-8");
  assert.ok(content.includes("100% Money-Back Guarantee"), "Must feature money-back guarantee");
  assert.ok(content.includes("100+ Startup Directories"), "Must reference submission network");
  assert.ok(content.includes("Verified Submission Docket"), "Must feature verified proof receipt");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/homepage-v2/submitator-engine.test.mjs`
Expected: FAIL

- [ ] **Step 3: Implement `submitator-data.ts` and `submitator-engine.tsx`**

- Create `submitator-data.ts` with directory tiers (Product Hunt, BetaList, Indie Hackers, EU-Startups, etc.) with DA/DR ratings and submission SLAs.
- Create `submitator-engine.tsx` featuring interactive step-by-step submission preview, live docket simulator, and prominent money-back guarantee badge.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/homepage-v2/submitator-engine.test.mjs`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/public/homepage-v2/submitator-engine.tsx components/public/homepage-v2/submitator-data.ts tests/homepage-v2/submitator-engine.test.mjs
git commit -m "feat(v2): implement turnkey directory submission engine with 100% guarantee"
```

---

### Task 6: Central Unified Application & Reply Tracker (`senior_product_engineer`)

**Files:**
- Create: `components/public/homepage-v2/application-tracker-preview.tsx`
- Create: `app/api/applications/tracker-summary/route.ts`
- Test: `tests/homepage-v2/tracker-preview.test.mjs`

**Interfaces:**
- Produces: `ApplicationTrackerPreview` component showcasing the central hub where founders track every application submitted and every reply received in one unified dashboard, synced directly to `/app/tracker`.

- [ ] **Step 1: Write failing test for application tracker preview**

```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Application tracker preview shows multi-state submission lifecycle and replies", () => {
  const compPath = path.resolve("components/public/homepage-v2/application-tracker-preview.tsx");
  assert.ok(fs.existsSync(compPath), "Tracker preview component must exist");
  const content = fs.readFileSync(compPath, "utf-8");
  assert.ok(content.includes("Pre-Flight Audit Passed"), "Must show pre-flight state");
  assert.ok(content.includes("Docket Generated"), "Must show docket proof state");
  assert.ok(content.includes("Partner Awaiting Review"), "Must show review state");
  assert.ok(content.includes("Partner Reply Received"), "Must show reply state");
  assert.ok(content.includes("Unified Application Tracker"), "Must label section clearly");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/homepage-v2/tracker-preview.test.mjs`
Expected: FAIL

- [ ] **Step 3: Implement `application-tracker-preview.tsx` and tracker route**

- Build `application-tracker-preview.tsx` showing:
  - Live filterable application list across Grants, Accelerators, and VCs.
  - Real-time status badges, verification docket links, and partner reply threads with date and feedback snippet.
  - One-click CTA to open the live authenticated dashboard (`/app/tracker`).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/homepage-v2/tracker-preview.test.mjs`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/public/homepage-v2/application-tracker-preview.tsx app/api/applications/tracker-summary/route.ts tests/homepage-v2/tracker-preview.test.mjs
git commit -m "feat(v2): implement central application and reply tracker preview"
```

---

### Task 7: Production Integrations (Brevo Transactional Email & PostHog Telemetry) (`senior_product_engineer`)

**Files:**
- Create: `app/api/roast/route.ts`
- Modify: `components/public/homepage-v2/free-filing-modal.tsx`
- Modify: `components/public/homepage-v2/homepage-v2.tsx`
- Test: `tests/homepage-v2/integrations.test.mjs`

**Interfaces:**
- Consumes: `sendTransactionalEmail` from `@/lib/email/brevo`, `initPostHog`, `trackPostHogEvent` from `@/lib/analytics/posthog`
- Produces: Fully wired transactional email notifications upon deck roast submission and filing orders, with PostHog conversion events tracked at every stage.

- [ ] **Step 1: Write failing test for integration contracts**

```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Roast API route handles intake and dispatches transactional confirmation", () => {
  const routePath = path.resolve("app/api/roast/route.ts");
  assert.ok(fs.existsSync(routePath), "Roast API route must exist");
  const content = fs.readFileSync(routePath, "utf-8");
  assert.ok(content.includes("sendTransactionalEmail"), "Must import Brevo transactional email sender");
  assert.ok(content.includes("idempotencyKey"), "Must use idempotency key");
});

test("PostHog telemetry is wired into landing page v2 actions", () => {
  const hpPath = path.resolve("components/public/homepage-v2/homepage-v2.tsx");
  const content = fs.readFileSync(hpPath, "utf-8");
  assert.ok(content.includes("initPostHog"), "Must initialize PostHog");
  assert.ok(content.includes("trackPostHogEvent"), "Must track conversion events");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/homepage-v2/integrations.test.mjs`
Expected: FAIL

- [ ] **Step 3: Implement Brevo and PostHog wiring**

- Create `app/api/roast/route.ts` accepting pitch deck URL or text summary, generating structured roast feedback (score 0–100, 3 blind spots, slide rewrites), and sending confirmation email via `sendTransactionalEmail`.
- In `free-filing-modal.tsx` and `homepage-v2.tsx`, wire `initPostHog()` on mount and emit `trackPostHogEvent` on hero submission, modal open, roast generated, and pack selected.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/homepage-v2/integrations.test.mjs`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/api/roast/route.ts components/public/homepage-v2/free-filing-modal.tsx components/public/homepage-v2/homepage-v2.tsx tests/homepage-v2/integrations.test.mjs
git commit -m "feat(v2): wire brevo transactional email and posthog conversion telemetry"
```

---

### Task 8: End-to-End Ralph Loop Verification & Master Direction Review (`genius_observer_judge` + `verifier`)

**Files:**
- Modify: `components/public/homepage-v2/homepage-v2.tsx`
- Modify: `PRD.md` & `progress.txt`
- Run: Full test suite, Next.js build, visual capture script

**Interfaces:**
- Produces: Seamless, zero-defect landing page `/v2` assembled with clean hierarchy, passing 100% of unit tests and build checks, with retina screenshot proofs and sign-off from the Genius Observer Judge across all 4 rubrics.

- [ ] **Step 1: Wire all revised components into `homepage-v2.tsx` in logical order**
  1. Streamlined Header (4 core links, currency toggle, CTA).
  2. De-cluttered Emotional Hero Section (attacking deck ghosting, single input).
  3. The Brutal Pitch Deck Roaster (VC Boom interactive slide teardown).
  4. Canonical 4-Pillar Funding Matching Engine (Grants, Accelerators, VCs, Startup Peers).
  5. Winning Applications Resource Vault (Real YC & Grant winning answers).
  6. Turnkey Directory Submission Engine (Submitator clone with 100% guarantee).
  7. Central Unified Application & Reply Tracker (Everything in one place).
  8. Verified Founder Conviction Wall & Testimonials.
  9. Transparent Pricing Cards (Free Roast vs. ₹3,000 / $35 Pro Launch Pack).
  10. FAQs & Minimalist Footer.

- [ ] **Step 2: Run complete unit test suite**

Run: `node --test tests/homepage-v2/*.test.mjs`
Expected: ALL PASS (100%)

- [ ] **Step 3: Run core assessment regression suite**

Run: `pnpm run test:assessment`
Expected: ALL 87 PASS (100%)

- [ ] **Step 4: Run Next.js production build**

Run: `pnpm run build`
Expected: Exit code 0 with zero TypeScript or lint errors.

- [ ] **Step 5: Run visual capture script and update audit artifacts**

Run: `node scripts/capture-homepage-v2-docket.mjs`
Expected: Updated retina screenshots and video walkthrough saved to artifact directory.

- [ ] **Step 6: Genius Observer Judge Audit Sign-Off**

Verify all 4 rubrics exceed 95/100:
1. ICP Founder Emotional Resonance >= 95.
2. Institutional VC / Grant Thesis Rigor >= 95.
3. Design Engineering & Motion Taste >= 95.
4. Technical QA & Integration Integrity >= 95.

- [ ] **Step 7: Update `PRD.md` and append progress log in `progress.txt`**

Append timestamped completion entry to `progress.txt` and commit.

```bash
git add components/public/homepage-v2/ PRD.md progress.txt docs/
git commit -m "feat(v2): complete launch-ready elevation with 4 pillars, winning vault, and central tracker"
```

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-11-24-production-launch-and-rea-elevation.md`. Two execution options:

1. **Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration
2. **Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
