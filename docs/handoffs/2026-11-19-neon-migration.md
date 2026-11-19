# FundMe execution handoff

Updated2026-11-19 Asia/Kolkata. Work continues; this is not a completion report.

## Objective and decisions

Execute the approved concierge launch on isolated branch cx/fundme-concierge-launch in /Users/totem/Desktop/Code/Fundme/.worktrees/concierge-launch. Aakash explicitly replaced Supabase with Neon. Stop old-platform operations. Retain Clerk, Brevo, Razorpay, Vercel and the reviewed business invariants. No pricing or paid allowance frozen, new sales disabled. One free tracked filing. Real external filing, live charge and subscriber sends remain separately gated. No automatic filing coverage verified.

## Implemented evidence

Tasks1–4 application delivery, audited30opportunities, matching/packet provenance, credits/operator/billing and Brevo notifications passed independent reviews. Task4 latest9ac8896. Reviewed migrations01–08 were applied to historical staging before the Neon instruction. The restricted Brevo Staging key is in exact launch-branch Preview. Domain email.tryfundme.in and sender notifications@email.tryfundme.in verified. Clerk Development pair is similarly scoped. PostHog FundMe Production747535 exists with autocapture/replay disabled; token not installed. New launch code not deployed.

Chrome localhost production runtime proved synthetic Clerk signup, assessment save and staging owner row, profile confirmation, packet approval/version1, reservation, reload and release. No receipt, actual filing, charge or email. The build included uncommitted catalog source, so this is scoped boundary proof, not clean-SHA final acceptance. Sign-up timeout was localhost versus127.0.0.1 rewrite/listener mismatch, resolved without source change. Screenshots and detailed qualification are in docs/audits/launch-proof and .superpowers/sdd/2026-11-18-concierge-launch/chrome-service-setup.md.

Task5 catalog/calendar checkpoint22322ce passed133localtests/types/lint/coldbuild. Spec review found unversioned filing grants, static published stage/type filters and missing two-session concurrency proof. Fixes8428300 and8c4476e passed spec re-review. Quality fix e12982d passed review. Three minor findings are ledgered for final review. No Neon schema deployed yet.

## Neon resources and migration sequence

Existing organization Code org-silent-term-90351760 is Free. New FundMe project rough-sun-34970261, PostgreSQL17 Singapore, fixed0.25CU. Empty production br-raspy-pond-b3reyho0. Isolated concierge-staging br-damp-frog-b378v6o3 now has reviewed001–002 atd2561ef, matching checksums and actual restricted pooled TLS login/denials. Exact branch Preview DATABASE_URL saved; no owner DSN deployed. Database fundme, owner fundme_migrator. The owner has elevated privileges and must never be the application credential.

After Task5 spec and quality pass: N1 reviewed portable baseline/least-privilege policies and local tests, N2 native Postgres server-access port, N3 reviewed Neon staging deployment and clean-SHA authenticated acceptance. Then main Task6 metrics/referrals and Task7 product-truth fixes plus final release review. Plans are docs/superpowers/plans/2026-11-18-concierge-launch.md and2026-11-19-neon-cutover.md. Architecture, briefs, detailed tests/reviews and process ledger are in the scoped .superpowers/sdd directory. Fresh implementer then spec and quality reviews per task. No simultaneous code implementers; parent does not stage while worker uses shared index.

## Risks and external gates

Production remains original721f5f0 and still uses old storage. The exposed historical credential was not retired. Two approved replacement keys exist but browser could not retrieve plaintext; no production secret saved or redeploy. Do not resume that cutover after the Neon instruction. Existing data is not exported. No greenfield omission or production traffic switch before data-preserving migration/owner decision and one-writer cutover. Vercel exact branch auto-deploy guard remainsfalse, remote branch only safe checkpoint653f198.

Task7 must fix audited demo auth/settings/identity, globalShift+R draft reset, misleading onboarding/material status, account-switch private UI lifetime, mobile navigation and legacy processing. See product-truth-audit.md for exact acceptance. Live merchant website, frozen terms, reachable support, Razorpay test credentials/webhook/provider proof, actual Brevo delivery, production security retirement and live smoke remain pending. Preserve unrelated original-workspace dirt and never expose secrets.

## Exact next action

N1 passed independent spec and quality reviews at d2561ef. N2 native server port and canonical email fix passed spec and quality reviews at e6e2037. Local 163 current and26historical checks pass, including forward003 race tests. Hosted N1 foundation is applied and verified in neon-staging-foundation.md. N2 includes required forward003 closing the historical claim/save ownership race; do not deploy or run customer acceptance before003 passes review and is applied. Apply reviewed003 to staging, verify its ledger and ownership behavior, then prepare exact-branch private Preview and hosted acceptance. MainTask6 analytics andTask7 product-truth closeout/final review remain pending. No further Supabase cloud/API/dashboard calls.
