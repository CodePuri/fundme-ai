# FundMe Design System & Motion Specification (Impeccable Standard)

> Standardized visual tokens, typography hierarchies, and motion parameters based on **Paul Bakaus's Impeccable Design Guidelines** and **Emil Kowalski's Animation on the Web**.

---

## 1. Palette & Surface Tokens

### Surfaces & Backgrounds
| Token Name | Hex Code | Purpose |
|---|---|---|
| `surface-base` | `#fcfaf7` | Warm, tactile paper canvas for main page background |
| `surface-subtle` | `#f6f1ea` | Recessed background for contrast bands & marquees |
| `surface-card` | `#ffffff` | Elevated interactive cards & simulator containers |
| `surface-accent` | `#faf5ee` | Subtle warm tint for pricing & callout modules |
| `surface-dark` | `#171513` | High-contrast footer, primary CTA buttons, badges |

### Typography & Ink
| Token Name | Hex Code | Contrast / Usage |
|---|---|---|
| `text-primary` | `#171513` | High-contrast headings, active labels (WCAG AAA on white) |
| `text-secondary` | `#645d54` | Body descriptions, explanations, subheadings |
| `text-muted` | `#8a8276` | Timestamps, character counters, secondary metadata |
| `text-brand` | `#ff6b3d` | High-energy primary orange accent for key action cues |
| `text-terracotta` | `#b15d37` | Deep warm terracotta for section eyebrows & badges |
| `text-success` | `#107e3e` | Verified status checkmarks & 100% money-back guarantee badges |

### Borders & Shadows
- **Borders:** `1px solid rgba(23, 21, 19, 0.08)` (subtle hairline borders with natural depth).
- **Surface Elevation (Soft):** `box-shadow: 0 4px 20px -2px rgba(18, 15, 11, 0.04)`
- **Interactive Card Elevation:** `box-shadow: 0 12px 36px -4px rgba(18, 15, 11, 0.07)`
- **Floating Accent Elevation:** `box-shadow: 0 20px 50px -6px rgba(18, 15, 11, 0.1)`

---

## 2. Typography Scale

- **Display Headline (Hero):**
  - Font: `var(--font-sans)` 700 weight, `clamp(2.6rem, 5.8vw, 4.4rem)`, `letter-spacing: -0.04em`, `line-height: 0.94`.
  - Editorial Accent: `var(--font-instrument)` 400 weight italic, `clamp(2.5rem, 5.6vw, 4.2rem)`, `letter-spacing: -0.03em`.
- **Section Heading (H2):**
  - `font-semibold`, `text-[36px] sm:text-[44px]`, `tracking-[-0.04em]`, `leading-[1.05]`.
- **Card Title (H3):**
  - `font-bold`, `text-[20px] sm:text-[24px]`, `tracking-[-0.025em]`.
- **Body Text:**
  - `font-normal`, `text-[15px] sm:text-[16px]`, `leading-[1.75]`, `text-[#645d54]`.
- **Eyebrow / Badge:**
  - `font-semibold`, `text-[11px]`, `uppercase`, `tracking-[0.2em]`, `text-[#b15d37]`.

---

## 3. Emil Kowalski Motion Budget & Spring Presets

All interactive motion is built with physics springs rather than linear or ease-in-out curves.

```typescript
export const SPRINGS = {
  // Snappy: For micro-interactions, buttons, tab pills, and toggle switches
  snappy: { type: "spring", stiffness: 400, damping: 30, mass: 0.6 },

  // Gentle: For card reveals, drawer slides, and modal entries
  gentle: { type: "spring", stiffness: 280, damping: 26, mass: 0.8 },

  // Bouncy: For completion checkmarks, celebration icons, and score counter bounces
  bouncy: { type: "spring", stiffness: 450, damping: 16, mass: 0.5 },

  // Micro: For tooltip positioning and cursor-follow glare
  micro: { type: "spring", stiffness: 550, damping: 35, mass: 0.4 },
};

// Custom Cubic-Bezier for view-based staggered entrances:
export const EASE_OUT = [0.16, 1, 0.3, 1];
```

### Strict Motion Rules:
1. **Never animate layout properties:** Strictly animate `transform` (`scale`, `translate`, `rotate`) and `opacity`.
2. **Keep interaction times sub-250ms:** Tap compression, hover lift, and toggle switches must resolve in under 250ms.
3. **Respect `prefers-reduced-motion`:**
   - Do NOT remove structural `initial` or `animate` props (prevents blank screen SSR hydration mismatches).
   - Conditionally set `transition: { duration: 0 }`.

---

## 4. Anti-AI-Slop Checklist

Before accepting any landing page component:
- [ ] Are all UI elements representing actual software functionality (e.g. real application answers, actual submission receipts, genuine directory logos)?
- [ ] Did we avoid generic colorful gradient blobs, neon blur rings, and stock 3D icons?
- [ ] Is every metric tied to a concrete fact (e.g. 15 submissions, ₹3,000, 4 categories, 1st filing free)?
- [ ] Is the money-back guarantee explicitly spelled out with exact refund SLA (pro-rata ₹200 or full refund in 7 business days)?
- [ ] Does the page compile cleanly with zero frame drops during scroll?
