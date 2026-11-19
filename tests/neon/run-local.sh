#!/bin/bash
# Invoke with PostgreSQL 17 development binaries and Node 24 on PATH.
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ $# -gt 1 || ( $# -eq 1 && "$1" != "--baseline-only" ) ]]; then
  echo "Usage: $0 [--baseline-only]" >&2
  exit 2
fi

mkdir -p .superpowers/sdd
history=$(mktemp -d "$PWD/.superpowers/sdd/pg.XXXXXX")
neon=$(mktemp -d "$PWD/.superpowers/sdd/pg.XXXXXX")
printf 'Local PostgreSQL fixtures: %s %s\n' "$history" "$neon"

stop() {
  for cluster in "$history" "$neon"; do
    if [[ -e "$cluster/data/postmaster.pid" ]]; then
      pg_ctl -D "$cluster/data" -m fast stop >/dev/null
    fi
  done
}
trap stop EXIT

# Every libpq invocation targets a dedicated local Unix socket.
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGOPTIONS DATABASE_URL SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY
unset NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY
export PGUSER=postgres PGPORT=5432 PGDATABASE=postgres
for cluster in "$history" "$neon"; do
  initdb -D "$cluster/data" -U postgres -A trust >/dev/null
  pg_ctl -D "$cluster/data" -l "$cluster/server.log" -o "-c listen_addresses='' -k '$cluster'" start >/dev/null
done

