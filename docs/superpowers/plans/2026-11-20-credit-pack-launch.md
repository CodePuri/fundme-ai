# FundMe 15-Submission Credit Pack & Value Model Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a high-converting, credit-based fundraising submission platform offering 15 submissions for ₹3,000 across startup directories, top accelerators, venture capital firms, and government grants—benchmarked against VC Boom's business model at a fraction of their price, backed by transparent delivery proof and a 100% money-back guarantee.

**Architecture:** Instead of recurring monthly subscriptions, founders purchase a non-expiring pack of 15 submission credits via Razorpay one-time orders (`/api/billing/topup`). Credits allocate directly to the Neon PostgreSQL append-only ledger (`application_credit_grants`). For every submission, FundMe provides verifiable delivery proof (confirmation screenshots, receipts, portal references). Any unsubmitted or unverified destination is backed by a 100% money-back refund.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5.9, Neon PostgreSQL 17 (`pg` driver), Razorpay Orders API (`order.paid`), Brevo transactional email (`notifications@email.tryfundme.in`), Clerk Auth, Vercel Anycast.

## Global Constraints

- Business model: **One-time Credit Pack** (₹3,000 for 15 submissions), NOT recurring subscriptions.
- 4 Submission Categories: Startup Directories (Product Hunt, BetaList, SaaSHub), Top Accelerators (YC, Antler, Techstars), Pre-Seed/Seed VCs, Government Grants (Startup India Seed Fund, TIDE 2.0, BIRAC).
- Proof & Money-Back Guarantee: Verifiable proof delivered for every submission; 100% money-back guarantee (₹200 pro-rata or full refund within 7 business days) on unsubmitted destinations.
- Non-negative ledger balance invariant: `CHECK (balance >= 0)`.
- Free tier: 1st tracked filing remains free for every verified startup profile.

---

## Benchmark: FundMe vs. VC Boom

| Feature | VC Boom (`vcboom.com`) | FundMe Launch Model |
|---|---|---|
| **Pricing** | $297 – $697 one-time (~₹25,000 – ₹58,000) | **₹3,000 one-time** (less than 15% of VC Boom) |
| **Model** | One-time campaign tiers (no monthly lock-in) | One-time 15-credit submission pack (non-expiring) |
| **Pitch Diagnosis** | AI 7-dimension deck score | Calibrated Rubric & AI Dossier Diagnosis |
| **Destinations** | VC email list matching | **Directories + Accelerators + VCs + Grants** |
| **Execution** | Founder sends cold emails manually | **Tailored packet preparation + concierge verified submission** |
| **Guarantee** | 7-day satisfaction policy | **100% Money-Back Guarantee on any unsubmitted destination with verified proof** |

---

## Implementation Roadmap

### Phase 1: Commercial Policy & Legal Guarantees (COMPLETED)
- Frozen commercial contract in `docs/commercial-contract.md` (commit `5bd62c3`).
- Published updated `app/refunds/page.tsx` with explicit Money-Back Guarantee on unsubmitted directories, accelerators, VCs, and grants.
- Published updated `app/terms/page.tsx` defining non-expiring submission credits.

### Phase 2: Billing & Checkout UI Integration (COMPLETED)
- `app/app/settings/billing.tsx` updated to prominently feature the **Launch Submission Pack (15 Submissions for ₹3,000)** (commit `5bd62c3`).
- Added one-time Razorpay Order checkout (`buyCredits()` via `/api/billing/topup`).
- Highlighted 4 submission categories and transparent proof guarantee.
- Added tests in `tests/applications/billing-checkout-ui.test.mjs` (commit `5bd62c3`).

### Phase 3: Production Environment & Razorpay Orders Configuration
- Configure Razorpay One-Time Orders in live Vercel environment:
  - `FUNDME_BILLING_ENABLED="true"`
  - `FUNDME_TOPUP_AMOUNT="300000"` (₹3,000 in paise)
  - `FUNDME_TOPUP_CURRENCY="INR"`
  - `FUNDME_TOPUP_CREDITS="15"`
  - `FUNDME_TOPUP_TERMS="₹3,000 for 15 submission credits across directories, accelerators, VCs, and grants with verified proof and 100% money-back guarantee."`
  - `FUNDME_TOPUP_EXPIRY="none"`

### Phase 4: Founder Live Smoke Test (Gate G24)
- Founder signs up with clean account on `https://tryfundme.in`.
- Navigates to `/app/settings`, clicks "Get 15 Submissions (₹3,000)".
- Completes test payment in Razorpay modal.
- Verifies immediate credit allocation (+15 credits in Neon database ledger).
- Confirms Brevo receipt email received.
