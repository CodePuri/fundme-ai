# PRD: FundMe Production Launch & Multi-Agent Swarm Execution (Zero AI-Slop Standard)

## 1. Vision & Core Mandate
Transform FundMe Landing Page v2 (`/v2`) and underlying submission engines into a production-ready, launch-grade growth platform that:
1. Reverses the proven conversion mechanics of **VC Boom** (ruthless pitch deck grill & active investor matching) and **Submitator** (turnkey multi-directory/accelerator submission with docket proof and 100% money-back guarantee).
2. Restores FundMe's canonical **4-pillar funding matching scope**: (1) Niche Startup Peers, (2) Government Grants (SISFS ₹20L/₹50L, DST NIDHI, MeitY TIDE 2.0, BIRAC BIG), (3) Top Accelerators (YC, Techstars, Peak XV Surge), and (4) Institutional Venture Capital (Accel Atoms, Blume Ventures, 100X.VC, Speciale Invest).
3. Centralizes all filings and partner responses into a **Unified Application & Reply Tracker** (`/app/tracker`).
4. Features a viral **Winning Applications Resource Vault** showcasing authentic Y Combinator and grant applications (Airbnb, Dropbox, modern AI batch winners) as the true reference standard for grading.
5. De-clutters the hero section and fixes the top navbar into a clean 4-link navigation (`The Roast`, `Grants & Funds`, `Winning Vault`, `Pricing`).
6. Productionizes all flows with **Brevo transactional email** (`lib/email/brevo.ts`), **PostHog privacy telemetry** (`lib/analytics/posthog.ts`), and **Sonner toasts** (`ask-sonner` standard).

---

## 2. Swarm Multi-Agent Roles & Micro File Ownership

| Agent Name | Role | File Ownership & Scope | Deliverable |
| :--- | :--- | :--- | :--- |
| **`genius_observer_judge`** | Genius Observer & Judge | Read-only audit across all files, PRD, and progress | Enforces 4-rubric Ralph Loop gatekeeping (Founder conversion, VC thesis, Design taste, QA build) |
| **`senior_design_engineer`** | Senior Design Engineer | `components/public/homepage-v2/hero-section.tsx`, `homepage-v2.tsx`, `funding-pillars-matcher.tsx` | De-cluttered hero, 4-link navbar, authentic brand SVGs, typography hierarchy |
| **`senior_product_engineer`** | Senior Product Engineer | `lib/email/brevo.ts`, `app/api/roast/route.ts`, `app/api/applications/`, `lib/analytics/posthog.ts` | Brevo email dispatch, PostHog telemetry, unified application tracker API |
| **`winning_vault_author`** | Content & Growth Engineer | `components/public/homepage-v2/winning-applications-vault.tsx`, `winning-applications-data.ts` | Real YC/Grant winning applications, "Compare My Answer to YC Standard" widget |
| **`submitator_engine_author`** | Automation Engineer | `components/public/homepage-v2/submitator-engine.tsx`, `submitator-data.ts` | Turnkey 100+ directory submission flow, docket receipts, 100% money-back guarantee |
| **`motion_author`** | Motion & Toast Engineer | `components/public/homepage-v2/motion-primitives.ts`, Sonner toast wiring | Emil Kowalski physics (`EMIL_SPRINGS`), Sonner toast promises, idempotency |
| **`verifier`** | Staff QA Engineer | `tests/homepage-v2/`, Next.js build, Chrome CDP capture | Unit tests 100% pass, assessment suite 100% pass, build exit 0, retina screenshots |

---

## 3. The 4-Rubric Ralph Loop Gatekeeping Standard

No task or phase is marked complete until the **`genius_observer_judge`** signs off with 95+/100 across all 4 rubrics:

1. **Rubric 1: ICP Founder Emotional Resonance & Conversion (Target: >=95/100)**
   - Pain-point attack: Does the founder immediately think "This solves why VCs ghosted me"?
   - Zero AI-slop buzzwords (`autonomous capital`, `bespoke`, `holistic`, `synergy`, `cryptographic`).
2. **Rubric 2: Institutional VC / Grant Thesis Rigor (Target: >=95/100)**
   - 4-pillar data accuracy: SISFS ₹20L grant/₹50L debt, Surge $1M–$3M, Accel Atoms $250k–$500k, 100X.VC ₹1.25 Cr.
   - Real evaluation rubrics matching true investment committee discussions.
3. **Rubric 3: Design Engineering & Motion Taste (Target: >=95/100)**
   - Paul Bakaus Impeccable principles: calm rhythm, high contrast, wide whitespace.
   - Emil Kowalski motion physics: snappy springs (`EMIL_SPRINGS.pillSnap`, `gaugeSpring`).
   - Sonner toast standard (`ask-sonner`): single root `<Toaster />`, `richColors`, `toast.promise`, idempotency `id`s.
4. **Rubric 4: Technical Correctness & Integration Integrity (Target: >=95/100)**
   - Brevo v3 transactional email with SHA-256 idempotency key and 8s timeout.
   - PostHog privacy-safe scrubbed telemetry.
   - Application tracker syncing with `/app/tracker`.
   - 100% passing tests (`node --test`), 100% assessment tests (`test:assessment`), Next.js build exit code 0.

---

## 4. Micro Task Specifications

- **Task 1: REA Reverse-Engineering Blueprint & Teardown Analysis** [COMPLETED - `52434a7`]
- **Task 2: De-Clutter Hero & Clean Up Header/Navbar** (`senior_design_engineer` + `motion_author`)
- **Task 3: Canonical 4-Pillar Funding Matching Engine** (`senior_design_engineer` + `senior_product_engineer`)
- **Task 4: Winning Applications Resource Vault (Viral Growth Driver)** (`winning_vault_author`)
- **Task 5: Turnkey Submitator Clone Engine & 100% Guarantee Trust Architecture** (`submitator_engine_author`)
- **Task 6: Central Unified Application & Reply Tracker** (`senior_product_engineer`)
- **Task 7: Production Integrations (Brevo Transactional Email & PostHog Telemetry)** (`senior_product_engineer`)
- **Task 8: End-to-End Ralph Loop Verification & Master Direction Review** (`genius_observer_judge` + `verifier`) [CONCIERGE LAUNCH WAVE 3 COMPLETED - Polish, full test reconciliation, launch runbook (`docs/audits/launch-readiness-runbook.md`), and canonical state sync on `cx/fundme-concierge-launch`]
