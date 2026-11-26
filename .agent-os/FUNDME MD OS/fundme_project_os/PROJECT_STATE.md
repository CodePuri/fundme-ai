# FundMe Project State

Status: LIVE IN PRODUCTION (https://tryfundme.in, baseline `main` @ `c465064`); Concierge Launch Candidate Ready for Cutover on `cx/fundme-concierge-launch`
Last verified: 2026-11-26 Asia/Kolkata
Evidence root: `/Users/totem/Desktop/Code/Fundme-archive/verification/20260831_014000` (baseline) & `docs/audits/launch-readiness-runbook.md` (concierge launch)

## Verified Baselines

### Concierge Launch Candidate (`cx/fundme-concierge-launch`)
| Item | Verified value |
|---|---|
| Active Worktree | `/Users/totem/Desktop/Code/Fundme/.worktrees/concierge-launch` (`cx/fundme-concierge-launch`) |
| Root `/` Surface | `HomepageV2` promoted to `app/page.tsx` with live PDF/URL `/api/roast`, 4-pillar matcher, YC Benchmark API, Submitator batch engine, and INR/USD pack CTA |
| Database Provider | Neon PostgreSQL (`001`–`004` via `migrate.sh`; `005-submitator-dockets-and-perks.sql` + `006-viral-share-referrals.sql` via `fundme_migrator`, runtime via `fundme_runtime` `SECURITY DEFINER` RPCs) |
| Catalog Inventory | 43 audited records (`21 open`, `3 closed`, `19 unknown`, dated `2026-11-25`) covering grants, accelerators, VCs, `cloud_credits` perks, and `directory` launch routes |
| Auth & Security | Clerk auth fail-closed across `/app/*` (except `/app/preview`), `DemoProvider` auth bypass retired, Cloudflare Turnstile helper fail-closed when configured, `tsc --noEmit` & `eslint` enforced |
| Monetization & Cron | Razorpay 15-submission pack (`₹3,000` INR / `$35` USD server allowlist) + `/api/cron/billing` (48h SLA breach flagging & subscription intent reconciliation) |
| Viral Growth | Dynamic `1200x630` `next/og` scorecard (`/share/[shareToken]/opengraph-image`), 1-click social sharing, and `+1` referral credit attribution |
| Launch Runbook | `docs/audits/launch-readiness-runbook.md` (cutover env vars, Neon `001`–`006` sequence, webhooks/crons, and smoke checklist) |

### Production Environment (LIVE Baseline Prior to Cutover)
| Item | Verified value |
|---|---|
| Production Domain | `https://tryfundme.in` (HTTP/2 200, Vercel Anycast) |
| Production Branch | `main` |
| Production Release SHA | `c465064` |
| Rollback Tag | `rollback/pre-conversion-loop-v1-34d4213` |
| Production Database | Dedicated Supabase project `wduygrhtijvaevcwptnr` (`Fund Me AI`, region `ap-south-1`) |
| Production Auth | Dedicated Clerk Production instance `ins_3IeGsTifITbBh9PcCyg8WUhz9YE` (`pk_live_Y2xlcmsudHJ5ZnVuZG1lLmluJA`) |
| Google OAuth | Live FundMe-owned Web Application Client (`986859817529-pg96k43a7ellud13opeerkjd82n4ho3m.apps.googleusercontent.com`) |
| Production FAPI | `https://clerk.tryfundme.in/v1/environment` (HTTP 200, SSL valid) |
| Calibrated Rubric | `fundme-rubric@2026.08-calibrated-v1` (Deterministic, versioned, historical-safe) |
| AI Synthesis Engine | Server-side `groq` provider (`openai/gpt-oss-120b`), deterministic score preservation |
| SEO Baseline | Production `robots.txt`, `sitemap.xml`, OpenGraph, Twitter, Schema.org WebApplication |
| Automated Tests | 71/71 tests passing (62 assessment tests + 9 security/BOLA/IDOR tests) |
| Browser E2E Status | 100% PASS (Full live customer journey: landing -> assessment -> AI diagnosis -> Google OAuth sign-in -> Production DB write -> public share -> signed-out sanitized view) |

### Staging Environment Baseline (Isolated Pre-Production)
| Item | Verified value |
|---|---|
| Staging Domain | `https://staging.tryfundme.in` (Vercel Git-branch mapped to `staging`) |
| Staging Branch | `staging` |
| Staging SHA | `c465064` |
| Staging Database | Dedicated Supabase project `nnzdplkjizwgsalizijd` (`Fund Me AI Staging`, region `ap-south-1`) |
| Staging Auth | Scoped Clerk test instance (`pk_test_...`) with Development mode badge |
| SEO Isolation | `X-Robots-Tag: noindex, nofollow` enforced on all requests |

## Canonical Workspace Layout

```
/Users/totem/Desktop/Code/
├── Fundme/                                      # Canonical repository (main @ a878b09)
├── Fundme-worktrees/
│   ├── Fundme-Product-V1/                       # Active feature worktree (product/v1-grill)
│   └── Fundme-Staging/                          # Active staging worktree (staging @ cc05577)
└── Fundme-archive/                              # Verification evidence, historical bundles & docs
```

## Release Pipeline Model

1. **Feature Development**: Work on `product/v1-grill` or `feature/*` branches in dedicated worktrees.
2. **Staging Integration**: Merge into `staging` branch -> automatic build & deploy to Staging (`staging.tryfundme.in`).
3. **Browser Acceptance**: Complete E2E customer journey verification on staging environment.
4. **Production Promotion**: Fast-forward/merge `staging` into `main` -> automatic deployment to `https://tryfundme.in`.
