import { randomUUID } from "node:crypto";
import { required } from "./validation";
import { type getSupabaseAdmin } from "@/lib/assessment/database";

import {
  RazorpayConfigurationError, RazorpayHttpError, type Subscription, type SubscriptionIntent, hostedCheckoutUrl, matchesSubscription, provider, providerItems, processedRefunds,
  reconciledCharge, subscriptionEntity, subscriptionIntent, subscriptionInvoices,
} from "./razorpay";

type BillingDatabase = ReturnType<typeof getSupabaseAdmin>;

export async function localSubscription(db: BillingDatabase, owner: string | null, providerId: string | null = null) {
  const { data, error } = await db.rpc("get_fundme_subscription", { p_owner: owner, p_provider: providerId });
  if (error) throw new Error("Subscription lookup failed");
  return data ? required(subscriptionIntent(data)) : null;
}

export async function bindSubscription(db: BillingDatabase, intent: SubscriptionIntent, subscription: Subscription) {
  if (!matchesSubscription(subscription, intent)) throw new Error("Razorpay subscription does not match its intent");
  const { data, error } = await db.rpc("bind_fundme_subscription", {
    p_intent: intent.id, p_provider: subscription.id, p_checkout: hostedCheckoutUrl(subscription.short_url),
  });
  if (error) throw new Error("Subscription binding failed");
  return required(subscriptionIntent(data));
}

export async function processBillingEvent(db: BillingDatabase, intent: SubscriptionIntent, event: {
  id?: string; type: string; at: number; status?: Subscription["status"]; cancel?: boolean;
  charge?: NonNullable<Awaited<ReturnType<typeof reconciledCharge>>>; refund?: { id: string; payment: string; amount: number };
}) {
  let charge;
  if (event.charge) {
    const candidate = event.charge;
    const tracked = await db.rpc("track_fundme_subscription_payment", {
      p_intent: intent.id, p_provider: intent.provider_id, p_payment: candidate.payment, p_invoice: candidate.invoice,
      p_plan: candidate.plan, p_amount: candidate.amount, p_currency: candidate.currency,
    });
    if (tracked.error || !tracked.data) throw new Error("Subscription payment source could not be bound");
    // Once the payment is bound, a concurrent refund resolves to this intent
    // even before the grant exists. Earlier refunds come from the provider query.
    charge = { ...candidate, refunds: await processedRefunds(candidate.payment) };
  }
  const { error } = await db.rpc("process_fundme_subscription_event", {
    p_intent: intent.id, p_account: intent.account_id, p_provider: intent.provider_id,
    p_event_id: event.id ?? null, p_event: event.type, p_at: event.at, p_status: event.status ?? null,
    p_cancel: event.cancel ?? null, p_charge: charge ?? null, p_refund: event.refund ?? null,
  });
  if (error) throw new Error("Subscription event processing failed");
}

const terminalStatuses: ReadonlySet<string> = new Set(["cancelled", "completed", "expired"]);

async function dispatchCancellation(db: BillingDatabase, intent: SubscriptionIntent) {
  if (!intent.provider_id) return;
  const attempt = randomUUID();
  const lease = await db.rpc("lease_fundme_cancellation", { p_intent: intent.id, p_attempt: attempt });
  if (lease.error) throw new Error("Could not lease cancellation dispatch");
  if (!lease.data) return;
  const transition = (next: "unknown" | "rejected") => db.rpc("transition_fundme_cancellation_attempt", {
    p_intent: intent.id, p_attempt: attempt, p_next: next,
  });
  // A crash before this write leaves an expiring lease. Once it commits,
  // delivery is ambiguous until the provider responds or an operator checks.
  const started = await transition("unknown");
  if (started.error) throw new Error("Could not start cancellation dispatch");
  if (!started.data) return;
  try {
    const outgoing = required(subscriptionEntity(await provider(`subscriptions/${intent.provider_id}/cancel`, { cancel_at_cycle_end: true })));
    if (!matchesSubscription(outgoing, intent)) throw new Error("Razorpay cancellation did not match its intent");
    await processBillingEvent(db, intent, {
      type: "customer_cancel", at: Math.floor(Date.now() / 1000), status: outgoing.status, cancel: !terminalStatuses.has(outgoing.status),
    });
  } catch (failure) {
    if (failure instanceof RazorpayConfigurationError
      || (failure instanceof RazorpayHttpError && [400, 401, 403, 404, 422].includes(failure.status))) {
      const rejected = await transition("rejected");
      if (rejected.error) throw new Error("Could not record provider cancellation rejection");
      return;
    }
    console.error("FundMe subscription cancellation awaits provider confirmation");
  }
}

