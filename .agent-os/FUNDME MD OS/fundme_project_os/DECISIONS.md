# Durable Decisions

Status: Canonical, append-only
Owner: Aakash Puri

New entries may supersede earlier decisions but must not silently rewrite them.

## 2026-07-23 — D-001: Production baseline

**Decision:** `main`, `origin/main`, the release tag, and Vercel Production at SHA `10409284c56f2b5dea968b9e4b727d420b96aaeb` are the accepted rollback baseline.

**Evidence:** Authenticated Git/Vercel inspection and HTTP 200 checks in the Step 0 evidence root.

**Consequence:** No branch, Preview, or newer-looking UI may replace Production truth without an approved release gate.

## 2026-07-23 — D-002: Active engineering line

**Decision:** The single active engineering worktree is `/Users/totem/Desktop/Projects/Fundme-Product-V1` on `product/v1-grill`, created from verified `origin/main`.

**Consequence:** The dirty Ponytail checkout, Clerk cutover, audit worktree, and Codex V1 worktree remain preserved and are not implementation sources.

## 2026-07-23 — D-003: Existing Codex V1 disposition

**Decision:** No unique commit on `codex/v1-grill-demo` is accepted wholesale. Domain/test ideas may be reviewed and rewritten under their bounded phase contracts; the unreviewed UI and route changes must not be cherry-picked.

**Consequence:** The branch and Preview are historical evidence, not active product truth.

## 2026-07-23 — D-004: Canonical documentation hierarchy

**Decision:** [CANONICAL_SOURCE_MAP.md](./CANONICAL_SOURCE_MAP.md) governs authority. Root `BRAIN.md` is supporting engineering memory, not product or deployment truth. Archived material cannot authorize work.

**Consequence:** Every implementation task must name one active phase contract and update only canonical state/decision documents when warranted.

## 2026-07-23 — D-005: Design gate

**Decision:** Approved Yasha/Figma desktop and mobile frames, tokens, palette, prototype behavior, and edge states control polished customer UI.

**Consequence:** No UI redesign or final Grill implementation before Phase 1A acceptance. Internal domain fixtures/harnesses remain allowed only in their later approved contracts.

## 2026-07-23 — D-006: Preview and release policy

**Decision:** Maintain at most one active V1 Preview from `product/v1-grill`; Production moves once after full release acceptance. Historical previews are not recovered by default.

**Consequence:** No Step 0 deployment, promotion, rollback, or deployment deletion.

## 2026-07-23 — D-007: Security debt isolation

**Decision:** The tracked service-role disclosure, tracked credential, open redirect, mock-success persistence, and disabled type gate are verified blockers. Step 0 records but does not fix them.

**Consequence:** Credential rotation and code cleanup require a separately approved security contract before live adapters or payment work.

## 2026-07-23 — D-008: Automatic Preview clarification

**Decision:** Clarify the D-006 phrase “No Step 0 deployment”: it prohibits manual and phase-approved deployment actions but does not claim that authorized Git pushes produce no deployment state. The first documentation push, commit `4588ba5`, automatically created ready Preview `dpl_BfXxsC7K3vBG68ySfATtEzcN1Qvi` through the existing Git integration. This entry supersedes only that ambiguous phrase; the remainder of D-006 stands.

**Consequence:** Automatic `product/v1-grill` branch builds are non-operative evidence until a later contract accepts one. Step 0 authorizes no manual deploy command, phase testing, external sharing, promotion, Production change, rollback, deletion, or deployment-setting change.

## 2026-07-23 — D-009: Engineering-owned UI baseline

**Decision:** Supersede D-005. FundMe engineering does not depend on Yasha, an external designer, Figma files, or frame approval. Visual authority follows verified Production design, implemented components/tokens, Aakash-supplied references, `UI_IMPLEMENTATION_CONTRACT.md`, and the supplied mentor interaction reference in that order. Aakash approved the Phase 1 functional Grill structure and email-only early access.

