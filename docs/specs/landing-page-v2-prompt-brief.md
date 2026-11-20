# FundMe Landing Page v2: Impeccable Motion Redesign Brief

> **Target Goal:** Create an updated, beautiful, high-converting, motion-rich version of the FundMe landing page (`tryfundme.in`), inspired by the design taste of Paul Bakaus's **Impeccable** framework and Emil Kowalski's **Animation on the Web** physics standards, synthesizing key conversion patterns from **VC Boom** and **Submitator**.

---

## 1. Design Philosophy & Craft Standards

### A. Anti-AI-Slop & Impeccable Standards ([github.com/pbakaus/impeccable](https://github.com/pbakaus/impeccable))
- **Intentionality over Templates:** No generic gradient blobs, fake 3D clay characters, or meaningless floating geometric shapes. Every visual element must represent real software, authentic evidence, or tactile data.
- **Typographic Rhythm & High Contrast:**
  - Headings: Crisp sans-serif (`var(--font-sans)`) paired with elegant editorial italic serif accents (`var(--font-instrument)`) for high-status emotional emphasis.
  - Body: High-contrast neutral tones (`#171513` text on `#fcfaf7` warm paper backgrounds, `#645d54` for secondary metadata).
  - Spatial Density: Generous breathing room (sections spaced 96px–128px on desktop), strict vertical rhythm, and consistent border radiuses (`12px` for small controls, `20px` for cards, `28px` for major containers).

### B. Emil Kowalski Motion Physics ([emilkowalski/skills](https://github.com/emilkowalski/skills))
- **Springs over Linear Easings:** Real-world motion has momentum, mass, and damping. Never use `linear` or sluggish `ease-in-out` for UI controls.
  - **Snappy Micro (Buttons, Toggles):** `stiffness: 400, damping: 30, mass: 0.6`
  - **Card Hover & Popovers:** `stiffness: 320, damping: 28, mass: 0.8`
  - **Page Section Reveals:** Custom cubic bezier `[0.16, 1, 0.3, 1]` (brisk start, long deceleration).
- **Composite-Only Properties:** Only animate `transform` (`scale`, `translate`, `rotate`) and `opacity`. Never animate `width`, `height`, `margin`, or `padding` to prevent browser layout reflows and frame drops (maintain solid 60/120fps).
- **Layout Transitions (`layoutId`):** Active category tabs, selection pill highlights, and filtering states must glide seamlessly between containers using Framer Motion `layoutId`.
- **Hydration Safeguard (Critical):** Never conditionally omit structural Framer Motion props (`initial`, `animate`, `whileInView`) on the client. To respect `prefers-reduced-motion`, set `transition: { duration: 0 }`.

---

## 2. Competitive Benchmarks & Interaction Drivers

### A. VC Boom (`vcboom.com`) Influences: Interactive Readiness Simulator
- **Hero Interactive Intake Mockup:**
  - Instead of a static text hero, founders see an interactive "Instant Readiness Diagnosis" widget.
  - Founders can paste their website URL or drag & drop a PDF pitch deck.
  - Live simulation displays progress across **7 VC investor evaluation dimensions**:
    1. *Team Credibility* (Technical depth, founder-market fit)
    2. *Market Size & TAM* (Expansion potential)
    3. *Wedge & Velocity* (Speed of iteration, initial traction)
    4. *Unit Economics* (Gross margins, payback)
    5. *Timing & Why Now* (Regulatory or technological inflection)
    6. *Defensibility* (Moats, network effects)
    7. *Narrative Clarity* (Does the deck pitch explain itself in 30 seconds?)
  - **Animated Radial Gauge:** A sleek circular SVG meter animating with physics springs from 0 to 86/100, accompanied by a numeric ticker (`useCountUp`).
  - **Actionable Gap Checklist:** Instant feedback showing 2 strengths and 1 critical gap to fix before submitting.

### B. Submitator (`submitator.com`) Influences: Directory Control & Verified Proof
- **4-Category Submission Matrix Picker:**
  - Interactive selector allowing founders to explore and toggle destinations across 4 distinct pillars:
    1. **Startup Directories** (Product Hunt, BetaList, SaaSHub, Launching Next, StartupBase)
    2. **Top Accelerators** (Y Combinator, Techstars, Antler, 500 Global)
    3. **Pre-Seed & Seed VCs** (Curated sector-matched active funds: Blume, 100X.VC, Surge)
    4. **Government Grants** (Startup India Seed Fund, MeitY TIDE 2.0, BIRAC BIG, DST NIDHI)
  - Interactive checkboxes with tactile spring checks and a live tally: *"15 of 15 Selected • Total Estimated Reach: 450,000+ Founders & Investors"*.
