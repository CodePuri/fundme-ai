import { isApplicationUuid } from "@/lib/applications/contract";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";
import { provider, validProviderSignature } from "@/lib/billing/razorpay";
import { localTopup, matchesTopupOrder, reconcileTopup, topupIntent } from "@/lib/billing/topup";
import {
  billingTopupConfigForCurrency,
  isAllowlistedTopupCurrency,
  TOPUP_PACK_ALLOWLIST,
  topupQuote,
} from "@/lib/billing/topup-config";
import { object, providerId, required } from "@/lib/billing/validation";

export function POST(request: Request) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send a JSON request." }, 415);
    const input = object(await request.json().catch(() => null));
    if (!input || !isApplicationUuid(input.intent)) return applicationJson({ error: "Invalid checkout request." }, 400);
    if (input.action === "checkout") {
      const rawCurrency = input.currency;
      let requestedCurrency: string | undefined;
      if (rawCurrency !== undefined) {
        if (typeof rawCurrency !== "string") {
          return applicationJson({ error: "Unsupported currency. Choose INR or USD." }, 400);
        }
        const normalized = rawCurrency.trim().toUpperCase();
        if (!isAllowlistedTopupCurrency(normalized)) {
          return applicationJson({ error: "Unsupported currency. Choose INR or USD." }, 400);
        }
        requestedCurrency = normalized;
      }

      const config = billingTopupConfigForCurrency(requestedCurrency);
      if (!config) return applicationJson({ error: "Credit top-ups are currently unavailable." }, 503);

      const allowlisted = isAllowlistedTopupCurrency(config.currency)
        ? TOPUP_PACK_ALLOWLIST[config.currency]
        : null;
      if (!allowlisted || config.amount !== allowlisted.amount || config.credits !== allowlisted.credits) {
        return applicationJson({ error: "Credit pack configuration is invalid." }, 503);
      }

      // Enforce zero client price or credit tampering against server-side allowlist.
      if (
        (input.amount !== undefined && input.amount !== allowlisted.amount) ||
        (input.credits !== undefined && input.credits !== allowlisted.credits)
      ) {
        return applicationJson({ error: "Invalid top-up amount or credit count." }, 400);
      }

      if (topupQuote(config) !== input.quoteId) {
        return applicationJson({ error: "This offer changed. Reload settings before continuing." }, 409);
      }

      let intent = await localTopup(db, owner, input.intent, null);
      if (!intent) {
        const created = await db.begin_fundme_topup({
          p_owner: owner, p_intent: input.intent, p_account: config.account, p_amount: config.amount,
          p_currency: config.currency, p_credits: config.credits,
        });
        if (created.error) return applicationResult(created, "topup_begin");
        intent = required(topupIntent(created.data));
        const order = required(object(await provider("orders", {
          amount: intent.amount, currency: intent.currency, receipt: intent.id, partial_payment: false,
          notes: { app: "fundme", fundme_intent: intent.id, fundme_buyer: intent.startup_id },
        })));
        if (!providerId(order.id, "order") || !matchesTopupOrder(order, intent)) throw new Error("Razorpay order did not match its intent");
        const binding = await db.bind_fundme_topup({ p_intent: intent.id, p_order: order.id });
        if (binding.error) throw new Error("Top-up checkout binding failed");
        intent = { ...intent, provider_id: order.id };
      }
      if (!intent.provider_id || intent.amount !== config.amount || intent.currency !== config.currency || intent.credits !== config.credits) {
        return applicationJson({ error: "Checkout was interrupted or the offer changed. Start a new checkout." }, 409);
      }
      return applicationJson({
        orderId: intent.provider_id,
        key: process.env.FUNDME_RAZORPAY_KEY_ID,
        amount: intent.amount,
        currency: intent.currency,
        credits: intent.credits,
      });
    }

    if (input.action !== "verify" || !providerId(input.payment, "pay") || typeof input.signature !== "string") {
      return applicationJson({ error: "Invalid checkout verification." }, 400);
    }
    const intent = await localTopup(db, owner, input.intent, null);
    const secret = process.env.FUNDME_RAZORPAY_KEY_SECRET;
    if (!intent?.provider_id || !secret || !validProviderSignature(`${intent.provider_id}|${input.payment}`, input.signature, secret)) {
      return applicationJson({ error: "Checkout verification failed." }, 403);
    }
    if (!await reconcileTopup(db, intent, input.payment)) {
      return applicationJson({ error: "The payment is awaiting provider confirmation. Check your filing balance shortly." }, 409);
    }
    return applicationJson({ verified: true });
  });
}