export async function requestSubscriptionCancellation(db: BillingDatabase, owner: string, intent: SubscriptionIntent) {
  if (!intent.provider_id || terminalStatuses.has(intent.status) || intent.cancel_scheduled) return;
  if (!intent.cancelRequested) {
    const request = await db.rpc("request_fundme_cancellation", { p_owner: owner, p_intent: intent.id });
    if (request.error) throw new Error("Could not persist cancellation request");
  }
  await dispatchCancellation(db, intent);
}

export async function reconcileSubscription(db: BillingDatabase, intent: SubscriptionIntent) {
  const observedAt = Math.floor(Date.now() / 1000);
  let subscription: Subscription | null = null;
  if (intent.provider_id) {
    subscription = required(subscriptionEntity(await provider(`subscriptions/${intent.provider_id}`)));
  } else if (intent.created_at) {
    // A lost API response can leave a local intent unbound. Recover only an exact
    // provider notes/plan match and never issue another create for this intent.
    const from = Math.max(1, Math.floor(Date.parse(intent.created_at) / 1000) - 60);
    for (let skip = 0; skip < 500; skip += 100) {
      const rows = providerItems(await provider(`subscriptions?from=${from}&count=100&skip=${skip}`));
      const matches = rows.map(subscriptionEntity).filter((row) => row && matchesSubscription(row, intent));
      if (matches.length > 1) throw new Error("More than one checkout matches the subscription intent");
      if (matches[0]) {
        subscription = matches[0];
        intent = await bindSubscription(db, intent, subscription);
        break;
      }
      if (rows.length < 100) break;
    }
  }
  if (!subscription) throw new Error("Provider checkout is awaiting recovery");
  if (!matchesSubscription(subscription, intent)) throw new Error("Razorpay subscription does not match its intent");
  let cancel = intent.cancelRequested && subscription.cancelAtCycleEnd;
  if (intent.cancelRequested && !intent.cancel_scheduled && !cancel && !terminalStatuses.has(subscription.status)
    && subscription.hasScheduledChanges && subscription.scheduledAt) {
    try {
      const pending = subscriptionEntity(await provider(`subscriptions/${subscription.id}/retrieve_scheduled_changes`));
      // The parent flag also covers changes to the plan or quantity. Require
      // a matching pending cancellation or keep the request unresolved.
      cancel = Boolean(pending && matchesSubscription(pending, intent)
        && (pending.cancelAtCycleEnd || pending.status === "cancelled"));
    } catch {
      // Some provider states expose only the generic schedule flag. Continue
      // checking invoices and wait for explicit or terminal evidence.
    }
  }
  await processBillingEvent(db, intent, { type: "reconcile_status", at: observedAt, status: subscription.status, cancel });
  if (intent.cancelRequested && !cancel && !terminalStatuses.has(subscription.status) && !subscription.hasScheduledChanges) {
    await dispatchCancellation(db, intent);
  }


  const invoices = (await subscriptionInvoices(subscription.id)).sort((first, second) => first.id.localeCompare(second.id));
  const remaining = invoices.filter((invoice) => !intent.reconcileAfter || invoice.id.localeCompare(intent.reconcileAfter) > 0);
  const batch = remaining.slice(0, 4);
  await Promise.all(batch.map(async (invoice) => {
    const charge = await reconciledCharge(intent, invoice);
    if (charge) await processBillingEvent(db, intent, { type: "reconcile_invoice", at: 0, charge });
  }));
  const next = remaining.length > batch.length ? batch.at(-1)?.id ?? null : null;
  const progress = await db.rpc("advance_fundme_reconciliation", { p_intent: intent.id, p_previous: intent.reconcileAfter, p_next: next });
  if (progress.error) throw new Error("Subscription reconciliation progress could not be saved");
}
