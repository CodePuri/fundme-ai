---
name: FundMe
description: Warm parchment editorial diagnostic and concierge filing system for early-stage founders.
colors:
  terracotta-primary: "#bd4e28"
  terracotta-hover: "#a64122"
  terracotta-tag: "#b15d37"
  obsidian-ink: "#171513"
  muted-ink: "#5f584f"
  secondary-ink: "#645d54"
  parchment-paper: "#f6f1ea"
  warm-white: "#fcfaf7"
  pure-white: "#ffffff"
  roast-parchment: "#f8f3ec"
  cream-tint: "#faf5ee"
  sand-recessed: "#eee3d6"
  clay-warm: "#f1e8dc"
  hairline-border: "rgba(23, 21, 19, 0.08)"
  border-parchment: "#e7ddd0"
  border-sand: "#e3d6c7"
  border-clay: "#d9cebf"
  crimson-critical: "#a33b1d"
  emerald-verified: "#107e3e"
  emerald-bright: "#34d399"
  amber-warning: "#d97706"
typography:
  display:
    fontFamily: "Geist Sans, Inter, sans-serif"
    fontSize: "clamp(2.4rem, 5.2vw, 4.1rem)"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.045em"
  display-serif:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(2.15rem, 4.5vw, 3.65rem)"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Geist Sans, Inter, sans-serif"
    fontSize: "clamp(1.875rem, 3.2vw, 2.75rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Geist Sans, Inter, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist Sans, Inter, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0em"
  label:
    fontFamily: "Geist Sans, Inter, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.33
    letterSpacing: "0.05em"
  metric:
    fontFamily: "Geist Sans, Inter, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.04em"
    fontFeature: "tnum"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.6875rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0em"
rounded:
  md: "8px"
  lg: "12px"
  xl: "16px"
  2xl: "24px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "64px"
  3xl: "96px"
components:
  button-primary:
    backgroundColor: "{colors.terracotta-primary}"
    textColor: "{colors.pure-white}"
    rounded: "{rounded.full}"
    padding: "10px 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.terracotta-hover}"
    textColor: "{colors.pure-white}"
  button-ink:
    backgroundColor: "{colors.obsidian-ink}"
    textColor: "{colors.pure-white}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.pure-white}"
    textColor: "{colors.obsidian-ink}"
    rounded: "{rounded.xl}"
    padding: "12px 20px"
    height: "44px"
  card-surface:
    backgroundColor: "{colors.pure-white}"
    textColor: "{colors.obsidian-ink}"
    rounded: "{rounded.2xl}"
    padding: "32px"
  card-pro-dark:
    backgroundColor: "{colors.obsidian-ink}"
    textColor: "{colors.pure-white}"
    rounded: "{rounded.2xl}"
    padding: "32px"
  input-field:
    backgroundColor: "{colors.pure-white}"
    textColor: "{colors.obsidian-ink}"
    rounded: "{rounded.lg}"
    padding: "8px 14px"
    height: "44px"
  chip-status-verified:
    backgroundColor: "{colors.pure-white}"
    textColor: "{colors.emerald-verified}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  nav-header:
    backgroundColor: "{colors.parchment-paper}"
    textColor: "{colors.muted-ink}"
    height: "64px"
    padding: "0 32px"
---

# Design System: FundMe

## Overview

**Creative North Star: "The Editorial Pitch Docket"**

FundMe's visual system pairs the tactile warmth of archival parchment paper with the crisp, hairline-ruled precision of an investment committee docket. Surfaces alternate softly between warm cream paper, recessed sand, and muted clay rather than relying on heavy drop shadows or neon SaaS gradients, giving early-stage founders an environment that reads like an authoritative memo rather than a marketing template.

Every element earns its presence through operational proof. Crisp `Geist Sans` headings and `tabular-nums` readiness scores ground quantitative evidence, while a single italic `Instrument Serif` phrase breaks the typographic rhythm at the exact moment a founder recognizes their pitch problem—in the hero thesis and the architectural closing statement. Official accelerator and grant vector marks frame the margins and anchor opportunity cards without decorative clutter or pill-kicker noise above headlines.

