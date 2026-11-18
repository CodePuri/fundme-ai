import { createHmac, timingSafeEqual } from "node:crypto";

import { isApplicationUuid } from "../applications/contract.ts";
import { currencyCode, integer, object, providerId, required } from "./validation.ts";

const subscriptionStatuses = ["created", "authenticated", "active", "pending", "halted", "paused", "resumed", "cancelled", "completed", "expired"] as const;
type SubscriptionStatus = typeof subscriptionStatuses[number];

function subscriptionStatus(value: unknown): value is SubscriptionStatus {
  return subscriptionStatuses.some((status) => status === value);
}

export function fundmeNotes(value: unknown) {
  const row = object(value);
  return row?.app === "fundme" && isApplicationUuid(row.fundme_intent) && isApplicationUuid(row.fundme_buyer)
    ? { app: row.app, fundme_intent: row.fundme_intent, fundme_buyer: row.fundme_buyer } : null;
}

export function subscriptionEntity(value: unknown) {
  const row = object(value);
  if (!row || !providerId(row.id, "sub") || !providerId(row.plan_id, "plan") || row.quantity !== 1 || !subscriptionStatus(row.status)) return null;
  const notes = fundmeNotes(row.notes);
  return notes ? {
    id: row.id, plan_id: row.plan_id, notes, status: row.status, short_url: row.short_url,
    hasScheduledChanges: row.has_scheduled_changes === true,
    scheduledAt: integer(row.change_scheduled_at, 1, 253402300799) ? row.change_scheduled_at : null,
    cancelAtCycleEnd: row.cancel_at_cycle_end === true || row.cancel_at_cycle_end === 1,
  } : null;
}

export function paymentEntity(value: unknown) {
  const row = object(value);
  return row && providerId(row.id, "pay") && providerId(row.invoice_id, "inv")
    && (row.status === "captured" || row.status === "refunded") && integer(row.amount) && currencyCode(row.currency)
    ? { id: row.id, invoice_id: row.invoice_id, amount: row.amount, currency: row.currency } : null;
}

function invoiceEntity(value: unknown) {
  const row = object(value);
  return row && providerId(row.id, "inv") && providerId(row.payment_id, "pay") && row.status === "paid"
    && integer(row.amount) && row.amount === row.amount_paid && row.amount_due === 0 && currencyCode(row.currency)
    && integer(row.billing_start, 1, 253402300799) && integer(row.billing_end, row.billing_start + 1, 253402300799)
    ? { id: row.id, payment_id: row.payment_id, amount: row.amount, currency: row.currency, billing_start: row.billing_start, billing_end: row.billing_end }
    : null;
}

export function refundEntity(value: unknown) {
  const row = object(value);
  return row && providerId(row.id, "rfnd") && providerId(row.payment_id, "pay") && row.status === "processed" && integer(row.amount)
    ? { id: row.id, payment_id: row.payment_id, amount: row.amount } : null;
}

export function webhookEnvelope(value: unknown) {
  const row = object(value);
  const payload = object(row?.payload);
  return row && payload && providerId(row.account_id, "acc") && typeof row.event === "string" && row.event.length <= 120
    && integer(row.created_at, 1, 253402300799)
    ? { account_id: row.account_id, created_at: row.created_at, event: row.event, payload }
    : null;
}

export function subscriptionIntent(value: unknown) {
  const row = object(value);
  if (!row || !isApplicationUuid(row.id) || !isApplicationUuid(row.startup_id) || !providerId(row.account_id, "acc") || !providerId(row.plan_id, "plan")
    || !(row.provider_id === null || providerId(row.provider_id, "sub")) || !integer(row.amount) || !currencyCode(row.currency)
    || !integer(row.allowance) || !integer(row.total_cycles) || typeof row.status !== "string" || typeof row.cancel_scheduled !== "boolean") return null;
  return {
    id: row.id, startup_id: row.startup_id, account_id: row.account_id, provider_id: row.provider_id, plan_id: row.plan_id, amount: row.amount,
    currency: row.currency, allowance: row.allowance, total_cycles: row.total_cycles, status: row.status, cancel_scheduled: row.cancel_scheduled,
    cancelRequested: typeof row.cancel_requested_at === "string",
    reconcileAfter: typeof row.reconcile_after === "string" ? row.reconcile_after : null,
    created_at: typeof row.created_at === "string" ? row.created_at : null,
  };
}

export type SubscriptionIntent = NonNullable<ReturnType<typeof subscriptionIntent>>;
export type Subscription = NonNullable<ReturnType<typeof subscriptionEntity>>;

