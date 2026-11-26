import { getDatabase } from "@/lib/db/database";
import { applicationJson } from "@/lib/applications/server";
import { authorizedEmailRequest, validEmailSecret } from "@/lib/email/security";
import { billingSaleConfig, subscriptionIntent } from "@/lib/billing/razorpay";
import { reconcileSubscription } from "@/lib/billing/server";

export const maxDuration = 60;

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!validEmailSecret(cronSecret)) {
    return applicationJson({ error: "Billing reconciliation scheduler is unavailable." }, 503);
  }
  if (!authorizedEmailRequest(request, cronSecret)) {
    return applicationJson({ error: "Unauthorized." }, 401);
  }

  const config = billingSaleConfig();
  if (!config && !process.env.DATABASE_URL) {
    return applicationJson({
      status: "billing_dormant",
      scanned: 0,
      reconciled: 0,
      sla: { fulfilledCount: 0, flaggedCount: 0, flaggedBatchIds: [] },
    });
  }

  try {
    const db = getDatabase();
    const slaResult = await db.flag_due_submission_batch_sla();
    if (slaResult.error) {
      console.error("Failed to flag due submission batch SLA", slaResult.error.code);
      return applicationJson({ error: "Billing reconciliation failed." }, 503);
    }
    const sla = slaResult.data ?? { fulfilledCount: 0, flaggedCount: 0, flaggedBatchIds: [] };

    if (!config) {
      return applicationJson({
        status: "billing_dormant",
        scanned: 0,
        reconciled: 0,
        sla,
      });
    }

    const result = await db.list_due_fundme_subscription_intents(50);
    if (result.error) {
      console.error("Failed to list due subscription intents", result.error.code);
      return applicationJson({ error: "Billing reconciliation failed." }, 503);
    }

    let reconciledCount = 0;
    const rows = result.data || [];

    for (const row of rows) {
      const intent = subscriptionIntent(row);
      if (intent) {
        try {
          await reconcileSubscription(db, intent);
          reconciledCount++;
        } catch (err) {
          console.error("Failed to reconcile subscription intent", intent.id, err);
        }
      }
    }

    return applicationJson({
      status: "ok",
      scanned: rows.length,
      reconciled: reconciledCount,
      sla,
    });
  } catch (failure) {
    console.error("Scheduled billing reconciliation worker failed.", failure);
    return applicationJson({ error: "Billing reconciliation failed." }, 503);
  }
}
