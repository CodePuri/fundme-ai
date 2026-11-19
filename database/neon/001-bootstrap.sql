-- The migration owner creates a passwordless role. Set its password through
-- the deployment secret workflow after migration.
DO $bootstrap$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'fundme_runtime') THEN
    CREATE ROLE fundme_runtime LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles
    WHERE rolname = 'fundme_runtime'
      AND (NOT rolcanlogin OR rolinherit OR rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls
        OR EXISTS (SELECT 1 FROM pg_catalog.pg_auth_members WHERE member = pg_roles.oid)
        OR EXISTS (
          SELECT 1 FROM pg_catalog.pg_auth_members AS membership
          WHERE membership.roleid = pg_roles.oid
            -- PostgreSQL 17 records administration for the creating role.
            AND NOT (membership.member = current_user::regrole AND membership.admin_option)
        ))
  ) THEN
    RAISE EXCEPTION 'fundme_runtime has unexpected role attributes or memberships';
  END IF;

  EXECUTE pg_catalog.format('REVOKE CREATE, TEMPORARY ON DATABASE %I FROM PUBLIC, fundme_runtime', current_database());
END
$bootstrap$;

REVOKE CREATE ON SCHEMA public FROM PUBLIC, fundme_runtime;
DO $verify$
BEGIN
  IF has_database_privilege('fundme_runtime', current_database(), 'CREATE,TEMPORARY')
    OR has_schema_privilege('fundme_runtime', 'public', 'CREATE') THEN
    RAISE EXCEPTION 'fundme_runtime retains object creation privileges';
  END IF;
END
$verify$;

ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

CREATE SCHEMA fundme_extensions;
REVOKE ALL ON SCHEMA fundme_extensions FROM PUBLIC;
CREATE EXTENSION pgcrypto WITH SCHEMA fundme_extensions VERSION '1.3';
