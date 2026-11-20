# FundMe Commercial Contract & Value Model

Status: Frozen · 2026-11-20 Asia/Kolkata (Revised to Credit-Based Submission Model).

## 1. Business Model & Value Proposition (VC Boom Model at Fraction of Price)

- **One-Time Credit Pack (No Subscriptions):** Founders pay a flat, one-time fee for a campaign batch of submissions rather than being locked into recurring SaaS subscriptions.
- **Pricing:** **₹3,000 (one-time)** for **15 submission credits**.
- **Competitive Benchmark:** Global platforms like VC Boom charge $297–$697 (₹25,000–₹58,000) for investor matching and deck scoring. FundMe delivers full application preparation and verified submissions across 4 destination types at ₹3,000 (less than 15% of foreign alternatives).

## 2. Multi-Category Submission Scope (15 Destined Submissions)

Founders use their 15 credits across four curated destination categories:
1. **Startup Directories:** High-authority discovery sites and platforms (Product Hunt, BetaList, SaaSHub, StartupBase, etc.) to drive initial traction and backlinks.
2. **Top Accelerators:** Global and regional programs (Y Combinator, Techstars, Antler, 500 Global, etc.).
3. **Venture Capital Firms:** Targeted pre-seed and seed venture funds actively deploying in the founder's sector.
4. **Government Grants & Schemes:** Non-dilutive capital (Startup India Seed Fund Scheme, MeitY TIDE 2.0, BIRAC BIG, etc.).

## 3. Transparent Proof of Submission & Money-Back Guarantee

- **Proof of Submission:** Every completed submission provides verifiable proof:
  - Timestamped submission confirmation screenshot
  - Official confirmation receipt or acknowledgment email
  - Application portal link and tracking status
- **Money-Back Guarantee:** If any destination in the founder's selected list cannot be submitted to, or if FundMe fails to deliver verified submission proof, the founder receives a prompt money-back refund (pro-rata ₹200 per unsubmitted entry, or full refund if overall package SLA is missed).

## 4. Free Entitlement

- Every verified startup profile receives **one (1) free tracked submission** to test the platform and verify the proof mechanism before purchasing the 15-pack.
- Credits do not expire (`expiry: "none"`).

## 5. Technical & Payment Invariants

- Payment processed via **Razorpay One-Time Orders** (`order.paid`).
- Immediate credit allocation into the append-only ledger `application_credit_grants`.
- Non-negative balance constraint: `CHECK (balance >= 0)`.
- Refund reversals are append-only ledger entries.
