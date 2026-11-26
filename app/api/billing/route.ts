import { createHash } from "node:crypto";
import { required } from "@/lib/billing/validation";
import {
  billingTopupConfig,
  billingTopupConfigForCurrency,
  billingTopupQuotes,
  isAllowlistedTopupCurrency,
  topupQuote,
  type TopupConfig,
} from "@/lib/billing/topup-config";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";
import {
  billingSaleConfig,
  hostedCheckoutUrl,
  provider,
  RazorpayHttpError,
  subscriptionEntity,
  subscriptionIntent,
  verifyProviderPlan,
} from "@/lib/billing/razorpay";
import { bindSubscription, localSubscription, requestSubscriptionCancellation, reconcileSubscription } from "@/lib/billing/server";

function sanitizeTopup(config: TopupConfig | null) {
  if (!config) return null;
  const { amount, currency, credits, terms, expiry } = config;
  return { amount, currency, credits, terms, expiry, quoteId: topupQuote(config) };
}

function publicTopups() {
  const quotes = billingTopupQuotes();
  const stripAccount = (quote: NonNullable<typeof quotes.inr> | null) =>
    quote
      ? {
          amount: quote.amount,
          currency: quote.currency,
          credits: quote.credits,
          terms: quote.terms,
          expiry: quote.expiry,
          quoteId: quote.quoteId,
        }
      : null;
  return {
    inr: stripAccount(quotes.inr),
    usd: stripAccount(quotes.usd),
  };
}

function publicTopup(requestedCurrency?: string | null) {
  const normalized = requestedCurrency?.trim().toUpperCase();
  if (normalized) {
    if (!isAllowlistedTopupCurrency(normalized)) return null;
    return sanitizeTopup(billingTopupConfigForCurrency(normalized));
  }
  return sanitizeTopup(billingTopupConfigForCurrency() ?? billingTopupConfig());
}

function publicOffer() {
  const config = billingSaleConfig();
  if (!config) return null;
  const { amount, currency, allowance, period, interval, cycles, terms, expiry, rollover, graceDays } = config;
  const quoteId = createHash("sha256").update(JSON.stringify(config)).digest("hex");
  return { amount, currency, allowance, period, interval, cycles, terms, expiry, rollover, graceDays, quoteId };
}

export function GET(request: Request) {
  return applicationRequest(async (owner, db) => {
    const requestedCurrency = typeof request?.url === "string" ? new URL(request.url).searchParams.get("currency") : null;
    if (requestedCurrency !== null && !isAllowlistedTopupCurrency(requestedCurrency.trim().toUpperCase())) {
      return applicationJson({ error: "Unsupported currency. Choose INR or USD." }, 400);
    }
    const balance = await db.application_credit_balance({ p_owner: owner });
    if (balance.error) return applicationResult(balance, "billing_balance");
    const offer = publicOffer();
    return applicationJson({
      balance: balance.data,
      checkoutEnabled: Boolean(offer),
      offer,
      topup: publicTopup(requestedCurrency),
      topups: publicTopups(),
    });
  });
}

export function POST(request: Request) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send a JSON request." }, 415);
    const input = await request.json().catch(() => null);
    const action = input?.action;
    if (action === "checkout") {
      const config = billingSaleConfig();
      if (!config) return applicationJson({ error: "Subscription checkout is currently unavailable." }, 503);
      if (publicOffer()?.quoteId !== input?.quoteId) return applicationJson({ error: "This offer changed. Reload settings before continuing." }, 409);
      await verifyProviderPlan(config);
      const checkoutExpiresAt = Math.floor(Date.now() / 1000) + 86400;
      const result = await db.begin_fundme_subscription({
        p_owner: owner, p_account: config.account, p_plan: config.plan, p_amount: config.amount,
        p_currency: config.currency, p_allowance: config.allowance, p_cycles: config.cycles,
        p_period: config.period, p_interval: config.interval, p_terms: config.terms, p_expiry: config.expiry,
        p_rollover: config.rollover, p_grace_days: config.graceDays, p_checkout_expires_at: checkoutExpiresAt,
      });
      if (result.error) return applicationResult(result, "billing_begin");
      const intent = required(subscriptionIntent(result.data));
      let created: unknown;
      try {
        created = await provider("subscriptions", {
          plan_id: intent.plan_id, quantity: 1, total_count: intent.total_cycles,
          customer_notify: false, expire_by: checkoutExpiresAt,
          notes: { app: "fundme", fundme_intent: intent.id, fundme_buyer: intent.startup_id },
        });
      } catch (failure) {
        if (!(failure instanceof RazorpayHttpError)) throw failure;
        const refusedAccess = failure.status === 401 || failure.status === 403;
        const rejectedInput = [400, 422].includes(failure.status) && failure.code === "BAD_REQUEST_ERROR";
        if (!refusedAccess && !rejectedInput) throw failure;
        const rejected = await db.reject_fundme_subscription_checkout({
          p_owner: owner, p_intent: intent.id, p_http_status: failure.status,
        });
        if (rejected.error) return applicationResult(rejected, "billing_checkout_rejection");
        if (!rejected.data) throw new Error("Could not record provider checkout rejection");
        return applicationJson({ error: "Razorpay declined to create checkout. Reload settings before trying again." }, 503);
      }
      const subscription = required(subscriptionEntity(created));
      await bindSubscription(db, intent, subscription);
      const url = hostedCheckoutUrl(subscription.short_url);
      if (!url) return applicationJson({ error: "Checkout was created without a usable payment link. Contact FundMe support." }, 503);
      return applicationJson({ checkoutUrl: url });
    }

    if (action !== "reconcile" && action !== "cancel") return applicationJson({ error: "Invalid billing action." }, 400);
    const intent = await localSubscription(db, owner);
    if (!intent || intent.status === "checkout_rejected") return applicationJson({ error: "No subscription was found." }, 404);
    if (action === "reconcile") {
      await reconcileSubscription(db, intent);
    } else {
      if (!intent.provider_id || ["cancelled", "completed", "expired"].includes(intent.status)) {
        return applicationJson({ error: "This subscription cannot be cancelled." }, 409);
      }
      await requestSubscriptionCancellation(db, owner, intent);
    }
    const balance = await db.application_credit_balance({ p_owner: owner });
    if (balance.error) return applicationResult(balance, "billing_balance");
    const offer = publicOffer();
    return applicationJson({
      balance: balance.data,
      checkoutEnabled: Boolean(offer),
      offer,
      topup: publicTopup(),
      topups: publicTopups(),
    });
  });
}
