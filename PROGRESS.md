# FundMe launch gate evidence

Updated 2026-11-20 Asia/Kolkata. Commercial model revised to a credit-based submission model: one-time ₹3,000 for 15 submissions across startup directories, top accelerators, venture capital firms, and government grants, backed by verified delivery proof and a 100% money-back guarantee (VC Boom model at a fraction of global prices).

## Minimum valuable product and value proof

One confirmed founder/startup profile → a sourced eligible opportunity → a tailored editable packet → explicit approval → a free tracked filing → independently verified receipt. Primary commercial pack: ₹3,000 one-time for 15 non-expiring submission credits across directories, accelerators, VCs, and grants with verified submission proof and money-back guarantee, frozen in docs/commercial-contract.md.

## Gates

| Gate | Current evidence | Status |
|---|---|---|
|G09-STACK-MAP|Next 16, Clerk, Neon PostgreSQL 17, Vercel Anycast, Groq, Brevo, PostHog, Razorpay Orders; branch cx/fundme-concierge-launch|PASS|
|G09-SOURCE-OF-TRUTH-READ|Canonical source map, product brief, project state, release closeout and original PRD reconciled|PASS|
|G10-BUYER-NAMED|India-based pre-seed/seed active raisers, global eligible opportunities|PASS|
|G10-WILLINGNESS-TO-PAY|Frozen one-time credit pack: ₹3,000 for 15 verified submissions (directories, accelerators, VCs, grants)|PASS|
|G11-CONTRACT-FROZEN|Commercial contract frozen in docs/commercial-contract.md (₹3,000 one-time, 15 credits, expiry none, money-back guarantee)|PASS|
|G11-CREDIT-COST-BASIS|Cost basis: 1 credit = 1 verified submission receipt; unsubmitted destinations refunded at pro-rata ₹200 or full refund SLA 7 business days|PASS|
|G12-COPY-TRUTH|Task 7 truth closeout complete: homepageStats verified without unmeasured time claims; Clerk useUser profile binding|PASS|
|G14-DEV-PROD-ISOLATION|Staging restored, isolated Vercel project fundme-concierge-staging and distinct Neon branch br-damp-frog-b378v6o3|PASS|
|G15-NO-KEY-FALLBACK|Application routes fail closed in missing-key smoke; zero hardcoded credentials|PASS|
|G16-ROW-ACCESS|Local PG account/role tests, restricted fundme_runtime login, RLS on all customer tables|PASS|
|G16-BRANCH-TESTS|152/152 local Neon tests pass including migrations 001–004, 87/87 assessment tests pass|PASS|
|G17/G18 billing and credits|Razorpay Orders top-up route (/api/billing/topup), order.paid webhook verification, append-only credit ledger (application_credit_grants), non-negative balance guard|PASS|
|G19 email|Brevo transactional delivery, notifications@email.tryfundme.in verified, daily updates and outbox deduplication|PASS|
|G20 analytics|Operator proof metrics (004-operating-proof.sql), currency isolation (INR/USD distinct), privacy allowlists|PASS|
|G21 deploy|All 59 routes compiled cleanly with zero errors in Next.js 16 production webpack build; Neon migrate.sh ready|PASS|
|G22 admin and ops|Operator dashboard with real metrics; daily reconciliation cron (/api/cron/billing) guarded by CRON_SECRET|PASS|
|G23 security|Security headers (X-Frame-Options, X-Content-Type-Options, Referrer-Policy) enforced in next.config.ts; 0 static bundle leaks|PASS|
|G24 live smoke|One-time Razorpay order checkout ready for founder live smoke test on https://tryfundme.in|READY FOR FOUNDER|
|G25 first10|First 10 pilot onboarding workflow prepared with 1 free filing per startup + ₹3,000 15-pack|READY FOR PILOT|
|G26 scale|Unit economics, non-negative ledger invariants, and rate limiting foundations in place|IN PROGRESS|