**Consequence:** `PHASE_1_UI_BASELINE_AND_FLOW.md` is authorized for immediate execution. Optional future design work may be evaluated through a new decision but cannot block this phase or silently override the accepted FundMe visual language.

## 2026-07-23 — D-010: Value before authentication

**Decision:** Supersede the mentor-first and inline-email portions of D-009 for the free assessment. Phase 1 is a compact commercial funnel: minimal founder/startup sources, truthful deterministic analysis, diagnosis and opportunity teaser, then configured Clerk Google authentication or an explicitly browser-local Preview-profile handoff. The free phase has no conversational mentor. A limited `/app/preview` workspace may expose only the saved local assessment, deterministic fixture matches, public Explore, and locked optimization actions.

**Consequence:** `/assessment/review` and `/assessment/mentor` are compatibility recovery routes, not primary product steps. Fixture opportunities must remain labelled Preview data; no live matching, Production persistence, payment, or fake Google identity is permitted. The supplied SERA interaction reference is reserved for a later optimization workspace contract.

## 2026-11-19 — D-011: Neon database provider

**Decision:** Aakash explicitly replaced Supabase with Neon during the approved concierge launch execution. Preserve Clerk authentication and the reviewed application, credit, billing and email invariants. Use native server-side PostgreSQL access and a dedicated restricted runtime login, with a separate migration owner. The execution sequence is in `docs/superpowers/plans/2026-11-19-neon-cutover.md`.

**Consequence:** Further Supabase dashboard/API changes and the production key cutover stop. Existing production is unchanged. The new Neon project and isolated staging branch are empty until reviewed migrations and acceptance complete. Historical Supabase-backed tests are evidence of prior behavior, not Neon acceptance. No existing data may be silently omitted, no paid upgrade is authorized, and the old exposed credential remains an unresolved retirement risk.

## 2026-11-24 — D-012: The Canonical 4-Pillar Funding Scope & Submitator-VC Boom Elevation

**Decision:** Unify FundMe's value proposition around its canonical 4-pillar funding matching engine:
1. **Niche Startup Peer Networks:** Sector-matched benchmark comparison and co-marketing (AI Agents, B2B SaaS, DeepTech, Fintech).
2. **Government Grants:** Non-dilutive capital schemes (Startup India SISFS ₹20L/₹50L, DST NIDHI PRAYAS, MeitY TIDE 2.0, BIRAC BIG).
3. **Top Accelerators:** Global elite cohorts (Y Combinator, Techstars, Peak XV Surge, Antler).
4. **Institutional Venture Capital:** Active seed-stage funds (Accel Atoms, Blume Ventures, 100X.VC, Speciale Invest).

Eliminate the generic and discredited "15 guaranteed investor meetings" copy. Position FundMe as an authentic solution attacking the founder's most painful failure mode: *"You spent weeks on your deck, then nobody opened it. Or worse—they ghosted after slide 3."* Pair the ruthless pitch deck grill (VC Boom pattern) with a turnkey multi-directory and grant submission engine (Submitator pattern), supported by a permanent live verification tracker and 100% money-back guarantee.

**Consequence:** All colored placeholder text initial badges (`AA`, `SI`, `BV`, `100X`) are retired in favor of authentic vector SVG marks. Launch a "Winning Applications Resource Vault" featuring real Y Combinator and grant applications to serve as the authentic benchmark standard for founder pitch scoring.

## 2026-11-24 — D-013: Production Integrations, De-Cluttered Visual Direction & Swarm Execution Standard

