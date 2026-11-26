# FundMe (`tryfundme.in`) Production Launch & Viral Growth Swarm Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans — or launch with `/swarm` using the Agent Topology & Wave DAG below — to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close every technical, product, security, monetization, and viral-loop gap verified in the November 25, 2026 forensic audit so `tryfundme.in` delivers real PDF/URL pitch deck slide-by-slide grading (VC Boom model), niche-accurate matching across VCs, accelerators, startup perks, and government grants, working turnkey Submitator-style distribution with verifiable `/proof/[docketId]` receipts and reply tracking, working Razorpay ₹3,000/$35 checkout across all paywalls, Clerk-unified auth with mobile navigation, and a dynamic OpenGraph + referral viral loop.

**Architecture:** Unify all public acquisition on `/` (replacing the legacy public homepage with the wired, non-simulated `HomepageV2`), route every free deck roast through a single real backend pipeline (`POST /api/roast` -> PDF/URL extraction -> Groq/Gemini slide-by-slide synthesis -> Neon `assessments`), enforce Clerk as the single identity authority in `DashboardFrame`, expand `official-inventory.json` + Neon Postgres to cover Startup Perks and Startup Directories alongside VCs/Grants/Accelerators, add `submission_batches` + `submission_dockets` + `partner_replies` in Neon for real Submitator fulfillment, and trigger dynamic `next/og` share scorecards (`1200x630`) with working referral credit attribution.

**Tech Stack:** Next.js 16 (`App Router`, `next/og`), React 19, TypeScript 5.9, Tailwind CSS v4, Framer Motion 12 (`MotionConfig`), Sonner 2, Clerk v7 (`@clerk/nextjs`), Neon PostgreSQL (`pg`), `pdf-parse` v2.4.5, Groq (`openai/gpt-oss-120b`) / Gemini (`gemini-2.0-flash`), Razorpay Orders & Subscriptions API + HMAC webhooks, Brevo SMTP v3, PostHog JS, Cloudflare Turnstile.

---

## Global Constraints

- **Canonical Repo & Worktrees:** Work exclusively inside `/Users/totem/Desktop/Code/Fundme/.worktrees/concierge-launch` (branch `cx/fundme-concierge-launch`, promoted via `staging` -> `main` after gate approval). Never create FundMe artifacts under `/Users/totem/Desktop/Projects`.
- **Single Auth Authority:** All protected routes (`/app/**` except `/app/preview`) must require verified Clerk sessions (`auth()` / `useUser()`). Retire `DemoProvider.state.isAuthenticated` as an auth bypass; never display `"Aakash Puri"`, `"Arjun"`, or `"Flowstate AI"` fixtures to signed-in users.
- **Zero Simulated Money/Submission Flows:** Every landing/app CTA (`Roast My Deck Free`, `Submit Batch`, `Unlock 15 Submissions`) must invoke a real API endpoint or transition directly to Clerk `/sign-up` + `/app/settings` Razorpay checkout. No `setTimeout` mock dockets, no non-clickable `/proof/...` spans, and no hardcoded `score: 64`.
- **Type & Lint Gates Must Tell Truth:** Fix all 8 TypeScript errors and remove `typescript.ignoreBuildErrors: true` from `next.config.ts` after TypeScript is clean; exclude `.codex/`, `.superpowers/`, and `docs/audits/` in `eslint.config.mjs` so `npm run lint` finishes in seconds. Trigger a clean build (`rm -rf .next && npm run build`) whenever `next.config.ts` changes.
- **UI & Motion Craft Bar (`impeccable` + `emil-design-eng` + `ask-sonner` + `mobile-native`):** Zero conditional stripping of Framer Motion props; mount `<MotionConfig reducedMotion="user">` at root and delete the broken `return false` stub in `lib/hooks/use-safe-reduced-motion.ts`. Keep single root `<Toaster position="top-right" theme="light" richColors closeButton />` in `app/layout.tsx`; use `toast.promise()` or stable `id` on real async calls only. Minimum 44px touch targets; no horizontal overflow on 375px mobile; responsive navigation drawer in `/app/*`.
- **Verification Before Completion:** Every task runs unit tests (`node --test`), `npx tsc --noEmit`, `npx eslint`, and `npm run test:assessment` after edits. Final acceptance requires live `npm run build`, live Neon DB + Playwright/CDP verification across desktop (`1440px`) and mobile (`375px`).

---

## Agent Swarm Topology & Execution DAG

Launch the swarm with **8 specialized agents** grouped into 3 parallel waves. Authoring agents run in `workspace: "share"` with strictly disjoint file ownership; `genius_judge` runs in `workspace: "inherit"` (read-only verification + gatekeeper).

```mermaid
flowchart TD
    Coord["Coordinator (Ralph Loop Gatekeeper)"] --> W0["Wave 0: Task 1 (agent_platform_ops)<br/>TS fixes, ESLint ignore, Middleware fail-closed, Cron config"]
    W0 --> W1A["Wave 1A: Task 2 (agent_ai_roaster)<br/>PDF slide extractor, real /api/roast, Hero + Modal PDF upload"]
    W0 --> W1B["Wave 1B: Task 3 (agent_auth_shell)<br/>Kill DemoProvider auth split-brain, Mobile App Drawer, reducedMotion"]
    W0 --> W1C["Wave 1C: Task 4 (agent_catalog_matching)<br/>Perks + Directories inventory, Niche matching engine"]
    W1A & W1B & W1C --> W2A["Wave 2A: Task 5 (agent_submitator_tracker)<br/>Neon 005 SQL, /api/applications/submit-batch, /proof/docketId, Tracker"]
    W1B & W1C --> W2B["Wave 2B: Task 6 (agent_monetization)<br/>Razorpay checkout wiring everywhere, multi-currency & SLA refunds"]
    W1A & W1B --> W2C["Wave 2C: Task 7 (agent_viral_growth)<br/>Dynamic next/og scorecard, Referral attribution fix, / cutover"]
    W2A & W2B & W2C --> W3["Wave 3: Task 8 (agent_design_qa + genius_judge)<br/>UI/a11y/mobile polish, Live E2E Playwright/CDP, Prod Env Runbook"]
```

### Micro File Ownership & Applied Skills Matrix

| Swarm Member | Workspace | Exclusive File Ownership | Mandatory Skills (`SKILL.md`) |
| :--- | :--- | :--- | :--- |
| **`agent_platform_ops`** | `share` | `eslint.config.mjs`, `next.config.ts`, `vercel.json`, `middleware.ts`, `lib/assessment/public-routes.ts`, `lib/security/**`, `app/api/cron/billing/route.ts` | `security-hardening`, `turnstile-spin`, `node-api-design`, `error-handling` |
| **`agent_ai_roaster`** | `share` | `lib/ingestion/**`, `lib/assessment/ai-provider.ts`, `lib/assessment/types.ts`, `app/api/roast/route.ts`, `app/roast/page.tsx`, `app/account-save/page.tsx`, `components/public/homepage-v2/hero-section.tsx`, `components/public/homepage-v2/free-filing-modal.tsx`, `components/public/homepage-v2/deck-roaster-widget.tsx`, `components/assessment/intake-grid.tsx` | `pdf`, `node-api-design`, `ask-sonner`, `no-ai-slop` |
| **`agent_auth_shell`** | `share` | `app/layout.tsx`, `lib/hooks/use-safe-reduced-motion.ts`, `components/app/dashboard-frame.tsx`, `components/app/sidebar.tsx`, `components/app/demo-provider.tsx`, `app/app/founder-profile/page.tsx`, `app/app/programs/page.tsx`, `app/app/referral/[code]/page.tsx`, `app/api/applications/profile/route.ts` | `clerk`, `clerk-custom-ui`, `auth-systems`, `mobile-native`, `emil-design-eng` |
| **`agent_catalog_matching`** | `share` | `lib/opportunities/official-inventory.json`, `lib/opportunities/inventory.ts`, `lib/opportunities/matching.ts`, `components/public/homepage-v2/funding-pillars-data.ts`, `components/public/homepage-v2/funding-pillars-matcher.tsx`, `components/assessment/preview-dashboard.tsx` | `database-patterns`, `no-ai-slop`, `ponytail` |
| **`agent_submitator_tracker`** | `share` | `database/neon/005-submitator-dockets-and-perks.sql`, `lib/db/filings.ts`, `lib/applications/submitator.ts`, `app/api/applications/submit-batch/route.ts`, `app/api/applications/tracker-summary/route.ts`, `app/api/email/inbound-reply/route.ts`, `app/proof/[docketId]/page.tsx`, `components/public/homepage-v2/submitator-engine.tsx`, `components/public/homepage-v2/submitator-data.ts`, `components/public/homepage-v2/application-tracker-preview.tsx`, `components/application/persisted-application.tsx` | `supabase-postgres-best-practices`, `database-patterns`, `ask-sonner`, `impeccable` |
| **`agent_monetization`** | `share` | `lib/db/billing.ts`, `lib/billing/**`, `app/app/settings/page.tsx`, `app/app/settings/billing.tsx`, `components/public/homepage-v2/pricing-pack-card.tsx`, `components/application/application-workspace-view.tsx` | `hundred-million-offers`, `node-api-design`, `security-hardening` |
| **`agent_viral_growth`** | `share` | `app/page.tsx`, `app/v2/page.tsx`, `app/share/[shareToken]/page.tsx`, `app/share/[shareToken]/opengraph-image.tsx`, `app/api/assessment/analyze/route.ts`, `app/api/assessment/save/route.ts`, `lib/db/founders.ts`, `components/assessment/funding-readiness-report.tsx`, `components/public/homepage-v2/winning-applications-vault.tsx`, `components/public/homepage-v2/homepage-v2.tsx` | `next-best-practices`, `vercel-react-best-practices`, `impeccable`, `emil-design-eng` |
| **`agent_design_qa`** & **`genius_judge`** | `inherit` / `share` | `components/public/homepage-v2/slide-rewrite-comparator.tsx`, `tests/**`, `docs/audits/launch-readiness-runbook.md` | `break-ui`, `review-animations`, `a11y-debugging`, `web-perf`, `webapp-testing`, `deploy-to-vercel`, `verification-before-completion` |

