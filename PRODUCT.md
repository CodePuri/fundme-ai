# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Early-stage founders, indie builders, and seed-stage teams (India and global) preparing to pitch or apply to startup accelerators (Y Combinator, Techstars, Antler, Peak XV Surge, 500 Global), government grants (Startup India Seed Fund Scheme, MeitY TIDE 2.0, BIRAC BIG), cloud perks, launch directories, and pre-seed/seed VCs.

## Product Purpose

Help founders stress-test their pitch deck and startup positioning before investors reject them, uncover evidence gaps and narrative contradictions, match with verified open capital and non-dilutive grants, benchmark answers against real accepted applications, and execute verifiable directory/program submissions under a 48-hour concierge SLA.

## Positioning

Stop pitching blind: combine an evidence-grounded AI pitch deck & URL diagnostic (`/api/roast` + `/assessment`), an audited 43-record capital & grant inventory, real accepted-application benchmarks (Airbnb/Dropbox YC answers + grant standards), and a turnkey ₹3,000 ($35) 15-submission concierge engine with verifiable `/proof` dockets and a 100% money-back guarantee on unsubmitted targets.

## Operating Context

Founders arrive via direct URL or organic search with scattered startup links (website, DocSend/Canva/PDF deck, summary), little patience for long intake questionnaires or generic hype, and distrust of fabricated AI scorecards or scraped cold-email lists. Primary journey: instant hero input/PDF diagnostic -> interactive slide-by-slide roast & rewrite -> verified grants/accelerators/VC/perks exploration & Submitator launch queue -> Clerk sign-in (`/app/matches`, `/app/roast`) -> Razorpay ₹3,000 / $35 Launch Pack or 1st free concierge filing.

## Capabilities and Constraints

- Live `/api/roast` endpoint supporting website URL analysis, startup summary critique, multi-page PDF text ingestion (up to 25MB), inline shareable tokens, and YC answer benchmarking (`mode: "yc-benchmark"`).
- Live `/api/applications/submit-batch` endpoint for Submitator concierge filings across curated directories and accelerator portals with 48-hour SLA tracking and verifiable proof dockets.
- Audited catalog (`51` live catalog entries via `loadPublicCatalog()` covering grants, accelerators, seed VCs, startup perks, and launch directories).
- Clerk authentication (`@clerk/nextjs`), PostHog/GA telemetry, Sonner toast notifications (`richColors`, `closeButton`, idempotent IDs), Razorpay checkout (`/app/settings?checkout=pack&currency=inr|usd`), and Cloudflare Turnstile verification.
- Strictly zero invented customer testimonials or fabricated raise claims. Illustrative teardown examples and sample dockets must remain clearly presented as diagnostic examples/benchmarks.
- Core build configs (`next.config.ts`, `package.json`, `tsconfig.json`, `postcss.config.mjs`) remain untouched; Framer Motion hydration rules forbid conditionally stripping structural motion props between SSR and client.

## Brand Commitments

- **Name & Lockup:** `fundme` (`BrandLockup` mark + wordmark).
- **Original Page Architecture (retained by owner instruction):** Warm parchment editorial aesthetic (`#f6f1ea` / `#fcfaf7` canvas, `#eee3d6` recessed sand marquee band, `#f1e8dc` stats band, `#171513` charcoal ink, `#ff6b3d` / `#bd4e28` signal orange-terracotta accent), `Geist Sans` for UI/headlines/tabular metrics paired with `Instrument Serif` italic strictly for one editorial turn in headlines/close, floating angled accelerator program badges (`HeroFloatingCards` with official `ProgramMark` SVGs) framing the hero margins, continuous `LogoRailSection` marquee, `StatsStrip`, interactive product proof console, transparent ₹3,000 / $35 Launch Pack pricing, clean FAQ accordion, and warm architectural `One startup. Many applications.` closing band.
- **Voice & Anti-Slop:** Direct founder-to-founder tone; strictly banned buzzwords (`leverage`, `foster`, `delve`, `supercharge`, `transformative`, `realm`, `beacon`, `game changer`, `autonomous capital`, `bespoke`); zero repetitive section pill kickers (`Craft Floor` compliance).

## Evidence on Hand

- Live Next.js codebase (`components/public/homepage/public-homepage.tsx` V1 reference, `components/public/homepage-v2/*`, `DESIGN.md`, `app/api/roast`, `app/api/applications/submit-batch`).
- Official program SVGs (`lib/startup-program-brands.ts`, `components/public/homepage/program-mark.tsx`) and fund SVGs (`FundBrandMark`).
- Historical public YC application answers (`winning-applications-data.ts`: Airbnb, Dropbox) and live catalog (`lib/opportunities/inventory.ts`).
- *Absence:* No verified third-party customer raise quotes exist on disk; synthetic/fabricated founder testimonials (`founder-testimonials-data.ts`) must not be presented on the public homepage as verified customer case studies.

## Product Principles

1. **Original Architecture, Zero Regression:** Restore and elevate FundMe's signature editorial parchment world and floating-cards composition rather than generic SaaS card boxes.
2. **Prove Immediately, Don't Pad:** Show the real pitch-deck roast, slide rewrite, live capital match, and Submitator workflow directly without repeating the same story across 11 card walls.
3. **Calm Conviction Over Loud Slop:** Delete decorative eyebrow pills above headings, flame-emoji vanity tickers, nested bordered boxes, and unverified marketing copy.
4. **Honest Commercial Mechanics:** Keep INR/USD (`₹3,000` / `$35`) switching, non-expiring credits, 1st free submission/roast, and 48h 100% money-back SLA transparent and clickable.

## Assumptions Marked `[inferred]`

- `[inferred]` The owner selected restoring the original V1 editorial band pacing (`LogoRailSection`, `StatsStrip`, warm `#f6f1ea`/`#eee3d6`/`#f1e8dc` alternation, Floating Cards Hero with `Instrument Serif`, and `One startup. Many applications.` closing band) consolidated with V2's working interactive capabilities (Roast + Slide Diff, Grants/Funds + YC Benchmark Vault, Submitator Engine, INR/USD Pricing, FAQ, FreeFilingModal) rather than keeping 11 separate stacked card walls or fabricated testimonials.
- `[inferred]` Session proceeds code-first (not persisted to `.impeccable/config.json`) per unattended completion directive.