**Key Characteristics:**
- Warm tonal parchment hierarchy stepping cleanly from pure white interactive cards across five subtle paper tones down to recessed sand.
- Confident `Geist Sans` geometric display headlines paired with one restrained italic `Instrument Serif` editorial inflection.
- High-contrast obsidian ink (`#171513`) for primary copy and active controls, paired with terracotta (`#bd4e28`) strictly for primary conversion actions.
- Hairline `rgba(23, 21, 19, 0.08)` borders and internal `divide-y` rules replacing nested bordered boxes inside dense panels.
- Physics-driven `EMIL_SPRINGS` micro-interactions coupled with hydration-safe reduced motion (`<MotionConfig reducedMotion="user">` and `useSafeReducedMotion`).

## Colors

The palette is built on tactile light-mode parchment neutrals anchored by obsidian charcoal ink, warm terracotta action cues, and disciplined crimson and emerald proof states.

### Primary
- **Terracotta Primary** (`colors.terracotta-primary`): Reserved for primary conversion CTAs (`Roast My Deck Free`, `Get Grilled Free`, `Start Free Assessment & Roast`, `Get 15 Filings`), the italic hero emphasis line, focus rings (`--focus-ring`), text selection tint (`18%` opacity), and active docket callouts.
- **Terracotta Hover** (`colors.terracotta-hover`): Solid hover fill (`160ms–180ms` transition) on all primary terracotta buttons (`--button-primary-bg-hover`).
- **Obsidian Ink** (`colors.obsidian-ink`): Primary headings, active segmented-tab backgrounds, featured dark Pro Launch Pack card surface, mobile sticky conversion bar, and direct execution buttons (`Check Match & Roast`, `Compare My Answer`).

### Secondary
- **Terracotta Tag** (`colors.terracotta-tag`): Category badge ink paired with cream-tint pill surfaces on grant, accelerator, and syndicate opportunity cards.
- **Verification Emerald** (`colors.emerald-verified`): Readiness scores `>= 80`, winning signal checklists, open portal availability pills, domain rating badges, and live teardown ready badges (`10%` tint background on light surfaces).
- **Bright Emerald on Dark** (`colors.emerald-bright`): SLA confirmation icons, term-sheet rewrite accents, and mobile sticky guarantee labels placed on obsidian `#171513` surfaces.
- **Critical Crimson** (`colors.crimson-critical`): Red flag alerts, fatal deal-killer callouts, error states (`--status-critical`), and `Needs Quantification` warnings (`10%` tint background on light surfaces).
- **Caution Amber** (`colors.amber-warning`): Mid-band gauge stroke (`65–79` readiness score), closed cycle status pills, and Pro SLA clock highlights on dark backgrounds.

### Neutral
- **Pure White** (`colors.pure-white`): Elevated interactive surfaces including the hero URL/PDF composer pill, teardown cards, segmented control tracks, FAQ items, and opportunity cards.
- **Warm White** (`colors.warm-white`): Alternating section canvas for `#funding-pillars` and `#directory-engine`, modal shells, and secondary filter buttons.
- **Parchment Paper** (`colors.parchment-paper`): Default public surface (`[data-theme="public"] --bg`), sticky `64px` top navigation bar (`95%` opacity with backdrop blur), `#hero`, `#faq`, and main elevated content wrapper (`rounded-b-[40px]`).
- **Roast Parchment** (`colors.roast-parchment`): Recessed background band for the `#roast` interactive slide teardown section.
- **Cream Tint** (`colors.cream-tint`): Pricing section band (`#pricing`), guarantee banner container, and secondary pill chip backgrounds.
- **Warm Clay** (`colors.clay-warm`): Outcome stats strip (`2.4 min`, `51`, `₹3,000`, `48h SLA`) and the `#winning-vault` benchmarking band.
- **Recessed Sand** (`colors.sand-recessed`): Ecosystem marquee logo rail band (`LogoRail`), page root underlay beneath the lifted `<main>` frame, and architectural closing footer (`FUNDME` watermark at `4.5%` ink opacity).
- **Muted Ink** (`colors.muted-ink`): Body paragraphs, section intros, navigation links, footer directory columns, and secondary explanations.
- **Secondary Ink** (`colors.secondary-ink`): Micro-labels, input placeholders, secondary timestamps, and muted icon strokes.
- **Hairline & Band Borders** (`colors.hairline-border`, `colors.border-parchment`, `colors.border-sand`, `colors.border-clay`): Subtle `1px` borders framing elevated cards, internal `divide-y` rows, and full-bleed band transitions.

