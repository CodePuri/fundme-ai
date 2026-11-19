#!/bin/bash
# Invoke with PostgreSQL 17 development binaries and Node 24 on PATH.
set -euo pipefail
cd "$(dirname "$0")/../.."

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
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGOPTIONS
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
SQL
export PGUSER=fundme_migrator PGDATABASE=fundme_neon
test "$(psql -XAtq -c "SELECT count(*) FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role')")" = 0
database/neon/migrate.sh
database/neon/migrate.sh
test "$(psql -XAtq -c 'SELECT count(*) FROM fundme_migrations.applied')" = 2

mkdir "$neon/drift"
cp database/neon/*.sql database/neon/migrate.sh "$neon/drift/"
printf '\n-- Deliberate checksum drift test\n' >> "$neon/drift/001-seed.sql"
if "$neon/drift/migrate.sh" > "$neon/drift.log" 2>&1; then
  echo 'Modified migration unexpectedly succeeded' >&2
  exit 1
fi
grep -q 'FundMe migration ledger drift' "$neon/drift.log"
echo 'Migration checksum drift rejected'

export FUNDME_NEON_TEST_SOCKET="$neon" FUNDME_NEON_HISTORY_SOCKET="$history"
export FUNDME_APPLICATION_TEST_SOCKET="$neon" FUNDME_APPLICATION_TEST_NEON=1 FUNDME_APPLICATION_TEST_PORT=5432
node --test tests/neon/*.test.mjs

# The email outbox tests inspect global claim ordering and use owner fixtures.
# The baseline's multi-row claim probe leaves leased jobs, so run the suite on
# a separate clean database when that probe has completed.
PGUSER=postgres PGDATABASE=postgres psql -Xq -v ON_ERROR_STOP=1 <<'SQL'
ALTER DATABASE fundme_neon RENAME TO fundme_neon_baseline;
CREATE DATABASE fundme_neon OWNER fundme_migrator;
SQL
database/neon/migrate.sh
node --disable-warning=ExperimentalWarning --disable-warning=MODULE_TYPELESS_PACKAGE_JSON \
  --experimental-strip-types --test --test-concurrency=1 tests/applications/*.test.mjs tests/opportunities/*.test.mjs \
  tests/assessment/{ai-provider,analytics-actor-boundary,analytics-privacy,auth-state-coherence,commercial-funnel,email-template,email,engine,evidence-model,ingestion,launch-loop,onboarding-recovery,persistence-share,questions,routes,session-contract,speech-adapter}.test.mjs