export PGHOST="$history"
createdb fundme_application_test
psql -Xq -v ON_ERROR_STOP=1 -d fundme_application_test <<'SQL'
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT NULL::uuid';
CREATE EXTENSION pgcrypto;
SQL
for migration in supabase/migrations/*.sql; do
  psql -Xq -v ON_ERROR_STOP=1 -d fundme_application_test -f "$migration" >> "$history/replay.log" 2>&1
done

# Duplicate owner imports must stop before changing either row.
if psql -Xq -v ON_ERROR_STOP=1 -d fundme_application_test > "$history/duplicate.log" 2>&1 <<'SQL'
BEGIN;
INSERT INTO public.onboarding_submissions (clerk_user_id) VALUES ('synthetic-duplicate'), ('synthetic-duplicate');
\i database/neon/002-onboarding-owner-key.sql
COMMIT;
SQL
then
  echo 'Onboarding duplicate preflight unexpectedly succeeded' >&2
  exit 1
fi
grep -q 'Duplicate onboarding owners require reconciliation' "$history/duplicate.log"
echo 'Onboarding duplicate preflight rejected the import'

export PGHOST="$neon"
psql -Xq -v ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE fundme_migrator LOGIN NOSUPERUSER CREATEROLE BYPASSRLS;
CREATE ROLE fundme_untrusted LOGIN;
CREATE DATABASE fundme_neon OWNER fundme_migrator;
CREATE DATABASE fundme_neon_pristine OWNER fundme_migrator;
SQL
export PGUSER=fundme_migrator PGDATABASE=fundme_neon
test "$(psql -XAtq -c "SELECT count(*) FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role')")" = 0
# Compare the original 001/002 definitions before applying forward changes.
PGDATABASE=fundme_neon_pristine psql -Xq -v ON_ERROR_STOP=1 --single-transaction \
  -f database/neon/001-bootstrap.sql -f database/neon/001-schema.sql \
  -f database/neon/001-seed.sql -f database/neon/001-privileges.sql \
  -f database/neon/002-onboarding-owner-key.sql
database/neon/migrate.sh
database/neon/migrate.sh
test "$(psql -XAtq -c 'SELECT count(*) FROM fundme_migrations.applied')" = 4

test "$(psql -XAtq -c "SELECT EXISTS (SELECT 1 FROM pg_auth_members
  WHERE roleid = 'fundme_runtime'::regrole AND member = 'fundme_migrator'::regrole AND admin_option)")" = t

# Role grants are cluster-wide. Simulate bootstrapping a new database where
# another principal already holds the existing runtime role.
PGUSER=postgres PGDATABASE=postgres psql -Xq -v ON_ERROR_STOP=1 <<'SQL'
CREATE DATABASE fundme_neon_unsafe OWNER fundme_migrator;
GRANT fundme_runtime TO fundme_untrusted;
SQL
if PGDATABASE=fundme_neon_unsafe database/neon/migrate.sh > "$neon/grantee.log" 2>&1; then
  echo 'Migration unexpectedly accepted an unrelated runtime role grantee' >&2
  exit 1
fi
grep -q 'fundme_runtime has unexpected role attributes or memberships' "$neon/grantee.log"
test "$(PGDATABASE=fundme_neon_unsafe psql -XAtq -c "SELECT to_regclass('public.assessments') IS NULL
  AND to_regclass('fundme_migrations.applied') IS NULL
  AND to_regprocedure('public.rpc_get_latest_assessment(text)') IS NULL")" = t
PGUSER=postgres PGDATABASE=postgres psql -Xq -v ON_ERROR_STOP=1 -c 'REVOKE fundme_runtime FROM fundme_untrusted'
echo 'Existing runtime role grantee rejected before application privileges or ledger committed'


mkdir "$neon/drift"
cp database/neon/*.sql database/neon/migrate.sh "$neon/drift/"
printf '\n-- Deliberate checksum drift test\n' >> "$neon/drift/001-seed.sql"
if "$neon/drift/migrate.sh" > "$neon/drift.log" 2>&1; then
  echo 'Modified migration unexpectedly succeeded' >&2
  exit 1
fi
grep -q 'FundMe migration ledger drift' "$neon/drift.log"
cp database/neon/001-seed.sql "$neon/drift/"
printf '\n-- Deliberate checksum drift test\n' >> "$neon/drift/003-assessment-token-ownership.sql"
if "$neon/drift/migrate.sh" > "$neon/ownership-drift.log" 2>&1; then
  echo 'Modified ownership migration unexpectedly succeeded' >&2
  exit 1
fi
grep -q 'FundMe migration ledger drift' "$neon/ownership-drift.log"
cp database/neon/003-assessment-token-ownership.sql "$neon/drift/"
printf '\n-- Deliberate checksum drift test\n' >> "$neon/drift/004-operating-proof.sql"
if "$neon/drift/migrate.sh" > "$neon/operations-drift.log" 2>&1; then
  echo 'Modified operating proof migration unexpectedly succeeded' >&2
  exit 1
fi
grep -q 'FundMe migration ledger drift' "$neon/operations-drift.log"
echo 'Migration checksums rejected modified baseline, ownership, and operating proof migrations'

export FUNDME_NEON_TEST_SOCKET="$neon" FUNDME_NEON_HISTORY_SOCKET="$history"
export FUNDME_NEON_PARITY_DATABASE=fundme_neon_pristine
export FUNDME_APPLICATION_TEST_SOCKET="$neon" FUNDME_APPLICATION_TEST_NEON=1 FUNDME_APPLICATION_TEST_PORT=5432
node --test tests/neon/{baseline,parity}.test.mjs

# Copy the verified 001/002 ledger rows to the pristine schema and apply only the forward change.
PGDATABASE=fundme_neon_pristine psql -Xq -v ON_ERROR_STOP=1 <<'SQL'
CREATE SCHEMA fundme_migrations;
REVOKE ALL ON SCHEMA fundme_migrations FROM PUBLIC;
CREATE TABLE fundme_migrations.applied (
  version integer PRIMARY KEY,
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  applied_at timestamptz DEFAULT pg_catalog.clock_timestamp() NOT NULL
);
SQL
psql -Xq -v ON_ERROR_STOP=1 -c "COPY (SELECT * FROM fundme_migrations.applied WHERE version < 3) TO STDOUT" \
  | PGDATABASE=fundme_neon_pristine psql -Xq -v ON_ERROR_STOP=1 -c "COPY fundme_migrations.applied FROM STDIN"
PGDATABASE=fundme_neon_pristine database/neon/migrate.sh > "$neon/ownership-upgrade.log"
grep -q 'FundMe migration 001 already applied' "$neon/ownership-upgrade.log"
grep -q 'FundMe migration 002 already applied' "$neon/ownership-upgrade.log"
test "$(PGDATABASE=fundme_neon_pristine psql -XAtq -c 'SELECT count(*) FROM fundme_migrations.applied')" = 4
echo 'Existing 001/002 database upgraded with migrations 003 and 004'

# The email outbox tests inspect global claim ordering and use owner fixtures.
# The baseline's multi-row claim probe leaves leased jobs, so run the suite on
# a separate clean database when that probe has completed.
PGUSER=postgres PGDATABASE=postgres psql -Xq -v ON_ERROR_STOP=1 <<'SQL'
ALTER DATABASE fundme_neon RENAME TO fundme_neon_baseline;
CREATE DATABASE fundme_neon OWNER fundme_migrator;
SQL
database/neon/migrate.sh
test "$(psql -XAtq -c 'SELECT count(*) FROM fundme_migrations.applied')" = 4
echo 'Existing runtime role with migration-owner administration accepted'
if [[ ${1:-} == "--baseline-only" ]]; then
  exit 0
fi
FUNDME_NEON_REPOSITORY_DATABASE=fundme_neon_pristine node --import ./tests/helpers/server-only-register.mjs --disable-warning=ExperimentalWarning --disable-warning=MODULE_TYPELESS_PACKAGE_JSON \
  --experimental-strip-types --test tests/neon/repositories.test.mjs tests/neon/assessment-ownership.test.mjs tests/neon/operations-metrics.test.mjs
node --import ./tests/helpers/server-only-register.mjs --disable-warning=ExperimentalWarning --disable-warning=MODULE_TYPELESS_PACKAGE_JSON \
  --experimental-strip-types --test --test-concurrency=1 tests/applications/*.test.mjs tests/opportunities/*.test.mjs \
  tests/assessment/{ai-provider,analytics-actor-boundary,analytics-privacy,auth-state-coherence,commercial-funnel,email-save-route,email-template,email,engine,evidence-model,ingestion,launch-loop,onboarding-recovery,operations-actions,persistence-share,questions,routes,session-contract,speech-adapter}.test.mjs
