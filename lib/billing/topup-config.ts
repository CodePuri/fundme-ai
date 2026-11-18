import { createHash } from "node:crypto";

import { currencyCode, integer, providerId } from "./validation.ts";

export function billingTopupConfig(env = process.env) {
  if (env.FUNDME_BILLING_ENABLED !== "true" || env.FUNDME_TOPUP_EXPIRY !== "none" || !env.FUNDME_RAZORPAY_KEY_ID?.match(/^rzp_(test|live)_[A-Za-z0-9]+$/)
    || (env.FUNDME_RAZORPAY_KEY_SECRET?.length ?? 0) < 16 || (env.FUNDME_RAZORPAY_WEBHOOK_SECRET?.length ?? 0) < 16) return null;
  const account = env.FUNDME_RAZORPAY_ACCOUNT_ID;
  const amount = Number(env.FUNDME_TOPUP_AMOUNT);
  const currency = env.FUNDME_TOPUP_CURRENCY;
  const credits = Number(env.FUNDME_TOPUP_CREDITS);
  const terms = env.FUNDME_TOPUP_TERMS?.trim();
  if (!providerId(account, "acc") || !integer(amount) || !currencyCode(currency)
    || !integer(credits, 1, 1000) || !terms || terms.length > 2000) return null;
  return { account, amount, currency, credits, terms, expiry: "none" } as const;
}

export function topupQuote(config: NonNullable<ReturnType<typeof billingTopupConfig>>) {
  return createHash("sha256").update(JSON.stringify(config)).digest("hex");
}