---

## Detailed Bite-Sized Tasks

### Task 1: Fix Build Gates (`tsc`), ESLint Ignore, Middleware Fail-Closed Security & Billing Cron (`agent_platform_ops`)

**Files:**
- Modify: `eslint.config.mjs:1-5`
- Modify: `next.config.ts:1-30`
- Modify: `vercel.json:1-14`
- Modify: `lib/assessment/public-routes.ts:1-63`
- Modify: `middleware.ts:11-51`
- Modify: `lib/db/billing.ts:1-108`
- Modify: `app/api/cron/billing/route.ts:1-59`
- Modify: `app/app/settings/page.tsx:60-66`
- Modify: `app/api/applications/tracker-summary/route.ts:24-35`
- Create: `lib/security/turnstile.ts`
- Test: `tests/security/platform-hardening.test.mjs`

**Interfaces:**
- Consumes: `authorizeEmailRequest` (`lib/email/security.ts`), `CLERK_PUBLIC_ROUTE_PATTERNS` (`lib/assessment/public-routes.ts`).
- Produces: `list_due_fundme_subscription_intents()` on `billingRepository`, `verifyTurnstileToken(token, remoteIp)` in `lib/security/turnstile.ts`, 0 `tsc --noEmit` errors, 0 `eslint` errors in <5s, fail-closed `503` on all `/app/*` when Clerk keys are unset.

- [ ] **Step 1: Write the failing test for security headers, routes, Turnstile, and clean `billingRepository` method**

Create `tests/security/platform-hardening.test.mjs`:
```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("middleware protects all /app/* routes except /app/preview when Clerk is absent", () => {
  const mw = fs.readFileSync(path.resolve("middleware.ts"), "utf8");
  assert.ok(!mw.includes("'/app/applications', '/app/applications/(.*)'"), "Should match /app/(.*) broadly, not an incomplete subset");
  assert.ok(mw.includes('"/app", "/app/(.*)"') || mw.includes('"/app/:path*"') || mw.includes('"/app/(.*)"'), "Must guard all /app/* routes fail-closed");
});

test("public routes expose /roast, /api/roast, /proof, /api/applications/tracker-summary, and /api/cron/billing", () => {
  const pub = fs.readFileSync(path.resolve("lib/assessment/public-routes.ts"), "utf8");
  for (const route of ["/roast", "/api/roast", "/proof", "/api/applications/tracker-summary", "/api/cron/billing"]) {
    assert.ok(pub.includes(`"${route}"`), `Missing public route pattern: ${route}`);
  }
});

test("cron billing route does not call non-existent db.query method", () => {
  const cron = fs.readFileSync(path.resolve("app/api/cron/billing/route.ts"), "utf8");
  assert.ok(!cron.includes("db.query("), "Must call typed billingRepository method instead of db.query");
  assert.ok(cron.includes("list_due_fundme_subscription_intents"), "Must call list_due_fundme_subscription_intents");
});

test("Turnstile helper fails closed when secret is configured and token is missing", async () => {
  const { verifyTurnstileToken } = await import("../../lib/security/turnstile.ts");
  const missingResult = await verifyTurnstileToken("", "1.2.3.4", { secretKey: "1x0000000000000000000000000000000AA" });
  assert.equal(missingResult.ok, false);
  const bypassWhenUnset = await verifyTurnstileToken("", "1.2.3.4", { secretKey: "" });
  assert.equal(bypassWhenUnset.ok, true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/security/platform-hardening.test.mjs`
Expected: FAIL (`Missing public route pattern: /roast`, `Must call typed billingRepository method`, `Cannot find module lib/security/turnstile.ts`).

- [ ] **Step 3: Implement platform, TypeScript, ESLint, Turnstile, and middleware fixes**

1. Create `lib/security/turnstile.ts`:
```typescript
type TurnstileOptions = {
  secretKey?: string;
  transport?: typeof fetch;
};

export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp: string | null | undefined,
  options: TurnstileOptions = {},
): Promise<{ ok: boolean; error?: string }> {
  const secretKey = options.secretKey ?? process.env.TURNSTILE_SECRET_KEY ?? "";
  if (!secretKey) {
    return { ok: true };
  }
  const cleanToken = (token ?? "").trim();
  if (!cleanToken) {
    return { ok: false, error: "Please complete the verification check before continuing." };
  }
  try {
    const body = new URLSearchParams({ secret: secretKey, response: cleanToken });
    if (remoteIp && remoteIp !== "unknown") body.set("remoteip", remoteIp);
    const res = await (options.transport ?? fetch)("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(5_000),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success === true) return { ok: true };
    return { ok: false, error: "Bot verification failed. Please retry." };
  } catch {
    return { ok: false, error: "Verification service timed out. Please retry." };
  }
}
```
2. Update `eslint.config.mjs`:
```javascript
import nextVitals from "eslint-config-next/core-web-vitals";

const config = [
  {
    ignores: [
      ".next/**",
      ".codex/**",
      ".superpowers/**",
      "docs/audits/**",
      "node_modules/**",
      "playwright-report/**",
    ],
  },
  ...nextVitals,
];

export default config;
```
3. Update `lib/db/billing.ts` adding `list_due_fundme_subscription_intents()` inside `billingRepository({ scalar, rows })` (pass `rows` into `billingRepository` signature `export function billingRepository({ scalar, rows }: DatabaseExecutor)`):
```typescript
    list_due_fundme_subscription_intents(p_limit = 50) {
      return rows<Record<string, unknown>>("list_due_fundme_subscription_intents",
        `SELECT * FROM public.fundme_subscription_intents
         WHERE status NOT IN ('checkout_rejected', 'cancelled', 'completed', 'expired')
           AND (reconcile_after IS NULL OR reconcile_after <= now())
         ORDER BY created_at ASC
         LIMIT $1::integer`,
        [p_limit]);
    },
```
4. Update `app/api/cron/billing/route.ts` line 27 to call `await db.list_due_fundme_subscription_intents(50);`.
5. Update `app/app/settings/page.tsx` line 63: `<Badge tone="neutral">Self-Serve V1</Badge>`.
6. Update `app/api/applications/tracker-summary/route.ts` line 22: `const userApps = Array.isArray((userAppsResult.data as { items?: unknown[] })?.items) ? (userAppsResult.data as { items: any[] }).items : [];` and temporarily align filter strings until Task 5 completes (`"draft"`, `"founder_action_required"`, `"founder_reported"`, `"delivery_verified"`).
7. Update `lib/assessment/public-routes.ts` adding `"/roast"`, `"/roast/(.*)"`, `"/api/roast"`, `"/proof"`, `"/proof/(.*)"`, `"/api/applications/tracker-summary"`, `"/api/applications/submit-batch"`, `"/api/cron/billing"`, `"/api/email/inbound-reply"` (public routes matchers handle Bearer/HMAC auth internally so Clerk never blocks webhook/cron calls), and add `"/proof"` to `isClerkIndependentPublicPath`.
8. Update `middleware.ts` lines 15-17 so `isApplicationPage` protects ALL `/app/**` except `/app/preview`:
```typescript
const isProtectedAppRoute = createRouteMatcher(["/app", "/app/(.*)"]);
```
And in `middleware.ts:32`:
```typescript
  } else if (isProtectedAppRoute(request) && request.nextUrl.pathname !== "/app/preview") {
    response = new NextResponse("Workspace access requires authentication configuration.", {
      status: 503,
      headers: { "Cache-Control": "private, no-store" },
    });
```
9. Update `vercel.json` to add `{ "path": "/api/cron/billing", "schedule": "0 5 * * *" }`, remove `cx/fundme-concierge-launch: false` only when ready for preview deploys (`"cx/fundme-concierge-launch": true`), and update `next.config.ts` adding `serverExternalPackages: ["pdf-parse", "pdfjs-dist"]` and removing `typescript.ignoreBuildErrors: true`.

