import { isApplicationUuid } from "@/lib/applications/contract";
import { type getSupabaseAdmin } from "@/lib/assessment/database";

import { fundmeNotes, provider, processedRefunds } from "./razorpay";
import { currencyCode, integer, object, providerId, required } from "./validation";

export function topupIntent(value: unknown) {
  const row = object(value);
  if (!row || !isApplicationUuid(row.id) || !isApplicationUuid(row.startup_id) || !providerId(row.account_id, "acc")
    || !(row.provider_id === null || providerId(row.provider_id, "order")) || !integer(row.amount)
    || !currencyCode(row.currency) || !integer(row.credits)) return null;
  return { id: row.id, startup_id: row.startup_id, account_id: row.account_id, provider_id: row.provider_id,
    amount: row.amount, currency: row.currency, credits: row.credits };
}

export type Topup = NonNullable<ReturnType<typeof topupIntent>>;
type BillingDb = ReturnType<typeof getSupabaseAdmin>;

export function matchesTopupOrder(order: Record<string, unknown>, intent: Topup) {
  const notes = fundmeNotes(order.notes);
  return providerId(order.id, "order") && (!intent.provider_id || order.id === intent.provider_id)
    && notes?.fundme_intent === intent.id && notes.fundme_buyer === intent.startup_id
    && order.amount === intent.amount && order.currency === intent.currency;
}

export async function localTopup(db: BillingDb, owner: string | null, intent: string | null, order: string | null) {
  const { data, error } = await db.rpc("get_fundme_topup", { p_owner: owner, p_intent: intent, p_order: order });
  if (error) throw new Error("Top-up lookup failed");
  return data ? required(topupIntent(data)) : null;
}

export async function verifiedTopupPayment(intent: Topup, paymentId: string) {
  if (!intent.provider_id) return null;
  const [orderResponse, paymentResponse] = await Promise.all([
    provider(`orders/${intent.provider_id}`), provider(`payments/${paymentId}`),
  ]);
  const order = required(object(orderResponse));
  const payment = required(object(paymentResponse));
  if (!matchesTopupOrder(order, intent) || order.status !== "paid" || order.amount_paid !== intent.amount
    || payment.id !== paymentId || payment.order_id !== intent.provider_id
    || !["captured", "refunded"].includes(String(payment.status))
    || payment.amount !== intent.amount || payment.currency !== intent.currency) return null;
  return payment;
}

export async function reconcileTopup(db: BillingDb, intent: Topup, paymentId: string, options: {
  eventId?: string; refund?: { id: string; amount: number };
} = {}) {
  if (!await verifiedTopupPayment(intent, paymentId)) return false;
  const { error } = await db.rpc("process_fundme_topup_event", {
    p_intent: intent.id, p_account: intent.account_id, p_order: intent.provider_id, p_event_id: options.eventId ?? null,
    p_payment: paymentId, p_amount: intent.amount, p_currency: intent.currency,
    p_refunds: options.refund ? [] : await processedRefunds(paymentId),
    p_refund_id: options.refund?.id ?? null, p_refund_amount: options.refund?.amount ?? null,
  });
  if (error) throw new Error("Top-up processing failed");
  return true;
}
