# PRD: FundMe Pitch Deck Roast & Investor Match Redesign (Anti-AI-Slop Standard)

## Overview
Transform FundMe Landing Page v2 (`/v2`) from a cluttered compliance directory into a high-converting, emotion-driven solution that attacks the founder's biggest pain point ("You spent weeks on your deck, but nobody opened it"), delivers the dream ("Get your deck grilled before the investors do, then connect with active investors"), fixes the broken navbar, replaces cheap initials with real SVG brand logos, and eliminates all cryptographic/jargon clutter using Emil Kowalski motion physics and Sonner toasts.

## Task 1: Streamlined Header & Pain-Point Hero Section
- Clean 4-link navbar (`The Roast`, `How It Works`, `Investors`, `Pricing`), currency toggle (`₹ / $`), sign in, and primary CTA `Roast My Deck Free →`.
- High-contrast hero attacking the deck ghosting pain point:
  - *"You spent weeks polishing your deck."* / *"Then nobody opened it. Or worse—they ghosted after slide 3."*
  - Value prop: *"Get grilled before the VCs grill you. Find fatal blind spots in your pitch deck, test your narrative against 1,000+ partner rejections, and connect with investors ready to write checks."*
- Floating accelerator badges with wide margins and Emil Kowalski physics.
- Quick-drop deck analyzer input with instant CTA and Sonner feedback.

## Task 2: Interactive Pitch Deck Roaster (VC Boom Elevation)
- Interactive widget letting founders click through 5 core slides (Problem, TAM/Market, Defensibility/Moat, Traction, Capital Ask).
- Shows: What Founders Wrote (wishful thinking) vs. What VCs Actually Think (unfiltered partner roast) vs. The High-Conviction Fix.
- Dynamic spring-driven Readiness Score dial (0–100) using `EMIL_SPRINGS.gaugeSpring`.
- Interactive quick-test input that simulates instant slide roasting with Sonner toast feedback.

## Task 3: 3-Step Solution Framework ("From Brutal Roast to Funded")
- Replace walls of text with 3 clear, digestible visual steps:
  - Step 1: The Brutal Roast (Slide-by-slide teardown exposing fatal red flags before your first partner meeting).
  - Step 2: The Narrative Re-Write (Transform hand-wavy claims into undeniable traction proof).
  - Step 3: Direct Investor Introductions (Curated submissions to check-writing funds once score is 80+).

## Task 4: Genuine Investor Network & Verified Brand SVGs
- Drop the bulky 6-criteria compliance checklist and all text-wall standards.
- Replace all placeholder colored text initials (`AA`, `SI`, `BV`, `100X`) with verified vector SVG marks (Peak XV Surge, YC, Techstars, Accel, Blume, 100X.VC).
- Stage and sector filters with clean, bite-sized fund cards (check sizes, sweet spots, check-matching CTA).

## Task 5: Simplified Transparent Pricing & Free Deck Roast Modal with Sonner
- Simple, transparent value proposition:
  - Free Tier: 1 Complete Deck Roast & Readiness Score (Free forever, 0 credit card).
  - Pro Launch Pack: ₹3,000 / $35 (Full teardown, rewrite recommendations, 15 curated investor introductions, 100% money-back guarantee).
- Free Deck Roast Modal with instant Sonner toast feedback (`toast.promise`) and zero crypto jargon.

## Task 6: Master Assembly, Test Verification & Visual Capture [COMPLETED]
- [x] Wire all revised components into `homepage-v2.tsx`.
- [x] Run full unit tests (`node --test tests/homepage-v2/*.test.mjs` 34/34 passing).
- [x] Run core assessment suite (`pnpm run test:assessment` 87/87 passing).
- [x] Run Next.js production build (`pnpm run build` exits 0).
- [x] Run Chrome CDP capture script to produce updated video walkthroughs and retina screenshots.
- [x] Update preview audit artifacts.
