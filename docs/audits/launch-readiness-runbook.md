# FundMe (`tryfundme.in`) Launch Readiness Runbook

Last updated: 2026-11-26  
Branch: `cx/fundme-concierge-launch`  
Target domain: `https://tryfundme.in` (Vercel Production) / `https://staging.tryfundme.in` (Staging preview)

---

## 1. Production Environment Variables

Configure all required secrets in **Vercel Project Settings -> Environment Variables** before merging `cx/fundme-concierge-launch` into `main` or enabling live traffic. Keep Staging (`staging` / preview) and Production (`main`) values strictly isolated.

### 1.1 Identity, Origin & Access Control
| Variable | Production Value / Format | Notes |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | `https://tryfundme.in` | Canonical origin for OG URLs, unsubscribe links, and proof links. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_live_...` | Dedicated Clerk Production instance (`clerk.tryfundme.in`). Use `pk_test_...` in Staging only. |
| `CLERK_SECRET_KEY` | `sk_live_...` | Server-only Clerk secret. Middleware fails closed (`503`) on `/app/*` (except `/app/preview`) when absent. |
| `FUNDME_OPERATOR_USER_IDS` | Comma-separated Clerk `user_...` IDs | Exact allowlist required for `/app/operator` and operator-only actions. |

### 1.2 Database (Neon PostgreSQL)
| Variable | Production Value / Format | Notes |
|---|---|---|
| `DATABASE_URL` | `postgresql://fundme_runtime:<password>@<prod-endpoint>-pooler.<region>.neon.tech/<db>?sslmode=require` | **Must** use the pooled Neon host and the restricted `fundme_runtime` role (enforced by `lib/db/server.ts`). Never put `fundme_migrator` in Vercel runtime env. |

### 1.3 AI Pitch & Slide Synthesis
| Variable | Production Value / Format | Notes |
|---|---|---|
| `AI_PRIMARY_PROVIDER` | `groq` | Primary synthesis provider (`groq` or `gemini`). |
| `GROQ_API_KEY` | `gsk_...` | Used for `openai/gpt-oss-120b` roast teardown & YC benchmark calls. |
| `GEMINI_API_KEY` | `AIza...` | Optional fallback/secondary provider (`GOOGLE_AI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` also recognized). |

### 1.4 Monetization (Razorpay 15-Submission Pack + Co-Pilot Subscription)
| Variable | Production Value / Format | Notes |
|---|---|---|
| `FUNDME_BILLING_ENABLED` | `true` | Enables live `/api/billing` and `/api/billing/topup` checkout routes. |
| `FUNDME_RAZORPAY_KEY_ID` | `rzp_live_...` | Must match `^rzp_(test\|live)_[A-Za-z0-9]+$`. |
| `FUNDME_RAZORPAY_KEY_SECRET` | `>= 16 chars` | Razorpay API secret. |
| `FUNDME_RAZORPAY_WEBHOOK_SECRET` | `>= 16 chars` | HMAC secret for `POST /api/billing/razorpay/webhook`. |
| `FUNDME_RAZORPAY_PREVIOUS_WEBHOOK_SECRET` | Optional `>= 16 chars` | Set only during webhook secret rotation. |
| `FUNDME_RAZORPAY_ACCOUNT_ID` | `acc_...` | Cross-app isolation tag checked in webhook `notes.app` / account validation. |
| `FUNDME_TOPUP_CURRENCY` | `INR` | Default pack currency; server allowlist supports `INR` (`300000` paise = ₹3,000) and `USD` (`3500` cents = $35). |
| `FUNDME_TOPUP_AMOUNT` | `300000` | Server-enforced base minor units for 15-submission pack. |
| `FUNDME_TOPUP_CREDITS` | `15` | Credits granted per launch pack purchase. |
| `FUNDME_TOPUP_EXPIRY` | `none` | Must be `"none"` per `lib/billing/topup-config.ts`. |
| `FUNDME_TOPUP_TERMS` | Commercial terms string (`<= 2000 chars`) | Displayed on `/app/settings` pack checkout. |
| `FUNDME_RAZORPAY_PLAN_ID` | `plan_...` | Required if enabling the recurring Co-Pilot subscription tier alongside top-ups. |
| `FUNDME_SUBSCRIPTION_CURRENCY` | `INR` | Subscription currency (`lib/billing/razorpay.ts`). |
| `FUNDME_SUBSCRIPTION_AMOUNT` | Minor units integer | Subscription price in minor units. |
| `FUNDME_SUBSCRIPTION_OFFER_LABEL` | Display label | Shown in billing settings when subscription is enabled. |
| `FUNDME_SUBSCRIPTION_TERMS` | Terms string | Subscription terms disclosure. |
| `FUNDME_SUBSCRIPTION_ALLOWANCE` | Monthly credit count | Monthly allowance for active subscribers. |
| `FUNDME_SUBSCRIPTION_PLAN_PERIOD` | `monthly` | Razorpay plan period. |
| `FUNDME_SUBSCRIPTION_PLAN_INTERVAL` | `1` | Razorpay plan interval. |
| `FUNDME_SUBSCRIPTION_GRACE_DAYS` | `0` | Must be `"0"` per `billingSaleConfig()`. |

### 1.5 Transactional Email, Inbound Replies & Cron
| Variable | Production Value / Format | Notes |
|---|---|---|
| `BREVO_API_KEY` | `xkeysib-...` | Brevo SMTP v3 transactional API key. |
| `BREVO_FROM_EMAIL` | `notifications@email.tryfundme.in` | Exact verified sender required by `/api/cron/email` and `lib/email/brevo.ts`. |
| `BREVO_WEBHOOK_SECRET` | `>= 32 chars` | Authenticates `/api/email/brevo-webhook` and `/api/email/inbound-reply`. |
| `FUNDME_EMAIL_UNSUBSCRIBE_SECRET` | `>= 32 chars` | HMAC secret for `/email/unsubscribe/[token]`. |
| `CRON_SECRET` | `>= 32 chars` | Vercel Cron bearer secret for `/api/cron/email` and `/api/cron/billing`. |

### 1.6 Bot Protection & Telemetry
| Variable | Production Value / Format | Notes |
|---|---|---|
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile secret | Enforced fail-closed on `/api/roast` when configured. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key | Client widget key on public intake/roast forms. |
| `NEXT_PUBLIC_FUNDME_POSTHOG_MODE` | `production` | Enables production PostHog capture (`lib/analytics/posthog.ts`). |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` | `phc_...` | Project token (`NEXT_PUBLIC_POSTHOG_KEY` also supported). |
| `NEXT_PUBLIC_POSTHOG_HOST` | `https://us.i.posthog.com` | PostHog ingestion host. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | `G-...` (optional) | Mounted inside `<Suspense fallback={null}><GoogleAnalytics /></Suspense>` in `app/layout.tsx`; returns `null` when unset. |

---

## 2. Production Neon Migration Sequence (`001`–`006`)

Always run schema migrations over the **direct** (non-pooled) Neon connection as **`fundme_migrator`** (the database owner), never as `fundme_runtime` and never from Vercel serverless runtime.

### Step 2.1 Apply Baseline & Ledger Migrations (`001`–`004`)
```bash
export PGHOST="<prod-direct-endpoint>.neon.tech"
export PGPORT="5432"
export PGDATABASE="<prod-db-name>"
export PGUSER="fundme_migrator"
export PGSSLMODE="verify-full"
# Supply password via ~/.pgpass or protected libpq password file

./database/neon/migrate.sh
```
This runs inside a single advisory-locked transaction and verifies SHA-256 checksums in `fundme_migrations.applied` for:
1. `001-bootstrap.sql`, `001-schema.sql`, `001-seed.sql`, `001-privileges.sql`
2. `002-onboarding-owner-key.sql`
3. `003-assessment-token-ownership.sql`
4. `004-operating-proof.sql`

### Step 2.2 Apply Wave 2 Launch Migrations (`005`–`006`)
Run `005` then `006` sequentially as `fundme_migrator` on the same direct host:
```bash
psql -Xq --no-password --set=ON_ERROR_STOP=1 -f database/neon/005-submitator-dockets-and-perks.sql
psql -Xq --no-password --set=ON_ERROR_STOP=1 -f database/neon/006-viral-share-referrals.sql
```

### Step 2.3 Post-Migration Verification
Confirm `fundme_runtime` has `EXECUTE` on the new `SECURITY DEFINER` RPCs and zero direct write privileges on RLS-protected tables:
```sql
SELECT routine_name
FROM information_schema.role_routine_grants
WHERE grantee = 'fundme_runtime'
  AND routine_name IN (
    'create_submitator_batch',
    'get_public_docket_proof',
    'list_tracker_dockets',
    'record_partner_reply',
    'flag_due_submission_batch_sla',
    'list_due_fundme_subscription_intents',
    'preview_referral_code',
    'attach_assessment_referral_code',
    'record_share_referral_conversion',
    'rpc_get_referral_stats'
  )
ORDER BY routine_name;
```

---

## 3. Scheduled Crons & External Webhooks

### 3.1 Vercel Crons (`vercel.json`)
| Path | Schedule (UTC) | Auth | Responsibility |
|---|---|---|---|
| `/api/cron/email` | `0 4 * * *` (04:00 UTC daily) | `Authorization: Bearer $CRON_SECRET` | Claims and dispatches queued transactional/digest emails via Brevo. |
| `/api/cron/billing` | `0 5 * * *` (05:00 UTC daily) | `Authorization: Bearer $CRON_SECRET` | Flags expired 48h Submitator SLA batches (`guarantee_status = 'refund_eligible'`) via `flag_due_submission_batch_sla()` and reconciles due subscription intents via `list_due_fundme_subscription_intents()`. |

### 3.2 External Webhook Endpoints
- **Brevo Inbound Partner Reply Parse Webhook:**  
  `https://tryfundme.in/api/email/inbound-reply`  
  Authenticate strictly with `Authorization: Bearer <BREVO_WEBHOOK_SECRET>` (enforced by `authorizedEmailRequest`). Parses inbound partner/directory replies (`Items[]` or single payload, string or `{ Address, Name }` sender), extracts `#DOCKET` / `applicationId`, classifies sentiment, and calls `record_partner_reply`.
- **Brevo Transactional Event Webhook:**  
  `https://tryfundme.in/api/email/brevo-webhook`  
  Authenticate strictly with `Authorization: Bearer <BREVO_WEBHOOK_SECRET>`. Updates delivery/bounce/suppression state.
- **Razorpay Billing Webhook:**  
  `https://tryfundme.in/api/billing/razorpay/webhook`  
  Verified via `X-Razorpay-Signature` HMAC against `FUNDME_RAZORPAY_WEBHOOK_SECRET` (and `FUNDME_RAZORPAY_PREVIOUS_WEBHOOK_SECRET` during rotation).

---

## 4. Pre-Launch Cutover Smoke Test Checklist

### 4.1 DNS & Domain Isolation
- [ ] `https://tryfundme.in` resolves over HTTPS (HTTP/2 200) with zero `X-Robots-Tag: noindex`.
- [ ] `https://staging.tryfundme.in` and `*.vercel.app` previews return `X-Robots-Tag: noindex, nofollow` (enforced by `middleware.ts`).
- [ ] `https://clerk.tryfundme.in/v1/environment` returns HTTP 200 with valid SSL.

### 4.2 Clerk Authentication & Workspace Fail-Closed Gate
- [ ] Signed-out visit to `/app/matches`, `/app/tracker`, `/app/settings`, `/app/founder-profile` redirects to Clerk `/sign-in` (never renders `DemoProvider` mock data).
- [ ] Signed-out visit to `/app/preview` renders preview mode cleanly without accessing private user data.
- [ ] Google OAuth + email sign-up/sign-in flow completes and redirects back cleanly (`?redirect_url=/app/settings?checkout=pack`).

### 4.3 Live Funnel, Roast & OG Scorecard Smoke
- [ ] Upload `test-assets/paypilot-deck.pdf` on `/` (Hero or Roast Modal) with Turnstile solved -> verify `POST /api/roast` returns HTTP 200 with 7-dimension score, slide teardowns, and `claimToken`.
- [ ] Open `/app/preview?claim_token=<claimToken>` -> verify slide-by-slide teardown renders, then claim via Clerk sign-in -> verify `/app/matches` persists.
- [ ] Visit `/share/<shareToken>` and `/share/<shareToken>/opengraph-image` -> verify HTTP 200 `image/png` (`1200x630`) with zero PII leakage.
- [ ] Follow a share referral link (`?ref=PREVIEW-...`) as a second test account, save an assessment, and confirm `+1` bonus credit in `share_referral_conversions`.

### 4.4 Razorpay, Submitator & Brevo Live Smoke
- [ ] Visit `/app/settings?checkout=pack` -> verify ₹3,000 INR / $35 USD order creation via `POST /api/billing/topup` and Razorpay checkout modal opens.
- [ ] Complete a ₹1/test-mode or live-verified checkout -> confirm webhook settles credit grant idempotently.
- [ ] Submit a 1-target batch via `SubmitatorEngine` -> verify `POST /api/applications/submit-batch` creates `submission_batches` + `submission_dockets`, dispatches Brevo docket email, and `/proof/<docketCode>` renders live verification receipt.
- [ ] Hit `GET /api/cron/billing` with `Authorization: Bearer $CRON_SECRET` -> verify HTTP 200 `{ status: "ok", sla: ... }`.
- [ ] Post a synthetic signed test event to `POST /api/email/inbound-reply` -> verify `matched: 1` and live reflection on `/app/tracker`.

### 4.5 Mobile & Accessibility Quick Pass
- [ ] At `375x812` mobile viewport: zero horizontal scroll (`documentElement.scrollWidth <= innerWidth`), mobile nav drawer opens/closes (`Escape` + button), `SlideRewriteComparator` pill highlights active tab cleanly, and sticky bottom bar does not obscure footer links.
