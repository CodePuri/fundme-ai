# Task N1 · portable Neon foundation · 2026-11-19

## Delivered

- `database/neon/001-schema.sql` captures the independently restored historical chain through `20261118000011`. It contains 29 tables, 59 functions and six triggers. It preserves constraints, indexes, row-level security, and the version-aware catalog and packet write paths. The old role-bound policies and seven legacy JWT service checks are removed. Eight previously unpinned security-definer routines now have an empty search path. Share-token generation calls `fundme_extensions.gen_random_bytes`.
- `001-seed.sql` preserves 30 reviewed cycles, 30 immutable versions, nine aliases and 30 audit rows. The selected replay's IDs are pinned. An independent replay allocates different IDs and the parity test compares every seed fact and linked version behind those IDs.
- `001-bootstrap.sql` and `001-privileges.sql` install pgcrypto 1.3 in a separate schema, revoke PUBLIC function execution and the actual owner's future PUBLIC function default, and grant 49 named entry functions and 12 command-specific policies. Runtime has no elevated attributes, inherited roles, object creation, migration ledger access, direct financial or application writes, or access to internal and trigger functions. The runner uses the database owner and the application uses `fundme_runtime`.
- `002-onboarding-owner-key.sql` adds the unique key the existing upsert expects. It acquires the table lock before checking for duplicate non-null owner IDs and fails with generic SQLSTATE 23505 without modifying rows. A populated import must preflight this key and reconcile duplicates before restore.
- `migrate.sh` is an explicitly invoked direct-connection runner. It serializes applications, checks known versions and checksums, and commits SQL and ledger rows atomically. The runtime role starts without a usable password. The deployment secret workflow provisions credentials separately.

## Test-first and verification evidence

- RED. `node --test tests/neon/baseline.test.mjs` initially failed on the absent baseline. The first actual runtime upsert against historical-parity migration 001 returned 42P10 because the historical replay had a nonunique lookup index and no arbiter. With the new key, using `EXCLUDED.name` and `EXCLUDED.email` returned 42501 because they were write-only. Reusing bound values in `DO UPDATE SET` kept the restricted grants and preserved the same ID on an update, and different IDs for different Clerk owners.
- GREEN. `PATH=/opt/homebrew/opt/postgresql@17/bin:$PATH tests/neon/run-local.sh` passed 11 baseline and parity tests plus 140 application, opportunity and assessment tests with zero failures and zero skips. PostgreSQL was 17.11. Both clusters listened only on dedicated Unix sockets. The target contained none of the historical roles and was initialized by a non-superuser database owner with CREATEROLE and BYPASSRLS, representative of the migration role.
- The run confirmed that a second execution reports both migrations applied, a changed seed checksum aborts, and duplicate onboarding owners trigger the explicit preflight. The parity test compares normalized complete schema dumps, every function's identity, argument/default, result and set-returning signature, and the relational seed snapshot. The only application definition changes expected in the comparison are the provider boundary changes and the separately verified onboarding key.
- Actual restricted logins proved denial for forged JWT claims, future PUBLIC functions, internal credit and trigger helpers, retired filing writers, forbidden columns and object creation. Positive coverage included real share-token generation, claim and ownership checks, returning first-save markers, consent and timestamp CAS with six fractional digits, empty and multi-row claims, stale leases, tenant application isolation, exact immutable packet and current catalog binding, microsecond operator pagination, and concurrent approvals with one successful final reservation and idempotent refund replay.
- The same three database suites in historical mode passed 26 tests with zero failures and zero skips.
- Scoped ESLint, POSIX and Bash syntax checks, and staged whitespace verification passed. Task N1 modifies SQL, the migration runner and local verification. TypeScript runtime conversion, cloud deployment, production export and provider integration remain outside this checkpoint.

## Ledger SHA-256

| Asset | Digest |
| --- | --- |
| 001 ledger aggregate | `785842a41ed5716fa775b8c0ab833acf4cac138ef9912674d61ad7bf7ddf3960` |
| 001-bootstrap.sql | `15c9290bd4775c77bc18c7f2e495a98324dbf26a94d4ecdb753ebd4ee3dc7d06` |
| 001-schema.sql | `22cad8ca306c3e01fa9a86676f2bdd52a97271dd36d45b791802f188714ebbae` |
| 001-seed.sql | `13af4e9d4c237cee2f12315e56d462439f2c9c201e39d3353da3b1beb290c87a` |
| 001-privileges.sql | `e1b004a747ffea07d3e078c12fbdc0900d5a4f7afdae2be62a4d8ed63400fc14` |
| 002-onboarding-owner-key.sql | `3935e5b88838177425012ec7cd7ea18028f0cef9ad3bf5702003aca9c5afa7a7` |

## N2 interface and review notes

- Use the exact signatures in `database/neon/001-privileges.sql` and defaults in `001-schema.sql`. Scalars use `SELECT public.function(...) AS value`. `claim_fundme_email_jobs(integer)` returns SETOF and uses `SELECT * FROM public.claim_fundme_email_jobs($1::integer)`. Serialize JSONB inputs explicitly. Keep function calls atomic, native SQLSTATE contracts intact and timestamps used for equality or pagination lossless through text projections.
- The SQL grant file lists the exact direct-column permissions. Onboarding reads the ID with a Clerk owner predicate and upserts all existing fields by passing bound values into both INSERT and UPDATE, without reading `EXCLUDED` fields or updating the key. Assessment projections and markers use both owner and ID predicates as applicable. Profile reads use Clerk owner. Preference scans order by scanned day NULLS FIRST and owner, filter consent and date, limit 50, and compare-and-set `scanned_on` against the exact `updated_at`. Operator output reads the granted queue and dispatch status columns. Analytics and audit inserts use explicit column lists.
- Runtime RLS permits its specified commands within the server trust boundary. User and operator authorization remains in the server and stored function predicates. A disclosed runtime credential would permit the server's operations and must be rotated. Use the pooled TLS runtime URL only in server deployment and the direct owner URL only in the migration job.
- Fresh replay parity covers the historical repository migrations. Source data and any manually applied production schema are unverified. Reconcile IDs, seed collisions, duplicates and state on an authorized isolated import before a populated cutover.

## Quality review fix · existing runtime role grants

- Bootstrap still rejects roles held by `fundme_runtime`. It also checks grants of `fundme_runtime` and allows only the current migration owner's PostgreSQL 17 administrative membership. An unrelated grantee causes migration to abort before the application schema, grants or ledger commit.
- RED. `PATH=/opt/homebrew/opt/postgresql@17/bin:$PATH tests/neon/run-local.sh --baseline-only` exited 1 with `Migration unexpectedly accepted an unrelated runtime role grantee` against the original bootstrap.
- GREEN. The same command printed `Existing runtime role grantee rejected before application privileges or ledger committed` and `Existing runtime role with migration-owner administration accepted`. All 11 baseline and parity tests passed with zero failures or skips. The separate database for the rejected attempt had no committed application tables, RPC or migration ledger. The valid second database recorded both migrations. Bash syntax and staged whitespace checks passed. No cloud changes were made.
