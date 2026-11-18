import { object, providerId, required } from "@/lib/billing/validation";
import { getSupabaseAdmin } from "@/lib/assessment/database";
import { applicationJson } from "@/lib/applications/server";
import {
  fundmeNotes, matchesSubscription, provider, paymentEntity, reconciledCharge, refundEntity, subscriptionEntity,
  subscriptionIntent, subscriptionInvoices, validProviderSignature, webhookEnvelope,
} from "@/lib/billing/razorpay";
import { localTopup, matchesTopupOrder, reconcileTopup } from "@/lib/billing/topup";
import { localSubscription, processBillingEvent } from "@/lib/billing/server";

export const runtime = "nodejs";

const subscriptionEvents = new Set([
  "subscription.authenticated", "subscription.activated", "subscription.charged", "subscription.completed",
  "subscription.updated", "subscription.pending", "subscription.halted", "subscription.cancelled",
  "subscription.paused", "subscription.resumed",
]);

export async function POST(request: Request) {
  const secrets = [process.env.FUNDME_RAZORPAY_WEBHOOK_SECRET, process.env.FUNDME_RAZORPAY_PREVIOUS_WEBHOOK_SECRET]
    .filter((secret): secret is string => Boolean(secret && secret.length >= 16));
  if (!secrets.length) return applicationJson({ error: "Webhook unavailable." }, 503);
  const raw = new Uint8Array(await request.arrayBuffer());
  const signature = request.headers.get("x-razorpay-signature");
  if (!secrets.some((secret) => validProviderSignature(raw, signature, secret))) {
    return applicationJson({ error: "Invalid webhook signature." }, 401);
  }
  const eventId = request.headers.get("x-razorpay-event-id");
  if (!eventId || !/^[\w-]{1,160}$/.test(eventId)) return applicationJson({ error: "A webhook event ID is required." }, 400);
  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    return applicationJson({ error: "Invalid webhook payload." }, 400);
  }
  const parsed = webhookEnvelope(input);
  if (!parsed) return applicationJson({ error: "Invalid webhook envelope." }, 400);
  const { account_id: account, created_at: at, event: type, payload } = parsed;
  const ok = () => applicationJson({ received: true });
  try {
    if (subscriptionEvents.has(type)) {
      const candidate = object(payload.subscription)?.entity;
      if (!candidate || typeof candidate !== "object" || !("notes" in candidate)
        || !fundmeNotes(candidate.notes)) return ok();
      const subscription = required(subscriptionEntity(candidate));
      const db = getSupabaseAdmin();
      const intent = await localSubscription(db, null, subscription.id);
      if (!intent || intent.account_id !== account || !matchesSubscription(subscription, intent)) return ok();
      let charge;
      if (type === "subscription.charged") {
        const payment = required(paymentEntity(object(payload.payment)?.entity));
        if (payment.amount !== intent.amount || payment.currency !== intent.currency) return ok();
        const [invoice] = await subscriptionInvoices(subscription.id, payment.invoice_id);
        if (!invoice) throw new Error("The charged subscription invoice is not available");
        charge = await reconciledCharge(intent, invoice, payment);
        if (!charge) return ok();
      }
      await processBillingEvent(db, intent, { id: eventId, type, at, status: subscription.status, charge });
    } else if (type === "order.paid") {
      const order = object(object(payload.order)?.entity);
      if (!order || !fundmeNotes(order.notes) || !providerId(order.id, "order")) return ok();
      const payment = object(object(payload.payment)?.entity);
      if (!providerId(payment?.id, "pay")) return ok();
      const db = getSupabaseAdmin();
      const intent = await localTopup(db, null, null, order.id);
      if (!intent || intent.account_id !== account || !matchesTopupOrder(order, intent)) return ok();
      if (!await reconcileTopup(db, intent, payment.id, { eventId })) throw new Error("Order is not yet captured");
    } else if (type === "refund.processed") {
      const refund = required(refundEntity(object(payload.refund)?.entity));
      const db = getSupabaseAdmin();
      const match = await db.rpc("fundme_refund_subscription", { p_account: account, p_payment: refund.payment_id });
      if (match.error) throw new Error("Refund scope lookup failed");
      // For refunds delivered before their charge, charge reconciliation reads processed refunds
      // from Razorpay before granting. Shared-account payments without a FundMe match leave no rows.
      if (match.data) {
        const intent = required(subscriptionIntent(match.data));
        await processBillingEvent(db, intent, {
          id: eventId, type, at, refund: { id: refund.id, payment: refund.payment_id, amount: refund.amount },
        });
      } else {
        const payment = object(await provider(`payments/${refund.payment_id}`));
        if (providerId(payment?.order_id, "order")) {
          const topup = await localTopup(db, null, null, payment.order_id);
          if (topup?.account_id === account) await reconcileTopup(db, topup, refund.payment_id, {
            eventId, refund: { id: refund.id, amount: refund.amount },
          });
        }
      }
    }
    return ok();
  } catch {
    console.error("FundMe billing webhook could not be processed", { type });
    return applicationJson({ error: "Webhook processing unavailable." }, 503);
  }
}