### Named Rules
**The Terracotta Anchor Rule.** Terracotta (`colors.terracotta-primary`) belongs strictly to primary conversion actions and focal editorial accents; secondary toggles, active tabs, and structural controls stay obsidian (`colors.obsidian-ink`) so primary CTAs always command immediate hierarchy.

**The Single-Surface Ink Rule.** Dark obsidian surfaces (`colors.obsidian-ink`) are reserved for the featured Pro Launch Pack card, the dark slide-rewrite comparator, active segmented tabs, and the mobile bottom bar; the surrounding page remains light parchment paper.

## Typography

**Display Font:** `Geist Sans` (fallback `Inter, sans-serif`)
**Body Font:** `Geist Sans` (fallback `Inter, sans-serif`)
**Editorial Accent Font:** `Instrument Serif` italic (fallback `Georgia, serif`)
**Mono Font:** System monospace stack via Tailwind `font-mono` (`Geist Mono` is not yet loaded in `app/layout.tsx`)

**Character:** Tight geometric sans-serif headings (`-0.035em` to `-0.04em` tracking) carry crisp founder-to-founder authority, softened by one lyrical `Instrument Serif` italic turn that gives diagnostic empathy without sacrificing scannability.

### Hierarchy
- **Display** (`700`, `clamp(2.15rem, 4.1vw, 3.35rem)`, `1.04` line-height, `-0.04em` tracking): Primary hero `<h1>` line and footer closing headline (`clamp(2.5rem, 5.4vw, 4.4rem)`, `0.98` line-height).
- **Display Serif** (`400` italic, `clamp(2.05rem, 3.9vw, 3.15rem)`, `1.08` line-height, `-0.02em` tracking): Single editorial inflection line inside hero `<h1>` and closing `<h2>` (`Many applications.`).
- **Headline** (`700`, `30px` mobile / `44px` desktop, `1.08` line-height, `-0.035em` tracking): Centered section `<h2>` headings (`text-balance`) leading directly without eyebrow pills.
- **Title** (`700`–`800`, `16px`–`24px`, `1.25` line-height, `-0.02em` tracking): Card titles, modal headers, tier names, and 3-column summary headings (`17px`, `600`).
- **Body** (`400`, `16px`–`17px` section intros / `14px` card copy, `1.55`–`1.65` line-height): Max measure capped around `460px`–`672px` (`max-w-2xl`) for balanced reading.
- **Label** (`600`–`700`, `10px`–`12px`, uppercase or compact UI, `0.05em`–`0.2em` tracking): Program sublabels, segmented controls, form labels, and table column headers.
- **Metric** (`700`–`900`, `34px` stats / `48px` pricing / `36px` readiness dial, `1.0` line-height, `tabular-nums`): All numeric scores, pricing totals (`₹3,000` / `$35`), and domain ratings.
- **Mono** (`700`, `11px`–`14px`, `1.3` line-height): Docket codes (`docketCode`), active target URLs/filenames, slide numbers, pillar counts, and `/proof/[docketId]` paths.

### Named Rules
**The One-Turn Serif Rule.** Use italic `Instrument Serif` strictly for a single contrasting clause inside a display headline (`Hero` and `Footer`); never mix serif into body copy, card titles, buttons, or multi-sentence paragraphs.

**The No-Kicker Headline Rule.** Section `<h2>` headings stand clean without stacked pill eyebrows above them; uppercase micro-labels belong strictly inside cards, marquee strip headers, and form metadata.

**The Tabular Numerals Rule.** Every readiness score, price figure, currency toggle, timer SLA, and domain rating sets `font-variant-numeric: tabular-nums` (`tabular-nums`) to eliminate layout jitter across interactive toggles.

## Layout

