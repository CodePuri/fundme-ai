# FundMe Design System & Motion Specification (Impeccable Standard)

> Standardized visual tokens, typography hierarchies, and motion parameters based on **Paul Bakaus's Impeccable Design Guidelines**, **Emil Kowalski's Animation on the Web**, and the **FundMe Taste Corrections Manifesto**.

---

## 1. Palette & Surface Tokens

### Surfaces & Backgrounds
| Token Name | Hex Code | Purpose |
|---|---|---|
| `surface-base` | `#fcfaf7` | Warm, tactile paper canvas for main page background |
| `surface-subtle` | `#f6f1ea` | Recessed background for contrast bands & marquees |
| `surface-card` | `#ffffff` | Elevated interactive cards & modal dialogs |
| `surface-accent` | `#faf5ee` | Subtle warm tint for pricing & callout modules |
| `surface-dark` | `#171513` | High-contrast footer, primary CTA buttons, badges |

### Typography & Ink
| Token Name | Hex Code | Contrast / Usage |
|---|---|---|
| `text-primary` | `#171513` | High-contrast headings, active labels (WCAG AAA on white) |
| `text-secondary` | `#645d54` | Body descriptions, explanations, subheadings |
| `text-muted` | `#8a8276` | Timestamps, character counters, secondary metadata |
| `text-brand` | `#ff6b3d` | High-energy primary orange accent for key action cues |
| `text-terracotta` | `#b15d37` | Deep warm terracotta for category tags & badges |
| `text-success` | `#107e3e` | Verified status checkmarks & 100% money-back guarantee badges |

### Borders & Shadows
- **Borders:** `1px solid rgba(23, 21, 19, 0.08)` (subtle hairline borders with natural depth).
- **Surface Elevation (Soft):** `box-shadow: 0 4px 20px -2px rgba(18, 15, 11, 0.04)`
- **Interactive Card Elevation:** `box-shadow: 0 12px 36px -4px rgba(18, 15, 11, 0.07)`
- **Floating Accent Elevation:** `box-shadow: 0 20px 50px -6px rgba(18, 15, 11, 0.1)`

---

## 2. Typography Scale & Hierarchy

- **Display Headline (Hero):**
  - Font: `var(--font-sans)` 700 weight, `clamp(2.6rem, 5.8vw, 4.4rem)`, `letter-spacing: -0.04em`, `line-height: 1.02`.
  - Editorial Accent: `var(--font-instrument)` 400 weight italic, `clamp(2.3rem, 5.2vw, 3.8rem)`, `letter-spacing: -0.025em`, `line-height: 1.08`.
- **Section Heading (H2):**
  - `font-bold` to `font-extrabold`, `text-[32px] sm:text-[44px] md:text-[48px]`, `tracking-[-0.035em]`, `leading-[1.1]`.
- **Card Title (H3/H4):**
  - `font-bold`, `text-[16px] sm:text-[18px]`, `tracking-[-0.02em]`.
- **Body Text:**
  - `font-normal`, `text-[15px] sm:text-[16.5px]`, `leading-[1.75]`, `text-[#645d54]`.
- **Eyebrow / Badge:**
  - `font-semibold`, `text-[10px] to [11px]`, `uppercase`, `tracking-[0.16em] to [0.2em]`.
- **The Kicker Pill Restraint Rule:**
  - Never stack repetitive decorative kicker pills over standard section headlines. Let the primary headline lead with confidence. Reserve pill badges strictly for interactive states or operational status.

---

## 3. The 8 Emil Kowalski Motion Categories

All animations follow physical dynamics rather than arbitrary duration-based eases.

