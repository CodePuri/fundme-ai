#!/bin/sh
# Run with libpq settings for the direct migration connection.
set -eu
cd "$(dirname "$0")"

if command -v sha256sum >/dev/null 2>&1; then
  sha256() { sha256sum "$@"; }
else
  sha256() { shasum -a 256 "$@"; }
fi

digest() {
  hash=$(sha256 "$@") || return
  printf '%s\n' "${hash%% *}"
}

# Read each component hash separately so changes in file boundaries are detected.
components=$(for file in 001-bootstrap.sql 001-schema.sql 001-seed.sql 001-privileges.sql; do
  digest "$file" || exit 1
done)
baseline_checksum=$(printf '%s\n' "$components" | digest)
onboarding_checksum=$(digest 002-onboarding-owner-key.sql)
ownership_checksum=$(digest 003-assessment-token-ownership.sql)
operations_checksum=$(digest 004-operating-proof.sql)

psql -Xq --no-password --set=ON_ERROR_STOP=1 \
  --set=baseline_checksum="$baseline_checksum" --set=onboarding_checksum="$onboarding_checksum" \
  --set=ownership_checksum="$ownership_checksum" --set=operations_checksum="$operations_checksum" <<'SQL'
BEGIN;
SET LOCAL search_path = pg_catalog;
SELECT pg_catalog.pg_advisory_xact_lock(6085920703241126121);

DO $owner$
BEGIN
  IF session_user <> 'fundme_migrator' OR current_user <> session_user OR NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_database
    WHERE datname = current_database() AND datdba = current_user::regrole
  ) THEN
    RAISE EXCEPTION 'connect directly as the fundme_migrator database owner';
  END IF;
END
$owner$;

CREATE SCHEMA IF NOT EXISTS fundme_migrations;
REVOKE ALL ON SCHEMA fundme_migrations FROM PUBLIC;
CREATE TABLE IF NOT EXISTS fundme_migrations.applied (
  version integer PRIMARY KEY,
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  applied_at timestamptz DEFAULT pg_catalog.clock_timestamp() NOT NULL
);

SELECT EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version = 1) AS baseline_applied,
       EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version = 2) AS onboarding_applied,
       EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version = 3) AS ownership_applied,
       EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version = 4) AS operations_applied,
       EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version NOT IN (1, 2, 3, 4)
          OR (version = 1 AND sha256 <> :'baseline_checksum')
          OR (version = 2 AND sha256 <> :'onboarding_checksum')
          OR (version = 3 AND sha256 <> :'ownership_checksum')
          OR (version = 4 AND sha256 <> :'operations_checksum'))
       OR (EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version = 2)
          AND NOT EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version = 1))
       OR (EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version = 3)
          AND NOT EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version = 2))
       OR (EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version = 4)
          AND NOT EXISTS (SELECT 1 FROM fundme_migrations.applied WHERE version = 3)) AS drift
\gset
\if :drift
DO $$ BEGIN RAISE EXCEPTION 'FundMe migration ledger drift'; END $$;
\endif

\if :baseline_applied
\echo FundMe migration 001 already applied
\else
\ir 001-bootstrap.sql
\ir 001-schema.sql
\ir 001-seed.sql
\ir 001-privileges.sql
INSERT INTO fundme_migrations.applied(version, sha256) VALUES (1, :'baseline_checksum');
\endif

\if :onboarding_applied
\echo FundMe migration 002 already applied
\else
\ir 002-onboarding-owner-key.sql
INSERT INTO fundme_migrations.applied(version, sha256) VALUES (2, :'onboarding_checksum');
\endif
\if :ownership_applied
\echo FundMe migration 003 already applied
\else
\ir 003-assessment-token-ownership.sql
INSERT INTO fundme_migrations.applied(version, sha256) VALUES (3, :'ownership_checksum');
\endif
\if :operations_applied
\echo FundMe migration 004 already applied
\else
\ir 004-operating-proof.sql
INSERT INTO fundme_migrations.applied(version, sha256) VALUES (4, :'operations_checksum');
\endif
COMMIT;
SQL
