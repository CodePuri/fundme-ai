# FundMe PostgreSQL migrations

Run the deployment migration explicitly with PostgreSQL 17 `psql` on the direct connection as `fundme_migrator`, the database owner. Use the deployment secret store for the owner connection and supply the password through a protected libpq password file. Set `PGHOST` to the direct host, `PGPORT`, `PGDATABASE`, `PGUSER=fundme_migrator`, `PGSSLMODE=verify-full` and the trusted certificate path where required. Run `database/neon/migrate.sh` from the reviewed checkout.

The runner serializes applications with a transaction advisory lock. The owner-only `fundme_migrations.applied` ledger verifies the ordered component hashes, detects missing predecessors and rejects unknown versions. All migrations and their ledger entries commit together on a fresh database. On an existing database, the runner verifies the applied hashes before applying any outstanding version. Keep existing assets immutable and add separately versioned SQL and ledger checks for subsequent changes.

Migration 001 creates `fundme_runtime` as a passwordless login with no role memberships or elevated role attributes. Bootstrap rejects grants of the runtime role to principals other than the migration owner acting as its role administrator. Provision its credential separately through the deployment secret workflow and use it in the server-only pooled connection. Keep Clerk as the user identity. Only the server holds the runtime credential and supplies Clerk owner predicates and operator checks. The migration role is used for schema changes and is separate from application traffic.

Migration 002 provides the unique Clerk owner key for the existing onboarding upsert. An imported dataset must be checked for duplicate non-null owner IDs. The migration stops on duplicates without changing rows. Source data reconciliation precedes any import that would collide with the key.

Migration 003 replaces the save and claim routines in place. Both take the same transaction-scoped lock for a given claim token before checking its owner. Once claimed, the row accepts saves only from that owner. Existing function signatures, defaults and privileges are retained.

Use a server-only `DATABASE_URL` with the Neon pooled host and `fundme_runtime` login. The driver validates the certificate and server name using Node's trusted roots. Each warm instance opens up to five connections lazily, closes idle connections after five seconds and uses Vercel's pool lifecycle helper. A transaction-local four-second statement timeout works through the transaction pooler. Deployment migrations use the separate direct libpq connection above.

## Baseline provenance

A clean local PostgreSQL 17 replay applied the complete historical SQL chain through `20261118000011`. The target schema was extracted with `pg_dump --schema=public --schema-only --no-owner --no-acl --no-comments`. The portable asset uses the existing public schema, preserves all public application definitions and strips the old policies, provider-specific checks and dump session identifiers. It pins security-definer search paths and locates `pgcrypto` 1.3 in `fundme_extensions`. Runtime privileges are applied by the explicit entry-point and column allowlist in `001-privileges.sql`.

Catalog rows were extracted separately with `pg_dump --data-only --no-owner --no-acl --column-inserts -t 'public.fundme_opportunity_*'` on the same fresh replay. The seed stores the selected replay's UUIDs and timestamps. Seed cycles are inserted with a null active version, then versions, aliases and audit rows are inserted before updating the active-version links. This preserves the circular foreign keys during restore. A fresh historical replay generates different UUIDs, so the parity test compares version and audit links by their seed facts.

Run `tests/neon/run-local.sh` with PostgreSQL 17 binaries and Node 24 on PATH. It builds two independent Unix-socket clusters with each server's data under the ignored `.superpowers/sdd` directory, compares pristine schema and seed state, runs the same application tests through actual runtime and untrusted logins, and stops its clusters when it exits. Use `--baseline-only` to run the migration, parity and role checks without the broader application suite. The replay is limited to local reference verification.

## Server SQL contract

- Call the allowlisted routines with their PostgreSQL types and casts. Scalar results use `SELECT public.function(...) AS value`. The email claim reads its projected rows with `SELECT ... FROM public.claim_fundme_email_jobs($1::integer)`. Supply JSONB as serialized JSON and keep native PostgreSQL array parameters distinct. Omit optional parameters where the routine supplies defaults.
- Project explicitly named columns for direct reads and keep timestamp equality and cursor values in microsecond-preserving text. Preserve owner and ID filters on assessments and profiles, the conditional first-save update, and consent, ordering and compare-and-set filters on email preferences.
- For onboarding, use `ON CONFLICT (clerk_user_id) DO UPDATE` with the same bound parameters in both value lists, omitting the owner key from the update and returning only `id`. PostgreSQL requires column SELECT privileges when the statement reads from `EXCLUDED`, and the runtime contact fields are write-only.
- Insert analytics and email audit records with their granted column lists. Operator reads use the granted status columns only. Use the decision-specific SQLSTATE and idempotency behavior of the existing handlers.