- **Tactile Delivery Proof Showcase:**
  - High-fidelity preview cards showing actual submission receipts:
    - Official YC application submission portal confirmation screen.
    - Product Hunt scheduled launch receipt.
    - Government grant tracking number and timestamped acknowledgement.
  - Interactive zoom / lightbox inspection on hover.
- **The 100% Money-Back Promise:**
  - Clear guarantee: *"If an agreed directory or program is not submitted to with verifiable proof (screenshots, receipts, portal references), you receive an immediate refund (pro-rata ₹200 per unsubmitted entry, or 100% full refund)."*

---

## 3. Commercial Positioning & Value Proposition

| Dimension | VC Boom (`vcboom.com`) | Submitator (`submitator.com`) | FundMe Launch Pack (`tryfundme.in`) |
|---|---|---|---|
| **Price** | $297 – $697 (~₹25,000 – ₹58,000) | $29 – $99 (~₹2,500 – ₹8,500) | **₹3,000 one-time** (~$35) |
| **Model** | One-time cold outreach campaign | Directory blasts | **15-Submission Pack (Non-expiring)** |
| **Destinations** | VC email list only | Startup directories only | **Directories + Accelerators + VCs + Grants** |
| **Execution** | Founder sends manual cold emails | Generic automated form spam | **Tailored packet + verified concierge submission** |
| **Delivery Proof** | None (self-sent) | Directory link dashboard | **Direct portal receipt, confirmation screenshot & tracking** |
| **Guarantee** | 7-day satisfaction policy | None | **100% Money-Back Guarantee on any unsubmitted entry** |
| **Free Tier** | Free deck grade | None | **1st complete filing tracked 100% free** |

---

## 4. Existing Project Assets & Brand Materials

### Program Brand SVGs (`/public/startup-program-brands/`):
- `y-combinator.svg`
- `techstars.svg`
- `500-global.svg`
- `google-for-startups-accelerator.svg`
- `surge.svg`
- `entrepreneurs-first.svg`
- `plug-and-play.svg`
- `seedcamp.svg`
- `sosv.svg`
- `t-hub.svg`
- `alchemist-accelerator.svg`
- `masschallenge.svg`

### Brand Assets (`/public/`):
- `fundme-logo.png`
- `og/fundme-og.png`

### Existing Shared Components to Reuse:
- `components/ui/brand-lockup.tsx`
- `components/public/homepage/program-mark.tsx`
- `lib/animations.ts` (contains `EASE_OUT`, `hoverLift`, `useCountUp`, `useInViewOnce`)
- `lib/hooks/use-safe-reduced-motion.ts`

---

## 5. Architectural Isolation & Safe Implementation Strategy

To protect the current production site and passing test suites, build the v2 landing page in complete isolation:

1. **Component Directory:** `components/public/homepage-v2/`
   - `motion-primitives.ts` — Spring presets, easing curves, cursor tilt math.
   - `interactive-hero-simulator.tsx` — VC Boom-style interactive 7-dimension deck & URL scorer.
   - `directory-matrix-picker.tsx` — Submitator-style 4-category live selector.
   - `verified-proof-showcase.tsx` — Realistic receipts, portal screenshots, money-back badge.
   - `value-comparison-scoreboard.tsx` — High-contrast matrix against VC Boom and Submitator.
   - `pricing-pack-card.tsx` — ₹3,000 for 15 submissions with 100% money back and free filing button.
   - `homepage-v2.tsx` — Master assembled page.
2. **Preview Route:** `app/v2/page.tsx`
   - Accessible immediately at `/v2` without authentication (must be listed in `lib/assessment/public-routes.ts`).
3. **Design Tokens Document:** `DESIGN.md` in repository root.
4. **Verification Requirement:**
   - Dedicated tests in `tests/homepage-v2/`.
   - `pnpm run test:assessment` passes (87/87).
   - `pnpm run build` exits 0 with zero static bundle leaks.