**Decision:** Productionize FundMe v2 with zero AI-slop buzzwords, pure visual hierarchy, and real backend integrations:
1. **Header & Hero De-Cluttering:** Replace the 11-item cluttered navbar with a clean 4-link navigation (`The Roast`, `Grants & Funds`, `Winning Vault`, `Pricing`). The hero features high-contrast typography, wide whitespace, subtle floating badges, and a single prominent input bar.
2. **Brevo Email Dispatch:** Wire Brevo SMTP v3 (`lib/email/brevo.ts`) for transactional intake confirmation, roast reports, filing dockets, and partner replies from `notifications@email.tryfundme.in` with SHA-256 idempotency.
3. **PostHog Telemetry:** Wire `lib/analytics/posthog.ts` for privacy-first conversion funnel tracking (`hero_submitted`, `roast_generated`, `pack_purchased`).
4. **Sonner Notification Protocol:** Strict single root `<Toaster />` in layout; all async flows use `toast.promise()` or stable `id` options to prevent dev double-invoking duplicates.
5. **Swarm Execution & Genius Observer Loop:** Work is executed across specialized swarm agents (`senior_product_engineer`, `senior_design_engineer`, `motion_author`, `winning_vault_author`, `verifier`) governed by a genius-level observer/judge agent (`genius_observer_judge`) operating in a continuous Ralph Loop until ICP founder, VC partner, design engineering, and QA rubrics pass with zero defects.

**Consequence:** No PR, commit, or task is closed without explicit verification and sign-off from the genius observer agent.

## 2026-11-26 — D-014: Launch Readiness, Root `/` Cutover, 43-Program Catalog, Submitator Dockets & Viral Scorecards

**Decision:** Promote the productionized concierge launch line (`cx/fundme-concierge-launch`) as the cutover candidate for `tryfundme.in`, replacing simulated client flows with verified Neon + API-backed pipelines:
1. **Root `/` Cutover:** `app/page.tsx` renders `HomepageV2` directly (with `/v2` preserved/synced), removing legacy placeholder landing copy.
2. **43-Record Verified Catalog & Niche Matching:** `lib/opportunities/official-inventory.json` expands to 43 audited records (`21 open`, `3 closed`, `19 unknown` at `2026-11-25`) covering `cloud_credits` perks (`aws-activate`, `google-cloud-startups`, `microsoft-for-startups`, `notion-startups`, `stripe-atlas-perks`), `directory` launch routes (`product-hunt`, `betalist`, `indie-hackers`, `f6s`, `saashub`, `wellfound`, `launching-next`, `microlaunch`), accelerators, grants (keeping SISFS explicitly `closed` while highlighting active grants like iDEX and Karnataka ELEVATE), and venture funds.
3. **Live PDF Roast & Unified Clerk Auth:** `/api/roast` parses real multi-slide PDFs (`pdf-parse` + balanced-paren extractor, <=10 MB) and URLs via Turnstile + Groq/Gemini synthesis; `/app/*` (except `/app/preview`) enforces Clerk auth fail-closed in middleware and `DashboardFrame`, retiring `DemoProvider.state.isAuthenticated` and fixture personas.
4. **Submitator Dockets, Inbound Replies & INR/USD Monetization:** Neon migrations `005` (`submission_batches`, `submission_dockets`, `partner_replies`, `flag_due_submission_batch_sla`) and `006` (`share_referral_conversions`, `record_share_referral_conversion`) power real batch filing, public `/proof/[docketId]` verification receipts, Brevo inbound reply matching (`/api/email/inbound-reply`), 48h SLA refund flagging (`/api/cron/billing`), and server-allowlisted ₹3,000 INR / $35 USD 15-submission launch pack checkout.
5. **Viral `next/og` Scorecards & Referral Credits:** `/share/[shareToken]/opengraph-image` generates dynamic `1200x630` PNG scorecards without PII leakage, paired with 1-click social sharing and `+1` referral credit attribution on assessment save.

**Consequence:** Legacy `30`-record / `2026-11-18` snapshot test assertions are reconciled to `2026-11-25` / `43`-record catalog truth without relaxing any security, BOLA/IDOR, billing, or fail-closed invariants. Live Vercel/DNS traffic cutover requires executing `docs/audits/launch-readiness-runbook.md` (production env vars, Neon migrations `001`–`006` as `fundme_migrator`, and live E2E smoke checks).


