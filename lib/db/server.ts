import "server-only";

import { attachDatabasePool } from "@vercel/functions/db-connections";
import pg, { type PoolConfig, type QueryResultRow } from "pg";

export type DatabaseError = { code: string; message: string };
export type DatabaseResult<T> = { data: T; error: null } | { data: null; error: DatabaseError };

function sqlState(error: unknown) {
  // Only a PostgreSQL SQLSTATE is safe to carry past the database boundary.
  return error instanceof pg.DatabaseError && /^[0-9A-Z]{5}$/.test(error.code ?? "")
    ? error.code!
    : "UNAVAILABLE";
}

// Historical assessment functions use P0001 for fixed domain errors. Keep
// these messages scoped to their operation; generic SQL errors stay private.
const assessmentErrors: Record<string, readonly string[]> = {
  rpc_claim_assessment: [
    "clerk_user_id is required", "claim_token is required", "Assessment not found for the provided claim token.",
    "This assessment has already been claimed by another account.",
  ],
  rpc_save_assessment: ["claim_token is required", "This assessment has already been claimed by another account."],
  rpc_create_or_get_share_token: [
    "assessment_id or claim_token required", "Assessment not found for sharing",
    "Access denied: only the assessment owner can create a public share link.",
    "Access denied: claim_token required to share an unclaimed assessment.",
  ],
  rpc_get_assessment_by_claim_token: ["Access denied: assessment belongs to another account."],
};

export function runtimeDatabaseConfig(): PoolConfig {
  const connection = process.env.DATABASE_URL;
  if (!connection) throw new Error("DATABASE_URL is required.");
  try {
    const url = new URL(connection);
    const user = decodeURIComponent(url.username);
    const database = decodeURIComponent(url.pathname.slice(1));
    const password = decodeURIComponent(url.password);
    if (!["postgres:", "postgresql:"].includes(url.protocol)
      || user !== "fundme_runtime" || !password || !database
      || !/^[a-z0-9-]+-pooler\.[a-z0-9.-]+\.neon\.tech$/.test(url.hostname)
      || (url.port && url.port !== "5432")) {
      throw new Error("Invalid database endpoint");
    }

    // Pass fields separately so URI options cannot override TLS verification.
    return { host: url.hostname, port: 5432, user, password, database, ssl: { rejectUnauthorized: true } };
  } catch {
    throw new Error("DATABASE_URL must point to the pooled Neon runtime login.");
  }
}

export function createDatabaseExecutor(connection: PoolConfig) {
  const pool = new pg.Pool({
    ...connection,
    max: 5,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 3_000,
    query_timeout: 6_000,
    allowExitOnIdle: true,
  });
  if (process.env.VERCEL === "1") attachDatabasePool(pool);
  pool.on("error", (error) => {
    console.error("Database operation failed", { operation: "idle_connection", code: sqlState(error) });
  });

  async function rows<T extends QueryResultRow>(
    operation: string, sql: string, values: readonly unknown[] = [],
  ): Promise<DatabaseResult<T[]>> {
    let client;
    let destroy = false;
    try {
      client = await pool.connect();
      // SET LOCAL holds the timeout only for this transaction on the Neon pooler.
      await client.query("BEGIN; SET LOCAL statement_timeout = '4s'; SET LOCAL idle_in_transaction_session_timeout = '6s'");
      const result = await client.query<T>(sql, [...values]);
      await client.query("COMMIT");
      return { data: result.rows, error: null };
    } catch (error) {
      // Dropping a failed checkout rolls back open transactions, including when
      // the client timed out and cannot establish the outcome of a statement.
      destroy = true;
      const code = sqlState(error);
      console.error("Database operation failed", { operation, code });
      const message = error instanceof pg.DatabaseError && (["PT400", "PT404", "PT409"].includes(code)
        || (code === "P0001" && assessmentErrors[operation]?.includes(error.message)))
        ? error.message // The baseline uses fixed, public-facing messages for these states.
        : "Database operation unavailable.";
      return { data: null, error: { code, message } };
    } finally {
      client?.release(destroy);
    }
  }

  async function first<T extends QueryResultRow>(operation: string, sql: string, values?: readonly unknown[]): Promise<DatabaseResult<T | null>> {
    const result = await rows<T>(operation, sql, values);
    return result.error ? result : { data: result.data[0] ?? null, error: null };
  }

  async function scalar<T>(operation: string, sql: string, values?: readonly unknown[]): Promise<DatabaseResult<T | null>> {
    const result = await first<{ value: T }>(operation, sql, values);
    return result.error ? result : { data: result.data?.value ?? null, error: null };
  }

  return { rows, first, scalar, close: () => pool.end() };
}

export type DatabaseExecutor = ReturnType<typeof createDatabaseExecutor>;

// PostgreSQL distinguishes SQL NULL from a JSONB value and JS arrays from SQL arrays.
export function json(value: unknown) {
  return value == null ? null : JSON.stringify(value);
}