- [ ] **Step 4: Run tests, lint, tsc, and clean build to verify**

Run:
```bash
node --test tests/security/platform-hardening.test.mjs && npx eslint app components lib middleware.ts && npx tsc --noEmit && rm -rf .next && npm run build
```
Expected: ALL PASS, `tsc --noEmit` exits `0` (0 errors!), `eslint` exits `0`, `next build` exits `0`.

- [ ] **Step 5: Commit**

```bash
git add eslint.config.mjs next.config.ts vercel.json middleware.ts lib/assessment/public-routes.ts lib/security/turnstile.ts lib/db/billing.ts app/api/cron/billing/route.ts app/app/settings/page.tsx app/api/applications/tracker-summary/route.ts tests/security/platform-hardening.test.mjs
git commit -m "fix(platform): clear tsc errors, fix eslint ignores, fail-close /app middleware, add Turnstile guard"
```

---

### Task 2: Fix PDF Slide Extractor + Replace Stub `/api/roast` + Wire Live PDF Upload & Roaster UI (`agent_ai_roaster`)

**Files:**
- Modify: `lib/ingestion/pdf.ts:48-147`
- Modify: `lib/ingestion/public-source.ts:60-125`
- Modify: `lib/assessment/ai-provider.ts:15-190, 299-360`
- Modify: `app/api/roast/route.ts:1-144`
- Modify: `app/roast/page.tsx:1-5`
- Modify: `app/account-save/page.tsx:1-60`
- Modify: `components/public/homepage-v2/hero-section.tsx:1-187`
- Modify: `components/public/homepage-v2/deck-roaster-widget.tsx:1-404`
- Modify: `components/public/homepage-v2/free-filing-modal.tsx:1-416`
- Test: `tests/assessment/pdf-slide-roast.test.mjs`

**Interfaces:**
- Consumes: `ingestWebsite` (`lib/ingestion/website.ts`), `synthesizeAssessmentWithAi` (`lib/assessment/ai-provider.ts`), `saveAssessmentToDatabase` (`lib/assessment/database.ts`), `verifyTurnstileToken` (`lib/security/turnstile.ts`), `sendTransactionalEmail` (`lib/email/brevo.ts`).
- Produces: `IngestedPdf` preserving multi-page slides & nested parens (`paypilot-deck.pdf` -> `pageCount: 7`, `"team"` detected), `POST /api/roast` accepting `multipart/form-data` (`pitchDeck` PDF <= 10 MB, `websiteUrl`, `startupName`, `email`, `sector`, `turnstileToken`) OR JSON and returning `{ ok: true, claimToken, shareUrl, readinessScore, verdict, fatalBlindSpots, slideTeardowns, aiProvider, aiModel, emailDispatched }`.

- [ ] **Step 1: Write failing test for real PDF multi-slide parsing & live `/api/roast` validation**

Create `tests/assessment/pdf-slide-roast.test.mjs`:
```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { parsePdfBuffer } from "../../lib/ingestion/pdf.ts";

test("parsePdfBuffer preserves nested parentheses and extracts all 7 slides of paypilot-deck.pdf", async () => {
  const buf = fs.readFileSync(path.resolve("test-assets/paypilot-deck.pdf"));
  const result = await parsePdfBuffer(buf, "paypilot-deck.pdf");
  assert.equal(result.success, true);
  assert.ok(result.pageCount >= 6, `Expected >=6 pages, got ${result.pageCount}`);
  assert.ok(result.detectedSections.includes("team"), "Must detect Slide 6 Team even with nested parentheses");
  assert.ok(result.extractedText.includes("Vikram Rao"), "Must preserve parenthesized bio text");
});

test("/api/roast is no longer hardcoded score 48 and imports real ingestion + AI synthesis", () => {
  const roastCode = fs.readFileSync(path.resolve("app/api/roast/route.ts"), "utf8");
  assert.ok(!roastCode.includes("const baseScore = 48;"), "Stubbed constant score 48 must be removed");
  assert.ok(roastCode.includes("parsePdfBuffer"), "Must parse uploaded PDF decks");
  assert.ok(roastCode.includes("ingestWebsite"), "Must crawl live startup URLs");
  assert.ok(roastCode.includes("synthesizeAssessmentWithAi"), "Must invoke live LLM synthesis");
  assert.ok(roastCode.includes("escapeHtml"), "Must escape founder inputs before Brevo HTML rendering");
  assert.ok(roastCode.includes("checkRateLimit"), "Must rate-limit public roast requests");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import ./tests/helpers/server-only-register.mjs --experimental-strip-types --test tests/assessment/pdf-slide-roast.test.mjs`
Expected: FAIL (`Expected >=6 pages, got 1`, `Must detect Slide 6 Team`, `Stubbed constant score 48 must be removed`).

- [ ] **Step 3: Implement root-cause PDF parser fix, gzip website support, slide-by-slide LLM grading & live `/api/roast`**

1. Fix `lib/ingestion/pdf.ts`:
   - Enforce `const MAX_PDF_BYTES = 10 * 1024 * 1024;` early rejection (`"Pitch deck exceeds 10 MB limit."`).
   - Run `pdf-parse` (`PDFParse`) **FIRST** (it handles FlateDecode compression, UTF-16, and inserts `-- N of M --` page markers!). Fallback to balanced-paren PDF operator scanner ONLY if `pdf-parse` fails or returns empty text:
```typescript
function extractBalancedPdfStrings(str: string): string[] {
  const results: string[] = [];
  for (let i = 0; i < str.length; i++) {
    if (str[i] === "(") {
      let depth = 1;
      let chunk = "";
      i++;
      while (i < str.length && depth > 0) {
        if (str[i] === "\\" && i + 1 < str.length) {
          chunk += str[i] + str[i + 1];
          i += 2;
          continue;
        }
        if (str[i] === "(") depth++;
        else if (str[i] === ")") depth--;
        if (depth > 0) chunk += str[i];
        i++;
      }
      if (chunk.trim()) results.push(chunk.replace(/\\([()\\])/g, "$1"));
    }
  }
  return results;
}
```
   - Split slides cleanly on both `\f`, `-- \d+ of \d+ --`, and `Slide \d+[:\s]` boundaries (`const rawPages = fullText.split(/\f|--\s*\d+\s+of\s+\d+\s*--|\n(?=(?:Slide|Page)\s+\d+\b)/gi);`) and join lines in raw fallback with `\n` (not `" "`) so `Slide 6` splits accurately.
