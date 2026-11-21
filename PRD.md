# PRD: Tasteful, Animated, High-Converting Landing Page v2 (ICP & Authority Elevation)

## Overview
Elevate FundMe Landing Page v2 (`/v2`) into an institutional-grade, motion-rich, high-converting product experience addressing the precise pain points of Deep-Tech founders, Indie Hackers, and Bharat Grant Seekers. Incorporate high-authority components from VC Boom (Venture Syndicate & Readiness Matcher) and Submitator (Domain Authority Directory Launchpad) while strictly preserving the beloved floating accelerator cards hero and eliminating all AI slop.

---

## Task 1: Statutory Grant Calibration & Truthful Scheme Caps
- Correct Startup India Seed Fund Scheme (SISFS) representation: `PoC Grant up to ₹20L / Seed Debt up to ₹50L`.
- Reallocate SISFS DPR budget strictly to allowable R&D heads (R&D Manpower, Consumables, Fab/Prototyping, Testing/Certification, IP/Patents; total ₹20 Lakhs).
- Differentiate MeitY GENESIS (Tier-2/3 deep tech) and DST NIDHI-EIR (fellowship stipend up to ₹3.6L).
- Add explicit tags: `Hardware Only` on DST NIDHI-PRAYAS, and residency requirements on international grants.
- Relocate cloud credits into a dedicated "Cloud Credits & Developer Perks" bundle.

## Task 2: Venture Syndicate & Readiness Matcher (VC Boom Reference)
- Create `components/public/homepage-v2/venture-syndicate-matcher.tsx`:
  - Interactive stage toggle (`Pre-Seed`, `Seed`, `Non-Dilutive Grants`) and sector pills (`AI & Developer Infra`, `B2B SaaS`, `FinTech`, `DeepTech & Hardware`).
  - Dynamic fund cards with authentic partner marks (Peak XV Surge, Blume Ventures, 100X.VC, Accel Atoms, Speciale Invest) displaying check sizes ($100k-$1.5M), sector focus, and portfolio overlap.
  - Interactive Partner Memo Checklist showing the 6 institutional criteria partners evaluate.
  - Driven by Emil Kowalski spring physics (`EMIL_SPRINGS.pillSnap`, `EMIL_SPRINGS.tactileTap`).

## Task 3: Enterprise IP Security & Trade Secret Protection Card
- Create `components/public/homepage-v2/ip-security-card.tsx`:
  - Directly resolves Deep-Tech founder paranoia regarding pitch deck theft and model leakage.
  - 4 Institutional Guarantees:
    1. Zero Data Retention (ZDR): Proprietary technical narratives and financial models are never used to train public or private LLMs.
    2. Mutual NDA SLA: Formal confidentiality agreement automatically attached to every filing docket.
    3. Row-Level Security & AES-256 Encryption at rest and in transit.
    4. Two-Track Execution Protocol: Direct concierge filing for public directories; collaborative turnkey dossier for high-stakes portals (`apply.ycombinator.com/collaborators`).

## Task 4: Persistent Free Filing Drawer with Web Crypto SHA-256 Digest
- Enhance `components/public/homepage-v2/free-filing-modal.tsx`:
  - Replace mock client-side simulation with real `localStorage` persistence and async docket generation.
  - Compute a genuine SHA-256 hexadecimal hash using the browser's native Web Crypto API (`window.crypto.subtle.digest("SHA-256", ...)`).
  - Prominent "Founder Approval Gate" guarantee: no portal application is submitted without founder review and 1-click confirmation.
  - Support personal and work emails ("Founder Email").

## Task 5: Master Assembly & Elevated Authority Polish
- Update `components/public/homepage-v2/homepage-v2.tsx`:
  - Integrate `VentureSyndicateMatcher` and `IpSecurityCard`.
  - Maintain the beloved floating accelerator cards hero with real `ProgramMark` SVGs and Emil Kowalski oscillation.
  - Refine dual-currency toggle (`₹ INR` / `$ USD`) across all surfaces.
  - Ensure zero layout popping and strict Framer Motion hydration safety.

## Task 6: Full Verification, Chrome CDP Video Walkthrough & Multi-ICP Signoff
- Run `node --test tests/homepage-v2/*.test.mjs` (ensure 100% pass).
- Run `pnpm run test:assessment` (87/87 pass).
- Run `pnpm run build` (Next.js build exits 0).
- Run Chrome CDP capture script to produce updated video walkthroughs (`fundme-v2-walkthrough.mp4` and `.webm`) and 14 retina screenshots.
- Update visual audit artifact and verify that all ICP and IVP concerns are resolved.