export function billingSaleConfig(env = process.env) {
  if (env.FUNDME_BILLING_ENABLED !== "true" || env.FUNDME_SUBSCRIPTION_ROLLOVER !== "none"
    || env.FUNDME_SUBSCRIPTION_EXPIRY !== "cycle_end"
    || env.FUNDME_SUBSCRIPTION_GRACE_DAYS !== "0" || !env.FUNDME_RAZORPAY_KEY_ID?.match(/^rzp_(test|live)_[A-Za-z0-9]+$/)
    || (env.FUNDME_RAZORPAY_KEY_SECRET?.length ?? 0) < 16 || (env.FUNDME_RAZORPAY_WEBHOOK_SECRET?.length ?? 0) < 16) return null;
  const account = env.FUNDME_RAZORPAY_ACCOUNT_ID;
  const plan = env.FUNDME_RAZORPAY_PLAN_ID;
  const currency = env.FUNDME_RAZORPAY_CURRENCY;
  const amount = Number(env.FUNDME_RAZORPAY_AMOUNT);
  const allowance = Number(env.FUNDME_SUBSCRIPTION_ALLOWANCE);
  const cycles = Number(env.FUNDME_SUBSCRIPTION_CYCLES);
  const terms = env.FUNDME_SUBSCRIPTION_TERMS?.trim();
  const period = env.FUNDME_RAZORPAY_PLAN_PERIOD;
  const interval = Number(env.FUNDME_RAZORPAY_PLAN_INTERVAL);
  if (!providerId(account, "acc") || !providerId(plan, "plan") || !currencyCode(currency)
    || !integer(amount) || !integer(allowance, 1, 1000) || !integer(cycles, 1, 120)
    || !terms || terms.length > 2000 || !period || !["daily", "weekly", "monthly", "yearly"].includes(period) || !integer(interval)) return null;
  return { account, plan, currency, amount, allowance, cycles, period, interval, terms, expiry: "cycle_end", rollover: "none", graceDays: 0 } as const;
}

export function validProviderSignature(raw: string | Uint8Array, signature: string | null, secret: string) {
  if (!signature || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  return timingSafeEqual(Buffer.from(signature, "hex"), createHmac("sha256", secret).update(raw).digest());
}

export function matchesSubscription(subscription: Subscription, intent: SubscriptionIntent) {
  return subscription.notes.fundme_intent === intent.id && subscription.notes.fundme_buyer === intent.startup_id && subscription.plan_id === intent.plan_id
    && (intent.provider_id === null || subscription.id === intent.provider_id);
}

export function hostedCheckoutUrl(raw: unknown) {
  if (typeof raw !== "string") return null;
  const url = URL.parse(raw);
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port
    || !["rzp.io", "rzp.in", "razorpay.com", "pay.razorpay.com", "api.razorpay.com"].includes(url.hostname)) return null;
  return url.href;
}

export class RazorpayConfigurationError extends Error {}

export class RazorpayHttpError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(status: number, code: string | undefined) {
    super(`Razorpay request failed (${status})`);
    this.status = status;
    this.code = code;
  }
}

export async function provider(path: string, body?: object): Promise<unknown> {
  const key = process.env.FUNDME_RAZORPAY_KEY_ID;
  const secret = process.env.FUNDME_RAZORPAY_KEY_SECRET;
  if (!key || !secret) throw new RazorpayConfigurationError("Razorpay credentials unavailable");
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    const error = object(object(await response.json().catch(() => null))?.error);
    throw new RazorpayHttpError(response.status, typeof error?.code === "string" ? error.code : undefined);
  }
  return response.json();
}

export async function verifyProviderPlan(config: NonNullable<ReturnType<typeof billingSaleConfig>>) {
  const plan = required(object(await provider(`plans/${config.plan}`)));
  const item = required(object(plan.item));
  if (plan.id !== config.plan || item.amount !== config.amount || item.currency !== config.currency
    || plan.period !== config.period || plan.interval !== config.interval) throw new Error("Razorpay plan does not match FundMe configuration");
}

export function providerItems(value: unknown): unknown[] {
  const items = object(value)?.items;
  if (!Array.isArray(items) || items.length > 100) throw new Error("Invalid Razorpay collection");
  return items;
}
export async function subscriptionInvoices(subscription: string, onlyInvoice?: string) {
  const invoices = [];
  for (let skip = 0; skip < 500; skip += 100) {
    const items = providerItems(await provider(`invoices?subscription_id=${subscription}&count=100&skip=${skip}`));
    for (const row of items) {
      const invoice = invoiceEntity(row);
      if (invoice && (!onlyInvoice || invoice.id === onlyInvoice)) invoices.push(invoice);
    }
    if (items.length < 100 || (onlyInvoice && invoices.length)) return invoices;
  }
  throw new Error("Razorpay invoice pagination exhausted");
}

export async function reconciledCharge(intent: SubscriptionIntent, invoice: NonNullable<ReturnType<typeof invoiceEntity>>, signedPayment?: NonNullable<ReturnType<typeof paymentEntity>>) {
  const payment = required(paymentEntity(await provider(`payments/${invoice.payment_id}`)));
  if (signedPayment !== undefined && signedPayment.id !== payment.id) {
    throw new Error("Razorpay payment did not match the charged event");
  }
  if (payment.id !== invoice.payment_id || payment.invoice_id !== invoice.id
    || payment.amount !== invoice.amount || payment.currency !== invoice.currency
    || invoice.amount !== intent.amount || invoice.currency !== intent.currency) return null;

  return { payment: payment.id, invoice: invoice.id, start: invoice.billing_start, end: invoice.billing_end,
    amount: payment.amount, currency: payment.currency, plan: intent.plan_id };
}

export async function processedRefunds(paymentId: string) {
  const refunds = new Map<string, { id: string; amount: number }>();
  for (let skip = 0; skip < 500; skip += 100) {
    const items = providerItems(await provider(`payments/${paymentId}/refunds?count=100&skip=${skip}`));
    for (const row of items) {
      const result = refundEntity(row);
      if (result && result.payment_id === paymentId) refunds.set(result.id, { id: result.id, amount: result.amount });
    }
    if (items.length < 100) return [...refunds.values()];
  }
  throw new Error("Razorpay refund pagination exhausted");
}