```typescript
export const EMIL_SPRINGS = {
  // 1. Tactile Micro-Interactions (< 200ms): Buttons, checkboxes, toggles
  tactileTap: { type: "spring", stiffness: 450, damping: 28, mass: 0.8 },

  // 2. Spatial Continuity / Pill Snap: Tab switches, layoutId morphs, segmented pills
  pillSnap: { type: "spring", stiffness: 380, damping: 30, mass: 0.9 },

  // 3. Gauge & Mechanical Progress: Dial needles, percentage bars, score meters
  gaugeSpring: { type: "spring", stiffness: 140, damping: 18, mass: 1.2 },

  // 4. Drawer & Modal Presentation: Smooth sliding drawers, lightbox backdrops
  drawerSlide: { type: "spring", stiffness: 260, damping: 26, mass: 1.0 },

  // 5. Organic Ambient Oscillation: Gentle floating badges, soft hero motion
  floatingDrift: { type: "spring", stiffness: 180, damping: 14, mass: 0.6 },
};
```

### The 8 Rules:
1. **Physics & Springs Over Durations:** Real objects have mass and damping. Use springs (`stiffness`, `damping`, `mass`) to eliminate artificial robotic easing.
2. **Strict Time Budget (< 200ms):** Direct manipulation (hover lifts, clicks, toggle switches) must settle within 200ms to preserve immediate tactile responsiveness.
3. **Spatial Continuity & `layoutId`:** Elements transitioning between states (such as active category tabs or modal step indicators) must morph fluidly via Framer Motion `layoutId` rather than unmounting and blinking.
4. **Decouple Ambient Drift from Interactive Springs:** When rendering floating elements (such as hero accelerator cards), keep ambient continuous motion (`y: [0, -6, 0]`) on an outer container and interaction physics (`whileHover={{ y: -8, scale: 1.05 }}`) on an inner child to prevent keyframe fighting.
5. **Perceived Performance & Stagger:** Staggered reveals (`staggerChildren: 0.08`, `delayChildren: 0.05`) direct founder eye flow without causing cognitive overload or scroll latency.
6. **Composite-Only Properties:** Strictly animate `transform` (`translate3d`, `scale`, `rotate`) and `opacity`. Never animate `width`, `height`, `margin`, `padding`, or `top/left` to prevent CPU layout reflows.
7. **Hydration Safety (`prefers-reduced-motion`):**
   - NEVER conditionally remove `initial` or `animate` props based on browser-only state. Stripping props during hydration leaves components permanently invisible (`opacity: 0`).
   - Fix: Use `<MotionConfig reducedMotion="user">` or set `transition: { duration: 0 }`.
8. **Intentional Delight & Restraint:**
   - Reserve celebratory micro-effects (`triggerConfettiBurst`) strictly for high-value user milestones (completing 15 target selections, claiming free filing).
   - Never use arcade gamification, bouncy sound effects, or gimmicky AI-demo widgets.

---

## 4. Synthesized Taste Corrections Manifesto

1. **Confident Human Voice:** Speak directly founder-to-founder. Zero fake profound questions (*"What if funding wasn't broken?"*), zero binary contrast tropes (*"While others... we..."*), and zero buzzword soup.
2. **Strictly Banned AI Slop:**
   - Words strictly banned: `leverage`, `foster`, `delve`, `supercharge`, `transformative`, `realm`, `beacon`, `game changer`, `institutional FOMO`, `autonomous capital OS`.
   - Framing: Replace AI claims with concrete human actions: *"Our concierge reviews your deck, logs into official portals, and submits complete tailored packets with verifiable receipts."*
3. **Absolute Domain Truth:**
   - YC is submitted strictly at `apply.ycombinator.com` (never Hacker News).
   - YC has no public API; receipts are logged via cryptographic SHA-256 digest into an immutable audit docket.
   - SHA-256 hashes must be authentic; never display the empty string hash `e3b0c44...`.
   - Government schemes must be differentiated: MeitY TIDE 2.0 vs MeitY GENESIS; DST NIDHI-PRAYAS prototyping grant vs DST NIDHI-EIR fellowship.
4. **Restrained Operational Urgency:**
   - Drop drop-shipper flame icons and artificial scarcity timers.
   - Frame capacity operationally: *"Intake Capacity: 4 of 15 slots open for this weekly batch to preserve our 7-day verification SLA."*
5. **Authentic Program Marks:**
   - Always use official, high-resolution SVG marks via `ProgramMark` / `getStartupProgramBrand` for accelerators, VCs, and grant schemes.
   - Monograms must render with brand colors, not arbitrary placeholders.