Homepage composition uses a full-bleed alternating warm-band stack wrapped in a `<main>` parchment shell (`rounded-b-[28px] sm:rounded-b-[40px]`) that sits visually over the recessed sand `<footer>` (`z-10` lift). Containers scale gracefully by role: `1340px` (`max-w-[1340px]`) for the hero canvas so 4 wide peripheral floating accelerator badges sit outside the centered `780px` copy column at `xl` (`>=1280px`), `1240px` for the sticky `64px` header and marquee strip, `1180px` for interactive workbench sections (`Roast`, `Funding Pillars`, `Winning Vault`, `Submitator`, `Stats Strip`, `Footer`), `1024px` (`max-w-5xl`) for 2-tier pricing, and `768px` (`max-w-3xl`) for FAQ accordions.

Responsive breakpoints follow Tailwind defaults (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`):
- **Mobile (`< 640px`):** `HeroFloatingCards` hide cleanly, hero composer stacks input + PDF trigger over full-width submit CTA, `SlideRewriteComparator` auto-defaults from `side-by-side` to `after` (`Partner-Ready`), and a sticky dark bottom conversion bar (`z-40`) anchors `15 Filings for ₹3,000` with `44px` minimum tap targets (`min-h-11`).
- **Tablet (`768px–1279px`):** `HeroFloatingCards` transition to compact `48px` square emblem badges at `lg` (`1024px–1279px`), pricing/opportunity cards form `2`-column grids (`md:grid-cols-2`), and desktop header navigation activates at `md` (`768px`).
- **Desktop (`>= 1280px`):** Four compact titled `HeroFloatingCards` frame the wide hero margins (`Y Combinator`, `Google for Startups`, `Techstars`, `AWS Activate`), the stats strip opens into a `4`-column horizontal grid with right hairline dividers, and workbenches split `8/4` (`Roast`), `5/7` (`Winning Vault`), and `6/6` (`Submitator`).

Section vertical rhythm maintains `64px` (`py-16`) on mobile and `96px` (`sm:py-24`) on desktop, with `40px`–`48px` (`mb-10 sm:mb-12`) breathing room below centered headers.

### Named Rules
**The Tonal Band Cadence Rule.** Full-bleed sections never stack identical background hexes back-to-back: `#f6f1ea` (Hero) -> `#eee3d6` (Marquee) -> `#f1e8dc` (Stats) -> `#f8f3ec` (Roast) -> `#fcfaf7` (Funding Pillars) -> `#f1e8dc` (Winning Vault) -> `#fcfaf7` (Submitator) -> `#faf5ee` (Pricing) -> `#f6f1ea` (FAQ) -> `#eee3d6` (Footer).

## Elevation & Depth

FundMe conveys depth primarily through warm tonal layering and crisp hairline strokes rather than dark floating shadows. Elevated white cards sit softly on warm parchment bands with low-opacity warm-umber shadows (`rgba(18, 15, 11, 0.04–0.16)`), reserving deeper lift solely for the hero input composer, floating peripheral badges, the dark Pro Launch Pack tier, and the `<main>` bottom edge lifting over the footer.

### Shadow Vocabulary
- **Card Subtle** (`box-shadow: 0 4px 20px rgba(18, 15, 11, 0.04)` / `0 4px 24px rgba(18, 15, 11, 0.04)`): Resting elevation for white pricing and opportunity cards.
- **Marquee Pill** (`box-shadow: 0 6px 20px rgba(18, 15, 11, 0.04)`): Resting lift for continuous ecosystem logo cards on sand `#eee3d6`.
- **Floating Badge** (`box-shadow: 0 10px 28px rgba(18, 15, 11, 0.07)` expanding to `0 16px 40px rgba(18, 15, 11, 0.11)` on hover): Peripheral tilted `HeroFloatingCards`.
- **Hero Composer** (`box-shadow: 0 14px 40px rgba(18, 15, 11, 0.08)`): Single hero URL/PDF diagnostic bar, anchored with a `4px` terracotta focus ring (`rgba(189, 78, 40, 0.08)`) on `:focus-within`.
- **Workbench Card** (`box-shadow: 0 16px 40px rgba(18, 15, 11, 0.06)`): Roast teardown card, readiness gauge container, and hovered opportunity cards (`0.08` opacity).
- **Pro Pack Elevated** (`box-shadow: 0 20px 50px rgba(18, 15, 11, 0.16)`): Featured dark `15 Submissions Pack` card.
- **Main Bottom Lift** (`box-shadow: 0 24px 60px rgba(18, 15, 11, 0.08)`): Signature `<main>` curved bottom edge casting soft separation onto the recessed sand footer.

### Named Rules
**The Hairline Docket Rule.** Inside cards and inspection panels, separate logical blocks (`Founder Claim`, `Partner Roast`, `Recommended Fix`, `Deal Killers`, `Submitted Dockets`) with `1px` `divide-y` `rgba(23, 21, 19, 0.08)` hairlines rather than wrapping each sub-block inside nested bordered cards.

## Shapes

Corner radii follow a clean stepped progression from sharp internal tabs (`8px`–`12px`) to generous container envelopes (`16px`–`24px`) and true pills (`9999px`) for primary conversion buttons. Brand emblems in `ProgramMark` compute squircle rounding proportionally as `max(12px, round(size * 0.32))` (`12px` at `36px` icon size, `14px` at `44px` card size) framed by an `8%` black hairline stroke. Peripheral floating hero cards carry gentle alternating tilts (`-6deg`, `4deg`, `-3deg` left; `5deg`, `-4deg`, `3deg` right) with ambient sinusoidal oscillation decoupled onto outer motion wrappers while hover lifts (`y: -6`, `scale: 1.04`) run on inner wrappers via `EMIL_SPRINGS.tactileTap`.

## Components

Every interactive control enforces a `44px` minimum touch target (`min-h-11`), crisp hover/active tactile compression (`active:scale-[0.97]`), and hydration-safe `EMIL_SPRINGS` physics (`<MotionConfig reducedMotion="user">`).

### Buttons
- **Shape:** Full pill (`9999px` radius) for global conversion CTAs (`header`, `hero`, `guarantee strip`, `footer`, `mobile sticky bar`); `16px` (`rounded-2xl`) for full-width card/modal execution CTAs.
- **Primary:** Terracotta `#bd4e28` background, `#ffffff` text (`600`–`700`, `12px`–`14px`), padding `10px 24px` (`px-6 py-2.5`) with trailing `ArrowRight` icon (`14px`–`16px`).
- **Hover / Focus:** Transitions to `#a64122`, compresses to `scale(0.97)` on press, and exposes a `2px` `#bd4e28` `:focus-visible` outline (`2px` offset).
- **Obsidian / Secondary:** Solid `#171513` with white text for workbench execution (`Check Match & Roast`, `Compare My Answer`, `Queue Verified Submissions`) and active tabs; pure white `#ffffff` with `rgba(23, 21, 19, 0.15)` border for secondary actions (`Browse Open Programs`, `1st Free Target`, `Claim 1st Filing Free`).

### Chips
- **Style:** Full pill (`9999px` radius) or compact tag (`6px` radius, `rounded-md`) using `10%` semantic color tints (`emerald` open/verified, `crimson` fatal/red flags, `terracotta` active analysis/batch tags, `cream-tint` category tags).
- **State:** Active currency/pillar/view-mode toggles slide an obsidian `#171513` indicator pill beneath white label text using `EMIL_SPRINGS.pillSnap` (`stiffness: 380, damping: 30, mass: 0.9`).

### Cards / Containers
- **Corner Style:** `24px` (`rounded-3xl`) for primary workbench panels, opportunity cards, pricing tiers, and modal dialogs; `16px`–`18px` (`rounded-2xl` / `rounded-[18px]`) for FAQ accordions, vault list items, and floating badges.
- **Background:** Pure white `#ffffff` on light parchment bands; `#171513` with `1px` `rgba(189, 78, 40, 0.6)` border for the featured Pro tier.
- **Shadow Strategy:** Soft warm rest elevation (`0 4px 24px rgba(18, 15, 11, 0.04)`) lifting slightly (`-4px` Y via `tactileTap`) on opportunity cards.
- **Border:** `1px solid rgba(23, 21, 19, 0.08)` (`0.09` on key workbench frames).
- **Internal Padding:** `24px` mobile / `32px` desktop (`p-6 sm:p-8`) with `divide-y` internal rules.

### Inputs / Fields
- **Style:** Pure white `#ffffff` surface, `12px` (`rounded-xl`) border radius (`9999px` on desktop hero composer bar), `1px solid rgba(23, 21, 19, 0.15)` stroke (`0.11` on hero composer), `44px` minimum height, `16px` mobile / `14px` desktop text to prevent iOS auto-zoom.
- **Focus:** Border shifts to `#bd4e28` (`45%` opacity on hero pill) paired with a `4px` `rgba(189, 78, 40, 0.08)` outer ring on the hero bar.
- **Error / Disabled:** Validation errors display a `rounded-2xl` `#faf5ee` alert box bordered at `rgba(163, 59, 29, 0.3)` with `#a33b1d` text; disabled buttons clamp to `50%` opacity.

### Navigation
- **Style:** Sticky `64px` (`h-16`) `#f6f1ea/95` bar with `backdrop-blur-md` and `1px` `#e7ddd0` bottom hairline; `BrandLockup` (`sm` `116px` width) left, four `13.5px` `font-semibold` `#5f584f` links center (`hover:text-[#171513]`), Clerk auth (`Sign In` or `Dashboard`) + single terracotta CTA (`Roast My Deck`) right.
- **Mobile Treatment:** Collapses at `<768px` (`md:hidden`) to a `44x44px` menu toggle opening a `#f6f1ea` border-top drawer with `44px` row targets, currency toggle, and Clerk dashboard/sign-in actions, complemented by the fixed `sm:hidden` `#171513/95` bottom CTA bar.

### Signature Components
- **`HeroFloatingCards` & `ProgramMark`:** Four wide peripheral tilted cards (`xl` compact titled `rounded-2xl` badges without subtitle clutter, `lg` compact `48px` square emblems) rendering curated brand SVGs (`lib/startup-program-brands.ts`) or inline geometric SVG emblems (`AWS`, `Antler`, `Microsoft`, `NVIDIA`, shield/check variants) inside squircles.
- **`DeckRoasterWidget` & Radial Gauge:** Sector archetype switcher + slide selector tabs + single hairline-divided teardown card paired with an animated `160x160px` SVG readiness ring (`strokeDasharray: 251.2`, `EMIL_SPRINGS.gaugeSpring`) and dark `#171513` `SlideRewriteComparator` (`Before / Side-by-Side / After` diff).
- **`SubmitatorEngine`:** Left selectable directory card grid (`DR` badges, `aria-pressed` terracotta ring selection) paired with a right `Verified Submission Docket` intake form generating live `/proof/[docketId]` rows.

## Do's and Don'ts

### Do:
- **Do** preserve the exact alternating warm parchment band sequence (`#f6f1ea` -> `#eee3d6` -> `#f1e8dc` -> `#f8f3ec` -> `#fcfaf7` -> `#f1e8dc` -> `#fcfaf7` -> `#faf5ee` -> `#f6f1ea` -> `#eee3d6`) separated by `1px` borders.
- **Do** keep section `<h2>` headings clean and direct without pill eyebrows or numbered `01 / 02 / 03` prefixes above them.
- **Do** use `#bd4e28` (`#a64122` hover) for all primary conversion CTAs and `#171513` for active tabs, segmented switches, and secondary execution actions.
- **Do** separate subsections inside cards using `divide-y` `rgba(23, 21, 19, 0.08)` hairlines rather than nesting bordered boxes inside bordered cards.
- **Do** enforce `min-h-11` (`44px`), `tabular-nums` on all numeric scores/prices/metrics, and `<MotionConfig reducedMotion="user">` + `useSafeReducedMotion()` (never stripping `initial`/`animate` props conditionally).
- **Do** render official program icons through `ProgramMark` and `BrandLockup` with geometric SVG fallbacks instead of placeholder initials or emoji.

### Don't:
- **Don't** introduce legacy signal-orange `#ff6b3d` on new buttons or badges, and don't add decorative pill kickers, flame-emoji vanity tickers, or fabricated customer quotes/raise metrics.
- **Don't** apply italic `Instrument Serif` to body text, card titles, form labels, or multiple lines per headline lockup.
- **Don't** use one-sided vertical accent bars (`border-l-2`), Unicode glyphs (`✓`, `✕`) in place of drawn SVG icons, or hard offset shadows (`4px 4px 0`).
- **Don't** animate layout-reflowing properties (`width`, `height`, `margin`, `padding`); restrict motion to `transform`, `opacity`, and `strokeDashoffset` via `EMIL_SPRINGS`.