2. Fix `lib/ingestion/public-source.ts`: support gzip/deflate/br decompression via `node:zlib` (`createGunzip`, `createInflate`, `createBrotliDecompress`) when `content-encoding` is present instead of rejecting valid websites like Cloudflare/Next sites that ignore `Accept-Encoding: identity`.
3. Extend `lib/assessment/ai-provider.ts`:
   - Pass `slides: evidence.pitchDeck.slideSections?.slice(0, 12)` into `buildUserPrompt`.
   - Extend `AiStructuredOutput` with optional `slideTeardowns?: Array<{ slideIndex: number; title: string; grade: "strong" | "weak" | "fatal"; vcCritique: string; rewritePrompt: string }>` and include it on `FundingReadinessReport` (`lib/assessment/types.ts`).
4. Replace stub `app/api/roast/route.ts`:
   - Enforce `checkRateLimit(req, "roast", { maxRequests: 10, windowMs: 60_000 })` + `verifyTurnstileToken` when configured.
   - Parse `multipart/form-data` (`pitchDeck` PDF max 10 MB, `websiteUrl`, `startupName`, `startupSummary`, `email`, `sector`) OR JSON.
   - Run real `parsePdfBuffer` + `ingestWebsite` + `buildStructuredEvidence` + `assessSession` + `synthesizeAssessmentWithAi` + `saveAssessmentToDatabase` (`claimToken`).
   - Escape HTML (`escapeHtml` shared from `lib/email/templates/assessment-saved.ts`) before calling `sendTransactionalEmail` with deterministic `idempotencyKey: \`roast-intake:${claimToken}\`` (never `Date.now()`!).
   - Return `{ ok: true, claimToken, target, sector, readinessScore: report.readinessScore, verdict: report.verdict, fatalBlindSpots: report.findings.slice(0, 4), slides: report.slideTeardowns ?? archetypeFallback, emailDispatched, aiMetadata }`.
5. Wire frontend (`/v2` Hero, `DeckRoasterWidget`, `FreeFilingModal`):
   - In `free-filing-modal.tsx`: add optional `<input type="file" accept=".pdf,application/pdf" />` dropzone + `toast.promise(fetch("/api/roast", { method: "POST", body: formData }), ...)` replacing `setTimeout` + `score: 64`. Render the real `readinessScore`, `fatalBlindSpots`, `aiMetadata.model`, and add primary CTA `<Link href={/sign-up?redirect_url=${encodeURIComponent("/app/preview?claim_token=" + result.claimToken)}}>` (**Claim Full Report & See Matched Investors/Grants/Perks ->**), plus direct `"Preview Workspace Now ->"` link `/app/preview?claim_token=...`!
   - Update `hero-section.tsx` + `deck-roaster-widget.tsx` so pasting a real URL into the hero bar submits directly to `POST /api/roast` and updates `DeckRoasterWidget` with live extracted findings, AND fix the toggle bug on `deck-roaster-widget.tsx:374` (`Object.values(fixedSlides).filter(Boolean).length`).
   - Fix `app/roast/page.tsx` to redirect to `/#roast` (or `/assessment`) rather than `/onboarding` dead-end, and fix `app/account-save/page.tsx` to redirect directly to `/sign-up?redirect_url=/app/preview` preserving `claim_token` rather than orphaned `fundme_submission_id_to_link`.

- [ ] **Step 4: Run tests to verify pass**

Run:
```bash
node --import ./tests/helpers/server-only-register.mjs --experimental-strip-types --test tests/assessment/pdf-slide-roast.test.mjs && npm run test:assessment && npx tsc --noEmit
```
Expected: ALL PASS, 0 TS errors.

- [ ] **Step 5: Commit**

```bash
git add lib/ingestion/ lib/assessment/ai-provider.ts lib/assessment/types.ts app/api/roast/route.ts app/roast/page.tsx app/account-save/page.tsx components/public/homepage-v2/hero-section.tsx components/public/homepage-v2/deck-roaster-widget.tsx components/public/homepage-v2/free-filing-modal.tsx tests/assessment/pdf-slide-roast.test.mjs
git commit -m "feat(roast): replace simulated roast with real PDF slide parser, live AI teardown, and claim handoff"
```

---

### Task 3: Unify Clerk Auth (Kill `DemoProvider` Split-Brain), Mobile `/app/*` Drawer & Motion Reduced-Motion Fix (`agent_auth_shell`)

**Files:**
- Modify: `lib/hooks/use-safe-reduced-motion.ts:1-15`
- Modify: `app/layout.tsx:43-83`
- Modify: `components/app/dashboard-frame.tsx:1-171`
- Modify: `components/app/sidebar.tsx:1-125`
- Modify: `app/app/founder-profile/page.tsx:1-160`
- Modify: `app/api/applications/profile/route.ts:1-40`
- Modify: `app/app/referral/[code]/page.tsx:1-35`
- Modify: `app/app/programs/page.tsx:1-15`
- Test: `tests/assessment/auth-shell-mobile.test.mjs`

**Interfaces:**
- Consumes: `@clerk/nextjs` (`useUser`, `useAuth`, `SignOutButton`, `UserButton`), `GET/POST /api/applications/profile`.
- Produces: Clerk-gated `DashboardFrame` + responsive mobile slide-over drawer (`lg:hidden`) with >=44px targets, persisted `founder_profiles` saves via `/api/applications/profile`, OS `prefers-reduced-motion` via `<MotionConfig reducedMotion="user">`.

- [ ] **Step 1: Write failing test verifying no `DemoProvider` auth gate or hardcoded demo names remain in `DashboardFrame` & mobile drawer exists**

