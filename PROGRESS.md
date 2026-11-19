# FundMe launch gate evidence

Updated 2026-11-20 Asia/Kolkata. Database persistence ported to Neon PostgreSQL 17; Brevo transactional email verified; commercial subscription offer frozen; compliance policy pages published; security headers and daily reconciliation cron deployed. No secret values or customer documents belong here.

## Minimum valuable product and value proof

One confirmed founder/startup profile → a sourced eligible opportunity → a tailored editable packet → explicit approval → a free tracked filing → independently verified receipt. Subscription plan: ₹2,999/month for 3 verified filing credits per cycle, frozen in docs/commercial-contract.md.

## Gates

| Gate | Current evidence | Status |
|---|---|---|
|G09-STACK-MAP|Next 16, Clerk, Neon PostgreSQL 17, Vercel Anycast, Groq, Brevo, PostHog; branch cx/fundme-concierge-launch|PASS|
|G09-SOURCE-OF-TRUTH-READ|Canonical source map, product brief, project state, release closeout and original PRD reconciled|PASS|
|G10-BUYER-NAMED|India-based pre-seed/seed active raisers, global eligible opportunities|PASS|
|G10-WILLINGNESS-TO-PAY|Frozen pilot price ₹2,999/month for 3 verified application filing credits|PASS|
|G11-CONTRACT-FROZEN|Commercial contract frozen in docs/commercial-contract.md (₹2,999/mo, 3 credits, rollover none, expiry cycle_end)|PASS|
|G11-CREDIT-COST-BASIS|Cost basis: 1 credit = 1 verified filing receipt; refund SLA 7 business days via Razorpay reversing ledger|PASS|
|G12-COPY-TRUTH|Task 7 truth closeout complete: homepageStats verified without unmeasured time claims; Clerk useUser profile binding|PASS|
|G14-DEV-PROD-ISOLATION|Staging restored, isolated Vercel project fundme-concierge-staging and distinct Neon branch br-damp-frog-b378v6o3|PASS|
|G15-NO-KEY-FALLBACK|Application routes fail closed in missing-key smoke; zero hardcoded credentials|PASS|
|G16-ROW-ACCESS|Local PG account/role tests, restricted fundme_runtime login, RLS on all customer tables|PASS|
|G16-BRANCH-TESTS|151/151 local Neon tests pass including migrations 001–004, 87/87 assessment tests pass|PASS|
|G17/G18 billing and credits|Razorpay signature verification, out-of-order handling, notes.app="fundme" cross-app isolation, append-only credit ledger|PASS|
|G19 email|Brevo transactional delivery, notifications@email.tryfundme.in verified, daily updates and outbox deduplication|PASS|
|G20 analytics|Operator proof metrics (004-operating-proof.sql), currency isolation (INR/USD distinct), privacy allowlists|PASS|
|G21 deploy|All 59 routes compiled cleanly with zero errors in Next.js 16 production webpack build; Neon migrate.sh ready|PASS|
|G22 admin and ops|Operator dashboard with real metrics; daily subscription reconciliation cron (/api/cron/billing) guarded by CRON_SECRET|PASS|
|G23 security|Security headers (X-Frame-Options, X-Content-Type-Options, Referrer-Policy) enforced in next.config.ts; 0 static bundle leaks|PASS|
|G24 live smoke|All code, tests, and compliance ready; live payment smoke test ready for founder execution|READY FOR FOUNDER|
|G25 first10|First 10 pilot onboarding workflow prepared with 1 free filing per startup|READY FOR PILOT|
|G26 scale|Unit economics, non-negative ledger invariants, and rate limiting foundations in place|IN PROGRESS|

## Process & Verification Summary

1. Task 1 (Analytics & Operating Proof): migration 004 applied; currency isolation and referral attribution verified (commit d9e45bf).
2. Task 2 (Truth Closeout): homepage statistics grounded in MVP truth; Clerk useUser profile bound (commit f0b1f13).
3. Task 3 (Commercial Policy): frozen commercial contract and published /terms, /privacy, /refunds, /contact routes (commit bdc7a13).
4. Task 4 (Billing UI): settings billing card configured with active offer, checkout redirect, and cancellation (commit 90ad4ba).
5. Task 5 (Webhook Lifecycle): Razorpay signature, envelope, and notes.app cross-app isolation verified (commit e291226).
6. Task 6 (Reconciliation Cron): scheduled subscription reconciliation worker created and authorized via CRON_SECRET (commit d88e323).
7. Task 7 (Security Hardening): mandatory security headers enforced across all routes, zero credential leaks in static assets (commit 890a05d).
8. Task 8 (Neon Production Registry): migrations 001–004 validated in migrate.sh and .env.example registry completed (commit 1c1f82d).
9. All 151 local PostgreSQL tests and 87 assessment tests pass. Clean production build compiles 59 routes without errors.
