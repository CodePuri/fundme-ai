import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { join } from "node:path";
import { createDatabase } from "../../lib/db/database.ts";
import { createDatabaseExecutor } from "../../lib/db/server.ts";

export function localDatabase(context, { socket, port = 5432, neon = true, database = "fundme_neon" }) {
  assert.ok(socket && statSync(join(socket, `.s.PGSQL.${port}`)).isSocket());
  const executor = createDatabaseExecutor(neon
    ? { host: socket, port: Number(port), user: "fundme_runtime", database }
    : { host: socket, port: Number(port), user: "postgres", database: "fundme_application_test", options: "-c role=service_role" });
  context.after(() => executor.close());
  return createDatabase(executor);
}
