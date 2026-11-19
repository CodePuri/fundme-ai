import { billingRepository } from "./billing.ts";
import { emailRepository } from "./email.ts";
import { filingsRepository } from "./filings.ts";
import { operationsRepository } from "./operations.ts";
import { foundersRepository } from "./founders.ts";
import { createDatabaseExecutor, runtimeDatabaseConfig, type DatabaseExecutor } from "./server.ts";

export type { EmailPreferenceRow } from "./email.ts";

export function createDatabase(executor: DatabaseExecutor) {
  return {
    ...foundersRepository(executor),
    ...filingsRepository(executor),
    ...billingRepository(executor),
    ...emailRepository(executor),
    ...operationsRepository(executor),
  };
}

export type Database = ReturnType<typeof createDatabase>;
let database: Database | undefined;

export function getDatabase() {
  return database ??= createDatabase(createDatabaseExecutor(runtimeDatabaseConfig()));
}
