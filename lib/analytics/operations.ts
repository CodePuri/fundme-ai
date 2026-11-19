import "server-only";
import { getDatabase } from "../db/database.ts";
import type { OperationsDataset } from "../db/operations.ts";

export function operationsDataset(env: NodeJS.ProcessEnv = process.env): OperationsDataset {
  const list = (value: string | undefined) => (value ?? "").split(/[,\s]+/).filter(Boolean);
  const fixtureBillingAccounts = list(env.FUNDME_ANALYTICS_FIXTURE_BILLING_ACCOUNTS);
  if (env.FUNDME_RAZORPAY_KEY_ID?.startsWith("rzp_test_") && env.FUNDME_RAZORPAY_ACCOUNT_ID) {
    fixtureBillingAccounts.push(env.FUNDME_RAZORPAY_ACCOUNT_ID);
  }
  return {
    fixtureEnvironment: env.FUNDME_ANALYTICS_DATASET !== "live",
    fixtureOwners: list(env.FUNDME_ANALYTICS_FIXTURE_OWNER_IDS),
    fixtureBillingAccounts: [...new Set(fixtureBillingAccounts)],
  };
}

export async function readOperationsMetrics() {
  try {
    const result = await getDatabase().getOperationsMetrics(operationsDataset());
    return result.data;
  } catch {
    return null;
  }
}
