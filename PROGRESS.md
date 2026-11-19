# FundMe launch gate evidence

Updated 2026-11-19 Asia/Kolkata. Owner changed the database provider to Neon; prior Supabase checks below are historical proof and do not pass Neon launch acceptance. See docs/superpowers/plans/2026-11-19-neon-cutover.md. Supplements canonical project context and the scoped Superpowers ledger. No secret values or customer documents belong here.

## Minimum valuable product and value proof

One confirmed founder/startup profile → a sourced eligible opportunity → a tailored editable packet → explicit approval → a free tracked filing → independently verified receipt. Measure founder time saved, operator time/cost, successful receipt, second-application intent and qualified monthly inventory. Pricing remains a pilot decision. No evidence yet of paying customers or repeatable delegated automatic submissions.

## Gates

| Gate | Current evidence | Status |
|---|---|---|
|G09-STACK-MAP|Next16, Clerk, Supabase, Vercel, Groq, reviewed Brevo migration, first-party analytics; production721f5f0, branch cx/fundme-concierge-launch|PASS|
|G09-SOURCE-OF-TRUTH-READ|Canonical source map, product brief, project state, release closeout and original PRD reconciled|PASS|
|G10-BUYER-NAMED|India-based pre-seed/seed active raisers, global eligible opportunities|PASS|
|G10-WILLINGNESS-TO-PAY|Founder pricing hypotheses only; no customer willingness evidence recorded|PENDING|
|G11-CONTRACT-FROZEN|One free filing agreed; paid allowance/pricing/cycle policy pending measured pilot|PENDING|
|G11-CREDIT-COST-BASIS|Real delivery costs and labor not measured|PENDING|
|G12-COPY-TRUTH|Core CTA corrected and dated source inventory retained; legacy homepage scale/time claims need Task7 truth closeout|IN PROGRESS|
|G14-DEV-PROD-ISOLATION|Staging restored free, scoped key/project verified by staging tests; preview sales deployment pending|PARTIAL|
|G15-NO-KEY-FALLBACK|Application routes fail closed in missing-key HTTP smoke; type/lint passed|PASS|
|G16-ROW-ACCESS|Local PG account/role tests and live rollback-only staging Task1 grants/isolation checks pass|PASS TASK1|
|G16-BRANCH-TESTS|Staging ACTIVE_HEALTHY, existing integration11/11; reviewed application/billing migrations01–07 applied; reviewed08 email migration applied, checksum/role/consent/outbox checks pass|PARTIAL|
|G17/G18 billing and credits|Reviewed operator and dormant billing adapter complete; 29 local application tests and live staging checks passed; provider test/live evidence pending|IN PROGRESS|
|G19 email|Brevo migration passes spec+quality review; email.tryfundme.in and sender verified; Restricted1scope staging key installed exact launch Preview; provider/inbox proof pending|PENDING|
|G20 analytics|Private funnel retained; isolated free FundMe Production PostHog747535 created with replay/autocapture disabled; token/event proof pending|PARTIAL|
|G21 deploy|Existing production and staging reachable; new reviewed preview and rollback proof pending|PARTIAL|
|G22 admin and ops|Reviewed server-allowlisted operations and queue pagination deployed to staging; browser proof pending|IN PROGRESS|
|G23 security|Production exposed historical credential HEAD probe remains accepted. Connector lacks secret/signing-key revocation. Old-platform cutover stopped after the owner selected Neon; existing data migration and exposed credential retirement remain unresolved|BLOCKED PRODUCTION|
|G24 live smoke|Specific real charge and application approval still required after security and commercial gates|PENDING|
|G25 first10|No paid pilot/customer outcomes established|PENDING|
|G26 scale|Unit economics, actual restore drill, reconciliation alerts and support SLA pending|PENDING|

## Process

Task1 application state reviewed/fixed/re-reviewed clean. Task2 inventory/profile/preparation reviewed/fixed twice/re-reviewed clean. Task3 operator/billing reviewed and staging migrated. Task4 Brevo and digest passed separate spec and quality reviews at9ac8896; staging08 checksum/role/consent/outbox smoke and existing integration11/11 pass. Task5 catalog and calendar passed spec and quality reviews through e12982d; Neon N1 local schema/privilege foundation passed independent reviews at d2561ef; N2 native access port passed independent reviews at e6e2037; hosted foundation001–002 verified,003 applied and hosted acceptance underway; Task6 metrics and Task7 release verification remain pending. External state is recorded with fresh evidence before claiming a gate passes. The supplied Nosleep document is a playbook-authoring plan; its assumptions about inability to use dashboards and its instructions to modify Nosleep are not applied as FundMe product instructions.

## Database decision update

Neon FundMe project rough-sun-34970261 provisioned under the existing Free organization, PostgreSQL17 Singapore. The production branch is empty. Isolated concierge-staging now has reviewed migrations001–003, matched checksums and restricted-role verification; no app customer flows have run on Neon. No old data moved or production traffic changed. N1 schema/privileges, N2 server-access port and N3 Neon acceptance precede the remaining launch tasks. Old-platform operations and key cutover stopped. The exposed historical credential remains active until a separate retirement path completes.
