# Supporting Engineering Memory

Status: Supporting incident and implementation memory. It is not product, deployment, design, or architecture truth.

The canonical authority order and active project state live in [CANONICAL_SOURCE_MAP.md](./.agent-os/FUNDME%20MD%20OS/fundme_project_os/CANONICAL_SOURCE_MAP.md) and [PROJECT_STATE.md](./.agent-os/FUNDME%20MD%20OS/fundme_project_os/PROJECT_STATE.md). Keep this file limited to reusable engineering lessons that do not duplicate or override those documents.

## 1. Architectural Decisions & Rationale
- **Next.js & Framer Motion:** The site heavily utilizes Framer Motion for scroll-based `SectionReveal` animations.

## 2. Critical Bugs & Root Causes
- **SEV-0 Blank UI (July 2026):** Users with `prefers-reduced-motion` enabled in their OS saw a completely blank beige page below the header.
  - **Root Cause:** A hydration mismatch. The `useSafeReducedMotion()` hook returned `false` on the server (SSR), baking `opacity: 0` into the initial HTML. On the client, it evaluated to `true`, which dynamically stripped the `whileInView` prop. Framer Motion crashed/skipped the transition, leaving the elements permanently at `opacity: 0`.
  - **Fix:** We disabled the hook from stripping animation props dynamically. We must use `duration: 0` transitions or `<MotionConfig reducedMotion="user">` for accessibility, rather than conditionally unmounting the animation props themselves.

## 3. Coding Conventions & Best Practices
- Prevent hydration bugs by ensuring SSR and initial Client render match perfectly.
- Avoid using `window` or OS media queries to dynamically alter the structural props of Framer Motion components (like `initial`, `animate`, `whileInView`) during the first hydration pass.

## 4. Canonical Repository Structure & Path Enforcement
- All FundMe code, worktrees, checkpoints, and engineering evidence must live under `/Users/totem/Desktop/Code/Fundme*`.
  - Canonical Repo: `/Users/totem/Desktop/Code/Fundme`
  - Active Worktrees: `/Users/totem/Desktop/Code/Fundme-worktrees/`
  - Historical Archives & Evidence: `/Users/totem/Desktop/Code/Fundme-archive/`
- Never create FundMe folders in `/Users/totem/Desktop/Projects` or elsewhere unless explicitly authorized.

## 5. REA Reverse-Engineering Engine & Runtime Invariants
- REA CLI (`morluto/rea`, located at `/Users/totem/Desktop/Code/Skills/rea`) requires Node.js v22.23.4+ or v24.22.1+ or >=26.12.1.
- In macOS Homebrew environments where Node 26 removes `stripTypeScriptTypes` transform mode, use keg-only Node 22 (`/opt/homebrew/opt/node@22/bin/node` v22.23.5) with `PATH="/opt/homebrew/opt/node@22/bin:$PATH"` to compile and execute REA commands.
- Used to statically and dynamically reverse-engineer VC Boom (`vcboom.com`) and Submitator (`submitator.com`) to extract 7-dimension rubrics, form automation schemas, and live proof pipelines.

## 6. Sonner Toast Architecture & Hydration Invariants
- **Mount Rule:** Exactly one `<Toaster />` mounted at the root (`layout.tsx`). Never mount per-page or conditionally to prevent duplicated toasts.
- **Async Flows:** Use `toast.promise(promise, { loading, success, error })` for asynchronous actions (pitch deck upload, instant roast evaluation, batch directory filing).
- **Idempotency:** When calling `toast()` outside promises, pass a stable `id` (e.g. `toast.loading("Analyzing...", { id: "deck-roast" })` then `toast.success("Complete", { id: "deck-roast" })`) to prevent React StrictMode dev double-invoke duplicates.
- **Styling Ladder:** Rely on defaults + `richColors` for clean green/red cues. Avoid excessive Tailwind `!important` classes; escalate to `toast.custom()` if custom layout is needed. Ensure `offset` and `mobileOffset` account for sticky footers.

## 7. Production Integrations (Brevo & PostHog)
- **Brevo Email Dispatch:** Handled via `lib/email/brevo.ts` using Brevo SMTP v3 (`https://api.brevo.com/v3/smtp/email`). Sender must be `notifications@email.tryfundme.in`. Always pass a deterministic SHA-256 idempotency key to prevent double billing or duplicated notifications.
- **PostHog Telemetry:** Handled via `lib/analytics/posthog.ts`. Privacy-first scrubbing via `scrubPostHogCapture` strips sensitive pitch deck contents, financial secrets, and founder credentials before transmitting to PostHog hosts.

## 8. Launch-Readiness Engineering Lessons (Nov 2026)
- **Next.js SSR Framer Motion Hydration Guard:** Never conditionally toggle or omit structural Framer Motion props (`initial`, `animate`, `whileInView`) based on client-only state (`prefers-reduced-motion`, `window.matchMedia`) during initial SSR/hydration, or elements baked at `opacity: 0` stay invisible. Mount `<MotionConfig reducedMotion="user">` in `MotionProvider` (`app/layout.tsx`), use `useSafeReducedMotion()` (`useMounted() && useReducedMotion()`) only to set `transition={{ duration: 0 }}`, and keep responsive layout fallbacks (like `SlideRewriteComparator` mobile `viewMode` sync) inside post-mount `useEffect`.
- **PL/pgSQL Scalar Variables vs. Unassigned `record`:** In conditional branches (`IF ... THEN SELECT ... INTO rec; END IF;`), accessing `rec.field` when the `IF` branch was skipped raises `record "rec" is not assigned yet` at runtime (caught in `005` `record_partner_reply` and fixed in `a3eacca`). Always declare typed scalar variables initialized to `NULL` (e.g., `v_docket_id uuid := NULL;`) when a `SELECT INTO` branch may not execute.
- **Neon RLS + `fundme_runtime` `SECURITY DEFINER` Pattern:** Application runtime connects strictly as the restricted pooled `fundme_runtime` role (`lib/db/server.ts`), while tables (`submission_batches`, `submission_dockets`, `partner_replies`, `share_referral_conversions`) enable fail-closed RLS with zero direct table access for `fundme_runtime`. All mutations and cross-row lookups run through `SECURITY DEFINER` functions with `SET search_path TO ''`, explicit owner/token checks, and `GRANT EXECUTE ... TO fundme_runtime` applied by `fundme_migrator`.
- **Clerk Key Prefix & Unconfigured Build Fallback:** Production/staging `middleware.ts` enforces fail-closed `503` on `/app/*` (except `/app/preview`) when `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (`pk_live_` / `pk_test_`) or `CLERK_SECRET_KEY` is absent, while `RouteClerkProvider` sets `<ClerkProvider dynamic={Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)}>` so local/CI builds without live Clerk credentials still compile and render public routes without crashing `useUser()` hooks.