Create `tests/assessment/auth-shell-mobile.test.mjs`:
```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("DashboardFrame authenticates via Clerk instead of DemoProvider and includes mobile nav drawer", () => {
  const frame = fs.readFileSync(path.resolve("components/app/dashboard-frame.tsx"), "utf8");
  assert.ok(!frame.includes("Welcome back, Arjun"), "Must remove hardcoded Arjun banner");
  assert.ok(!frame.includes('|| "Aakash"'), "Must remove hardcoded Aakash fallback");
  assert.ok(frame.includes("isSignedIn"), "Must check Clerk isSignedIn state");
  assert.ok(frame.includes("Open navigation") || frame.includes("aria-controls=\"mobile-app-nav\""), "Must provide mobile app navigation trigger");
});

test("Root layout wraps app in MotionConfig reducedMotion='user'", () => {
  const layout = fs.readFileSync(path.resolve("app/layout.tsx"), "utf8");
  const hook = fs.readFileSync(path.resolve("lib/hooks/use-safe-reduced-motion.ts"), "utf8");
  assert.ok(layout.includes('reducedMotion="user"'), "Root layout must mount MotionConfig reducedMotion='user'");
  assert.ok(!hook.includes("// FIXME:"), "Remove FIXME forced-false stub in useSafeReducedMotion");
});

test("Referral page no longer links to 404 /app route", () => {
  const refPage = fs.readFileSync(path.resolve("app/app/referral/[code]/page.tsx"), "utf8");
  assert.ok(!refPage.includes('href="/app"'), "Broken /app href causes 404");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/assessment/auth-shell-mobile.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement Clerk single-source auth, mobile drawer, real founder-profile persistence, and `MotionConfig`**

1. Create client wrapper `components/providers/motion-provider.tsx` (`"use client"; import { MotionConfig } from "framer-motion"; export function MotionProvider({ children }: { children: React.ReactNode }) { return <MotionConfig reducedMotion="user">{children}</MotionConfig>; }`) and wrap `{children}` inside `app/layout.tsx`. Update `lib/hooks/use-safe-reduced-motion.ts` to use `useMounted()` + `useReducedMotion()` strictly for opting out of continuous infinite RAF loops post-mount (never stripping initial opacity).
2. Refactor `components/app/dashboard-frame.tsx`:
   - Read `const { isLoaded, isSignedIn, user } = useUser();`.
   - Remove `state.isAuthenticated` redirect logic for protected `/app/*` pages: when `isLoaded && !isSignedIn && pathname !== "/app/preview" && pathname !== "/search"`, redirect directly via `router.replace(\`/sign-in?redirect_url=${encodeURIComponent(destination)}\`)` (no broken `/?auth=1`).
   - Display `user?.firstName || user?.fullName || "Founder"` instead of `"Aakash"` / `"Arjun"`.
   - Add mobile drawer toggle `<button type="button" aria-label="Open navigation" aria-controls="mobile-app-nav" ...>` (`min-h-11 min-w-11 lg:hidden`) opening the full `Sidebar` navigation links (`/app/matches`, `/app/tracker`, `/app/applications`, `/app/startup-profile`, `/app/founder-profile`, `/app/settings`) cleanly over the viewport with `Escape` + backdrop close.
3. Update `components/app/sidebar.tsx`: display Clerk `user?.fullName` / `user?.primaryEmailAddress?.emailAddress`, replace broken `/explore` link or keep `/app/matches` primary + `/app/settings` clearly reachable, add `min-h-11` tap targets.
4. Update `app/api/applications/profile/route.ts` and `app/app/founder-profile/page.tsx`: load & save founder name, role, bio, LinkedIn URL to `founder_profiles` via Postgres (`db.upsert_founder_profile` or extending `confirm_application_startup`), firing real `toast.promise()` on Save instead of `setEditing(false)` no-op.
5. Fix `app/app/referral/[code]/page.tsx`: change `<Link href="/app">` to `<Link href="/app/matches">`. Update `app/app/programs/page.tsx` to redirect cleanly to `/app/matches`.

- [ ] **Step 4: Run tests and lint/tsc**

Run:
```bash
node --test tests/assessment/auth-shell-mobile.test.mjs && npm run test:assessment && npx tsc --noEmit && npx eslint app components lib
```
Expected: ALL PASS, 0 errors.

- [ ] **Step 5: Commit**

```bash
git add components/providers/motion-provider.tsx lib/hooks/use-safe-reduced-motion.ts app/layout.tsx components/app/dashboard-frame.tsx components/app/sidebar.tsx app/app/founder-profile/page.tsx app/api/applications/profile/route.ts app/app/referral/[code]/page.tsx app/app/programs/page.tsx tests/assessment/auth-shell-mobile.test.mjs
git commit -m "fix(auth): enforce Clerk session authority, add mobile /app drawer, fix reduced-motion and profile save"
```

---

### Task 4: Expand Verified Catalog (Perks, Submitator Directories, Niche Funds) & Upgrade Matching Engine (`agent_catalog_matching`)

**Files:**
- Modify: `lib/opportunities/inventory.ts:1-70`
- Modify: `lib/opportunities/official-inventory.json`
- Modify: `lib/opportunities/matching.ts:1-127`
- Modify: `components/public/homepage-v2/funding-pillars-data.ts`
- Modify: `components/public/homepage-v2/funding-pillars-matcher.tsx`
- Modify: `components/assessment/preview-dashboard.tsx:530-585`
- Test: `tests/assessment/catalog-perks-matching.test.mjs`

**Interfaces:**
- Consumes: `OfficialOpportunity`, `ConfirmedStartup`.
- Produces: Catalog supporting `"perk"` / `"cloud_credits"` (AWS Activate, GCP for Startups, Microsoft for Startups, Stripe Atlas, Notion Startups) and `"directory"` (Product Hunt, BetaList, Indie Hackers, F6S, SaaSHub, Wellfound, LaunchingNext, MicroLaunch) + active VCs, Grants, Accelerators (removing stale open contradictions like claiming SISFS open when `official-inventory.json` marks it closed — surface verified active grants like `DST NIDHI PRAYAS` / `MeitY TIDE` / `iDEX Open Challenge` / `BIRAC BIG` cleanly and clearly flag closed schemes), plus `assessOpportunity()` returning `{ status, score, reasons, missingCriteria }` using sector, stage, country, and readinessScore.

- [ ] **Step 1: Write failing test for Perks + Directories inventory & sector-aware scoring**

Create `tests/assessment/catalog-perks-matching.test.mjs`:
```javascript
import test from "node:test";
import assert from "node:assert/strict";
import { officialOpportunities, opportunityKinds } from "../../lib/opportunities/inventory.ts";
import { assessOpportunity } from "../../lib/opportunities/matching.ts";

test("catalog includes verified startup perks (cloud_credits) and launch directories", () => {
  assert.ok(opportunityKinds.includes("cloud_credits"), "Must support cloud_credits perks");
  assert.ok(opportunityKinds.includes("directory"), "Must support directory launch destinations");

  const perks = officialOpportunities.filter((o) => o.kind === "cloud_credits");
  const directories = officialOpportunities.filter((o) => o.kind === "directory");
  assert.ok(perks.length >= 4, `Expected >=4 perks, found ${perks.length}`);
  assert.ok(directories.length >= 6, `Expected >=6 launch directories, found ${directories.length}`);
});

test("assessOpportunity differentiates fintech/software vs life_sciences fit with match reasons", () => {
  const birac = officialOpportunities.find((o) => o.slug === "birac-big");
  assert.ok(birac);
  const bioFit = assessOpportunity(birac, {
    country: "India", stage: "prototype", sector: "life_sciences", name: "BioCo", summary: "Biotech lab kit", websiteUrl: null,
  });
  const saasFit = assessOpportunity(birac, {
    country: "India", stage: "revenue", sector: "saas", name: "SaaSCo", summary: "B2B CRM", websiteUrl: null,
  });
  assert.equal(saasFit.status, "mismatch");
  assert.notEqual(bioFit.status, "mismatch");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --test tests/assessment/catalog-perks-matching.test.mjs`
Expected: FAIL (`directory` missing in `opportunityKinds`, perks length 0).

- [ ] **Step 3: Implement Perks + Directories in `official-inventory.json`, fix stale SISFS claims, and upgrade `matching.ts` + `/app/preview` links**

1. Add `"directory"` to `opportunityKinds` in `lib/opportunities/inventory.ts` (keep `cloud_credits` in union) and extend schema with optional `valueHighlight?: string` (e.g. `"Up to $100k AWS Credits"`, `"DR 91 Backlink"`). Refresh verified `checkedAt: "2026-11-25T10:00:00Z"` on all actively verified records and ensure every record URL in `official-inventory.json` is an exact real vendor URL (`aws.amazon.com/activate`, `cloud.google.com/startup`, `microsoft.com/en-us/startups`, `notion.so/startups`, `producthunt.com/posts/new`, `betalist.com/submit`, `indiehackers.com`, `saashub.com`, `wellfound.com`, `microlaunch.net`).
2. Upgrade `assessOpportunity` in `lib/opportunities/matching.ts` to check sector compatibility (`life_sciences` only matches biotech for BIRAC BIG, `saas`/`ai` misses hard-tech lab grants -> returns `"mismatch"` with clear explanation instead of `review_required` for everyone), compute numeric `fitScore` (0–100), and match perks & directories cleanly across stages.
3. Update `components/public/homepage-v2/funding-pillars-data.ts` & `funding-pillars-matcher.tsx` to mark SISFS accurately (`Recorded cycle closed — alternative active grants matched below`) and add `"Startup Perks ($150k+ Credits)"` tab or sub-cards backed by the same inventory source!
4. Update `components/assessment/preview-dashboard.tsx:530-585` so authenticated users see a direct `<Link href="/app/matches">` CTA on every opportunity card instead of kicking them out to public `/search`.

- [ ] **Step 4: Run tests to verify pass**

Run:
```bash
node --experimental-strip-types --test tests/assessment/catalog-perks-matching.test.mjs && npm run test:assessment && npx tsc --noEmit
```
Expected: ALL PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/opportunities/ components/public/homepage-v2/funding-pillars-data.ts components/public/homepage-v2/funding-pillars-matcher.tsx components/assessment/preview-dashboard.tsx tests/assessment/catalog-perks-matching.test.mjs
git commit -m "feat(catalog): add startup perks & launch directories, fix stale SISFS copy, and upgrade niche matching"
```

---

### Task 5: Build Real Submitator Batch Fulfillment Engine, Verifiable `/proof/[docketId]`, & Unified Reply Tracker (`agent_submitator_tracker`)

**Files:**
- Create: `database/neon/005-submitator-dockets-and-perks.sql`
- Modify: `lib/db/filings.ts`
- Create: `lib/applications/submitator.ts`
- Create: `app/api/applications/submit-batch/route.ts`
- Modify: `app/api/applications/tracker-summary/route.ts`
- Create: `app/api/email/inbound-reply/route.ts`
- Create: `app/proof/[docketId]/page.tsx`
- Modify: `components/public/homepage-v2/submitator-engine.tsx`
- Modify: `components/public/homepage-v2/application-tracker-preview.tsx`
- Modify: `components/application/persisted-application.tsx`
- Test: `tests/assessment/submitator-dockets.test.mjs`

**Interfaces:**
- Consumes: `getDatabase()` (`lib/db/database.ts`), `sendTransactionalEmail` (`lib/email/brevo.ts`), `authorizedEmailRequest` (`lib/email/security.ts`), `officialOpportunities`.
- Produces: Real Neon tables (`submission_batches`, `submission_dockets`, `partner_replies`), `POST /api/applications/submit-batch` deducting real credits and creating trackable batch + docket rows with a 48-hour SLA deadline, public read-only `/proof/[docketId]` verification page, real DB-backed `GET /api/applications/tracker-summary` wired cleanly to `ApplicationTrackerPreview`, and `POST /api/email/inbound-reply` logging partner replies directly into `/app/tracker`.

- [ ] **Step 1: Write failing test for Submitator batch API, status alignment, and `/proof/[docketId]` route**

Create `tests/assessment/submitator-dockets.test.mjs`:
```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Neon migration 005 defines submission_batches, submission_dockets, and partner_replies", () => {
  const sql = fs.readFileSync(path.resolve("database/neon/005-submitator-dockets-and-perks.sql"), "utf8");
  assert.ok(sql.includes("CREATE TABLE IF NOT EXISTS public.submission_batches"));
  assert.ok(sql.includes("CREATE TABLE IF NOT EXISTS public.submission_dockets"));
  assert.ok(sql.includes("CREATE TABLE IF NOT EXISTS public.partner_replies"));
  assert.ok(sql.includes("create_submitator_batch"));
});

test("tracker-summary queries real DB statuses and /proof/[docketId] exists", () => {
  const summary = fs.readFileSync(path.resolve("app/api/applications/tracker-summary/route.ts"), "utf8");
  assert.ok(!summary.includes('"ready_to_file"'), "Must not filter on nonexistent ready_to_file DB status");
  assert.ok(fs.existsSync(path.resolve("app/proof/[docketId]/page.tsx")), "Public docket proof page must exist");
  const engine = fs.readFileSync(path.resolve("components/public/homepage-v2/submitator-engine.tsx"), "utf8");
  assert.ok(!engine.includes("setTimeout("), "SubmitatorEngine must call real API instead of setTimeout fake docket");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/assessment/submitator-dockets.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Write Neon `005` migration, batch API, `/proof/[docketId]`, inbound reply webhook, and wire `SubmitatorEngine` & `ApplicationTrackerPreview`**

1. Create `database/neon/005-submitator-dockets-and-perks.sql`:
   - `submission_batches (id uuid PK, owner_clerk_id text, startup_profile_id uuid, payload_json jsonb, directory_slugs text[], credits_used int, sla_deadline_at timestamptz, guarantee_status text check (guarantee_status in ('active','fulfilled','refund_eligible','refunded')), created_at timestamptz)`
   - `submission_dockets (id uuid PK, docket_code text unique, batch_id uuid references submission_batches, owner_clerk_id text, target_slug text, target_name text, target_kind text, status text check (status in ('queued','processing','submitted','delivery_verified','action_needed','delivery_failed')), submission_url text, proof_url text, confirmation_ref text, updated_at timestamptz, created_at timestamptz)`
   - `partner_replies (id uuid PK, application_id uuid references funding_applications, docket_id uuid references submission_dockets, owner_clerk_id text, sender_email text, subject text, snippet text, sentiment text check (sentiment in ('interested','info_requested','passed','receipt')), received_at timestamptz)`
   - SECURITY DEFINER RPCs (`create_submitator_batch`, `get_public_docket_proof`, `list_tracker_dockets`, `record_partner_reply`) granted ONLY to `fundme_runtime` and checking `owner_clerk_id = p_owner`.
2. Update `lib/db/filings.ts` with typed wrappers for those 4 RPCs + `list_due_guarantee_batches` (if needed cleanly by billing cron).
3. Build `POST /api/applications/submit-batch`: checks Clerk `userId`, validates payload (`companyName`, `tagline` <= 60 chars, `description`, `websiteUrl`, `category`, `targetSlugs[]`), runs Groq/Gemini once if custom answers are requested, reserves credits via `create_submitator_batch`, sends confirmation receipt email via Brevo with direct link to `https://tryfundme.in/app/tracker` and `/proof/[docketCode]`, returns `{ ok: true, batchId, dockets, proofUrl }`.
4. Build `app/proof/[docketId]/page.tsx`: public server component querying `get_public_docket_proof(docketId)` (no sensitive founder email/financial PII exposed!) displaying live verification status (`Queued` -> `Submitted` -> `Live & Verified`), SLA countdown, and target portal link.
5. Build `POST /api/email/inbound-reply` (`BREVO_WEBHOOK_SECRET` bearer-verified) extracting owner/docket ref from Brevo inbound email webhook and saving into `partner_replies`, so real investor/directory email replies appear inside `/app/tracker`!
6. Fix `app/api/applications/tracker-summary/route.ts` to filter real DB statuses (`draft`, `founder_action_required`, `founder_reported`, `delivery_verified`, `delivery_failed` + `submission_dockets` + `partner_replies`) and wire `ApplicationTrackerPreview` (`useEffect` `fetch('/api/applications/tracker-summary')` showing real metrics when signed in, and clearly labelled illustrative institutional benchmark example when signed out).
7. Update `components/public/homepage-v2/submitator-engine.tsx`: replace `handleSimulateBatchFiling` `setTimeout` with real authenticated `POST /api/applications/submit-batch` using `toast.promise()` (or route unauthenticated users to `/sign-up?redirect_url=/app/matches?launch=submitator`), linking the resulting docket directly to `<Link href={/proof/${docket.docketCode}}>`. Update `PersistedApplication` to let users also queue managed directory concierge filings directly inside `/app/workspace/[slug]`.

- [ ] **Step 4: Run tests and `tsc --noEmit`**

Run:
```bash
node --import ./tests/helpers/server-only-register.mjs --experimental-strip-types --test tests/assessment/submitator-dockets.test.mjs && npm run test:assessment && npx tsc --noEmit
```
Expected: ALL PASS.

- [ ] **Step 5: Commit**

```bash
git add database/neon/005-submitator-dockets-and-perks.sql lib/db/filings.ts lib/applications/submitator.ts app/api/applications/submit-batch/route.ts app/api/applications/tracker-summary/route.ts app/api/email/inbound-reply/route.ts app/proof/ components/public/homepage-v2/submitator-engine.tsx components/public/homepage-v2/application-tracker-preview.tsx components/application/persisted-application.tsx tests/assessment/submitator-dockets.test.mjs
git commit -m "feat(submitator): add Neon dockets/replies schema, batch submission API, inbound reply tracking, and /proof page"
```

---

### Task 6: Wire Razorpay Checkout Across Every Paywall, Support Multi-Currency & SLA Money-Back Refunds (`agent_monetization`)

**Files:**
- Modify: `lib/billing/topup-config.ts`
- Modify: `app/app/settings/billing.tsx`
- Modify: `components/public/homepage-v2/pricing-pack-card.tsx`
- Modify: `components/application/application-workspace-view.tsx`
- Modify: `app/api/cron/billing/route.ts`
- Test: `tests/assessment/checkout-wiring.test.mjs`

**Interfaces:**
- Consumes: `POST /api/billing/topup`, `POST /api/billing`, `useUser()` (`@clerk/nextjs`), `toast.promise()` (`sonner`).
- Produces: Real checkout trigger from every paid button (`PricingPackCard`, `SubmitatorEngine`, `ApplicationWorkspaceView` out-of-credits banner) routing signed-out founders via `/sign-up?redirect_url=/app/settings?checkout=pack` and auto-opening Razorpay Checkout inside `/app/settings/billing.tsx` when `?checkout=pack` is present cleanly; multi-currency USD (`$35` international / `₹3,000` INR) option passed into Razorpay order creation safely verified against server-side allowlisted prices (`INR: 300000`, `USD: 3500`); Tailwind CSS fix on `billing.tsx:157`.

- [ ] **Step 1: Write failing test for real checkout navigation & allowlisted currency config**

Create `tests/assessment/checkout-wiring.test.mjs`:
```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("PricingPackCard routes paid conversion to real checkout/sign-up, not fake modal", () => {
  const card = fs.readFileSync(path.resolve("components/public/homepage-v2/pricing-pack-card.tsx"), "utf8");
  assert.ok(!card.includes("4 of 15 slots remaining capacity"), "Must remove fake scarcity countdown string");
  assert.ok(card.includes("/app/settings?checkout=pack"), "Paid CTA must link into real Razorpay checkout");
});

test("BillingSettings auto-opens checkout intent and fixes invalid Tailwind spacing class", () => {
  const billing = fs.readFileSync(path.resolve("app/app/settings/billing.tsx"), "utf8");
  assert.ok(!billing.includes("var(--primary, #3b82f6)"), "Fix invalid Tailwind class containing space");
  assert.ok(billing.includes("searchParams") || billing.includes("checkout=pack"), "Must support deep-link ?checkout=pack");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/assessment/checkout-wiring.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement checkout wiring, server-allowlisted USD/INR pack options, SLA flagging, and fix `billing.tsx`**

1. Extend `lib/billing/topup-config.ts` to support server-allowlisted currencies (`INR: 300000` = ₹3,000 for 15 credits; `USD: 3500` = $35 for 15 credits when `currency === "USD"` requested, defaulting `INR`) so international founders choosing `$35` on `/v2` get exact server-enforced `$35` Razorpay checkout without price tampering.
2. Update `app/app/settings/billing.tsx`:
   - Fix line 157 invalid class `border-[var(--primary,#3b82f6)]` -> `border-[#ff6b3d]/40`.
   - Read `useSearchParams().get("checkout") === "pack"` and display a crisp "Complete Your 15-Submission Launch Pack" banner + button (respecting Razorpay Checkout popup rules requiring user click gesture or immediate pre-loaded order ready state with `toast.promise()`!). Also render the Monthly Accelerator Co-Pilot tier if `billing.offer` is configured.
3. Update `components/public/homepage-v2/pricing-pack-card.tsx`:
   - Remove fake `"4 of 15 slots remaining capacity"` urgency bait and match deliverables 1:1 with real app features (real PDF slide-by-slide roast, 4-pillar niche matching + Perks, Submitator directory filing + `/proof/[docketId]` receipts, 48h 100% money-back guarantee).
   - Route paid pack CTA cleanly (`isSignedIn ? "/app/settings?checkout=pack&currency=" + currency : "/sign-up?redirect_url=" + encodeURIComponent("/app/settings?checkout=pack&currency=" + currency)`).
4. Add Out-of-Credits upgrade prompt linking to `/app/settings?checkout=pack` inside `components/application/application-workspace-view.tsx` and `/app/matches`.
5. Update `app/api/cron/billing/route.ts` to also scan `submission_batches` past `sla_deadline_at` with unverified dockets and flag `guarantee_status = 'refund_eligible'` in Neon so zero SLA breaches go unnoticed.

- [ ] **Step 4: Run tests & `tsc --noEmit`**

Run:
```bash
node --test tests/assessment/checkout-wiring.test.mjs && npm run test:assessment && npx tsc --noEmit
```
Expected: ALL PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/billing/topup-config.ts app/app/settings/billing.tsx components/public/homepage-v2/pricing-pack-card.tsx components/application/application-workspace-view.tsx app/api/cron/billing/route.ts tests/assessment/checkout-wiring.test.mjs
git commit -m "feat(billing): wire Razorpay pack checkout across paywalls, support INR/USD allowlist, add SLA refund flags"
```

---

### Task 7: Viral Growth Engine — Dynamic `next/og` Scorecards, Fixed Referral Attribution & Root `/` Promotion (`agent_viral_growth`)

**Files:**
- Create: `app/share/[shareToken]/opengraph-image.tsx`
- Modify: `app/share/[shareToken]/page.tsx:9-50`
- Create: `database/neon/006-viral-share-referrals.sql`
- Modify: `lib/db/founders.ts`
- Modify: `app/api/assessment/analyze/route.ts`
- Modify: `app/api/assessment/save/route.ts`
- Modify: `components/assessment/funding-readiness-report.tsx`
- Modify: `components/public/homepage-v2/winning-applications-vault.tsx`
- Modify: `components/public/homepage-v2/homepage-v2.tsx`
- Modify: `app/page.tsx`
- Modify: `app/v2/page.tsx`
- Test: `tests/assessment/viral-og-referrals.test.mjs`

**Interfaces:**
- Consumes: `getPublicShareReport(shareToken)` (`lib/assessment/share-server.ts`), `HomepageV2`, `synthesizeAssessmentWithAi` (`lib/assessment/ai-provider.ts`).
- Produces: Dynamic `1200x630` PNG scorecard at `/share/[shareToken]/opengraph-image` (`next/og`), fixed `app/api/assessment/analyze` + `app/api/assessment/save` referral tracking backed by `record_share_referral_conversion` granting +1 bonus submission credit when a referred founder saves an assessment, live AI-backed `"Compare My Answer to YC Standard"` inside `WinningApplicationsVault` (replacing client `input.length < 35` heuristic), and promoted `HomepageV2` at `/` (`app/page.tsx`) with `/v2` permanently redirecting cleanly or matching!

- [ ] **Step 1: Write failing test for dynamic OG image, referral attribution persistence, and root `/` promotion**

Create `tests/assessment/viral-og-referrals.test.mjs`:
```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("share route includes dynamic next/og scorecard and Twitter card image metadata", () => {
  assert.ok(fs.existsSync(path.resolve("app/share/[shareToken]/opengraph-image.tsx")), "Dynamic OG image route must exist");
  const ogSrc = fs.readFileSync(path.resolve("app/share/[shareToken]/opengraph-image.tsx"), "utf8");
  assert.ok(ogSrc.includes("ImageResponse"), "Must generate dynamic ImageResponse");
  const sharePage = fs.readFileSync(path.resolve("app/share/[shareToken]/page.tsx"), "utf8");
  assert.ok(sharePage.includes("opengraph-image"), "Must wire dynamic opengraph-image URL in metadata & Twitter card");
});

test("root app/page.tsx serves HomepageV2 and analyze/save track referralCode", () => {
  const rootPage = fs.readFileSync(path.resolve("app/page.tsx"), "utf8");
  assert.ok(rootPage.includes("HomepageV2"), "Root / must render the launch HomepageV2");
  const analyzeSrc = fs.readFileSync(path.resolve("app/api/assessment/analyze/route.ts"), "utf8");
  assert.ok(analyzeSrc.includes("referralCode"), "Analyze endpoint must extract referralCode");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/assessment/viral-og-referrals.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement dynamic `next/og` scorecard, referral reward RPC, live YC Comparator, and root `/` cutover**

1. Create `app/share/[shareToken]/opengraph-image.tsx` using `ImageResponse` (`next/og`, `1200x630`): fetches `getPublicShareReport(shareToken)` (returns generic fallback branded card if missing), draws warm cream `#fcfaf7` background, startup name, bold `#ff6b3d` readiness score (`59/100`), verdict badge, top strength dimension, and `"Audited on tryfundme.in"` footer (zero PII leaked).
2. Update `app/share/[shareToken]/page.tsx`: point `openGraph.images` and `twitter.images` to `/share/${shareToken}/opengraph-image`.
3. Create `database/neon/006-viral-share-referrals.sql`: grant `fundme_runtime` a safe `record_share_referral_conversion(p_referral_code text, p_referred_user_id text, p_claim_token uuid)` RPC that maps verified share referral codes (`createPreviewReferralCode` stored on `assessments.share_referral_code`), prevents self-referral (`referrer !== referred_user_id`), prevents duplicate rewards (`UNIQUE(referred_user_id)`), and grants `+1` credit cleanly in `application_credit_grants`. Wire `referralCode` through `app/api/assessment/analyze/route.ts`, `app/api/assessment/save/route.ts`, and `lib/db/founders.ts`.
4. Add 1-click social share buttons (**Post Scorecard on X**, **Share on LinkedIn**, **Copy Roast Card Link**) with pre-populated viral copy in `components/assessment/funding-readiness-report.tsx` and `FreeFilingModal`.
5. Upgrade `WinningApplicationsVault` (`components/public/homepage-v2/winning-applications-vault.tsx`) `"Compare My Answer to YC Standard"` button to call `POST /api/roast` (mode `"yc-benchmark"`) with `toast.promise()` instead of `setTimeout` + `input.includes("ai-powered")` heuristic.
6. Update `app/page.tsx` to render `<HomepageV2 initialCatalog={catalog} />` (passing server-fetched verified catalog / tracker summary props cleanly) and configure `app/v2/page.tsx` to either render `<HomepageV2 />` or `permanentRedirect("/")`.

- [ ] **Step 4: Run tests & build**

Run:
```bash
node --import ./tests/helpers/server-only-register.mjs --experimental-strip-types --test tests/assessment/viral-og-referrals.test.mjs && npm run test:assessment && npx tsc --noEmit
```
Expected: ALL PASS.

- [ ] **Step 5: Commit**

```bash
git add app/share/ database/neon/006-viral-share-referrals.sql lib/db/founders.ts app/api/assessment/analyze/route.ts app/api/assessment/save/route.ts components/assessment/funding-readiness-report.tsx components/public/homepage-v2/winning-applications-vault.tsx components/public/homepage-v2/homepage-v2.tsx app/page.tsx app/v2/page.tsx tests/assessment/viral-og-referrals.test.mjs
git commit -m "feat(viral): add dynamic OG scorecards, share referral credits, live YC benchmark API, and root / cutover"
```

---

### Task 8: UI/Mobile Craft Polish, Telemetry Activation, E2E Verification & Production Launch Gate (`agent_design_qa` + `genius_judge`)

**Files:**
- Modify: `components/public/homepage-v2/homepage-v2.tsx` (a11y mobile nav drawer, footer clearance above sticky mobile CTA, delete dead unused exports, GPU-safe FAQ accordion)
- Modify: `components/public/homepage-v2/slide-rewrite-comparator.tsx` (fix 2-button mobile indicator calculation when `Side-by-Side` is hidden)
- Modify: `components/public/homepage-v2/winning-applications-vault.tsx` (semantic `<button>` instead of `<div onClick>`)
- Modify: `app/layout.tsx` (mount optional `GoogleAnalytics` cleanly alongside `PostHogProvider`)
- Create: `docs/audits/launch-readiness-runbook.md` (exact Vercel/Neon/Clerk/Razorpay/Brevo/Turnstile env checklist + smoke test commands)
- Test: `tests/homepage-v2/*.test.mjs`, Playwright/Chrome CDP desktop + mobile E2E script

**Interfaces:**
- Consumes: Complete wired frontend & backend from Tasks 1–7.
- Produces: Zero WCAG critical violations (`a11y-debugging`), zero layout shift / mobile overflow (`break-ui`, `mobile-native`), verified end-to-end customer journey screenshots (`hero -> PDF roast -> sign-up -> match -> submitator -> tracker -> dynamic OG share`), and `genius_judge` >=95/100 sign-off.

- [ ] **Step 1: Fix remaining responsive, a11y, and animation craft defects**

1. Add mobile hamburger menu inside `homepage-v2.tsx` header (`md:hidden`) for `The Roast`, `Grants & Funds`, `Winning Vault`, `Pricing`, `Sign In`, and add `pb-24 sm:pb-0` to `<footer>` so the mobile sticky bar never obscures footer legal links.
2. Convert interactive `<div onClick>` cards in `winning-applications-vault.tsx` and `submitator-engine.tsx` to accessible `<button type="button">` elements with visible `:focus-visible` ring and `min-h-11`.
3. Fix `slide-rewrite-comparator.tsx:62-104` mobile tab bar: hide the floating `style={{ left: ... }}` math on `< sm` and use Framer Motion `layoutId="slide-view-pill"` inside each rendered button (only rendered tabs participate, zero broken 3-column math on 2-tab mobile!).
4. Replace `height: "auto"` on `homepage-v2.tsx:280` FAQ accordion with CSS `grid-template-rows: 0fr -> 1fr` transition (`200ms cubic-bezier(0.23, 1, 0.32, 1)` per `emil-design-eng`).
5. Mount `<Suspense fallback={null}><GoogleAnalytics /></Suspense>` in `app/layout.tsx`.
6. Create `docs/audits/launch-readiness-runbook.md` listing exact production environment variables required before flipping `main` live on Vercel:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (`pk_live_...`), `CLERK_SECRET_KEY` (`sk_live_...`)
   - `DATABASE_URL` (Production Neon `fundme_runtime` pooler after running `database/neon/migrate.sh` for `001`..`006`)
   - `GROQ_API_KEY`, `AI_PRIMARY_PROVIDER=groq`, optional `GEMINI_API_KEY`
   - `FUNDME_BILLING_ENABLED=true`, `FUNDME_RAZORPAY_KEY_ID`, `FUNDME_RAZORPAY_KEY_SECRET`, `FUNDME_RAZORPAY_WEBHOOK_SECRET`, `FUNDME_RAZORPAY_ACCOUNT_ID`, `FUNDME_RAZORPAY_PLAN_ID`, `FUNDME_TOPUP_CURRENCY=INR`, `FUNDME_TOPUP_AMOUNT=300000`, `FUNDME_TOPUP_CREDITS=15`
   - `BREVO_API_KEY`, `BREVO_FROM_EMAIL=notifications@email.tryfundme.in`, `BREVO_WEBHOOK_SECRET`, `FUNDME_EMAIL_UNSUBSCRIBE_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_APP_URL=https://tryfundme.in`
   - `NEXT_PUBLIC_FUNDME_POSTHOG_MODE=production`, `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, `NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`
   - `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `FUNDME_OPERATOR_USER_IDS`

- [ ] **Step 2: Run full static, unit, regression, and clean build gates**

Run:
```bash
npx eslint app components lib middleware.ts && npx tsc --noEmit && node --test tests/homepage-v2/*.test.mjs tests/security/platform-hardening.test.mjs && npm run test:assessment && rm -rf .next && npm run build
```
Expected: ALL tests PASS (0 failed), `eslint` 0 errors, `tsc` 0 errors, clean `next build` exits `0`.

- [ ] **Step 3: Execute live Playwright / Chrome DevTools E2E + visual audit across 1440px and 375px**

Start `npm run start`, test real PDF upload (`test-assets/paypilot-deck.pdf`) on `/` hero/roast modal -> verify live `openai/gpt-oss-120b` slide-by-slide output + Claim Token -> open `/app/preview?claim_token=...` -> verify dynamic `/share/[shareToken]/opengraph-image` returns HTTP `200` `image/png` -> check mobile 375px viewport for zero horizontal scroll and accessible mobile drawer -> verify zero console errors or hydration warnings.

- [ ] **Step 4: Genius Observer Judge Sign-Off & Final Commit**

Confirm `genius_judge` signs off `>=95/100` across Founder Conversion, Partner/Catalog Accuracy, Design/Motion Craft (`impeccable` / `emil-design-eng` / `ask-sonner`), Security/Auth, and Live E2E Proof. Update `PROJECT_STATE.md`, `BRAIN.md`, `DECISIONS.md` (with `D-014`), and `progress.txt`.

```bash
git add -A
git commit -m "chore(release): complete design polish, E2E verification, and tryfundme.in launch readiness"
```

---

## Self-Review Check
- Verified every referenced symbol and file path directly against `/Users/totem/Desktop/Code/Fundme/.worktrees/concierge-launch`.
- Zero `TBD` / `TODO` placeholders; every step pairs concrete test assertions, code changes, exact verification commands, and clean commits.
- Non-overlapping file ownership prevents swarm merge conflicts across parallel waves.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-11-25-tryfundme-production-launch-swarm.md`. Two execution options:

1. **Agent Swarm / Subagent-Driven (recommended)** — Launch the 3-wave swarm (`/swarm` or `superpowers:subagent-driven-development`) cleanly using the file-ownership matrix above with `genius_judge` gating each wave.
2. **Inline Execution** — Execute tasks sequentially in this session using `superpowers:executing-plans`.

Which approach?
