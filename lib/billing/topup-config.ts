import { createHash } from "node:crypto";

import { currencyCode, integer, providerId } from "./validation.ts";

export const TOPUP_PACK_ALLOWLIST = {
  INR: {
    currency: "INR",
    amount: 300000,
    credits: 15,
    terms:
      "₹3,000 for 15 submission credits across directories, accelerators, VCs, and grants with verified delivery proof and 48h 100% money-back guarantee.",
    expiry: "none",
  },
  USD: {
    currency: "USD",
    amount: 3500,
    credits: 15,
    terms:
      "$35 for 15 submission credits across directories, accelerators, VCs, and grants with verified delivery proof and 48h 100% money-back guarantee.",
    expiry: "none",
  },
} as const;

export type TopupCurrency = keyof typeof TOPUP_PACK_ALLOWLIST;

export type TopupConfig = {
  readonly account: string;
  readonly amount: number;
  readonly currency: string;
  readonly credits: number;
  readonly terms: string;
  readonly expiry: "none";
};

function billingCredentials(env: NodeJS.ProcessEnv = process.env) {
  if (
    env.FUNDME_BILLING_ENABLED !== "true" ||
    env.FUNDME_TOPUP_EXPIRY !== "none" ||
    !env.FUNDME_RAZORPAY_KEY_ID?.match(/^rzp_(test|live)_[A-Za-z0-9]+$/) ||
    (env.FUNDME_RAZORPAY_KEY_SECRET?.length ?? 0) < 16 ||
    (env.FUNDME_RAZORPAY_WEBHOOK_SECRET?.length ?? 0) < 16
  ) {
    return null;
  }
  const account = env.FUNDME_RAZORPAY_ACCOUNT_ID;
  if (!providerId(account, "acc")) return null;
  return { account };
}

export function isAllowlistedTopupCurrency(currency: string): currency is TopupCurrency {
  return currency === "INR" || currency === "USD";
}

export function billingTopupConfig(env: NodeJS.ProcessEnv = process.env): TopupConfig | null {
  const creds = billingCredentials(env);
  if (!creds) return null;
  const amount = Number(env.FUNDME_TOPUP_AMOUNT);
  const currency = env.FUNDME_TOPUP_CURRENCY;
  const credits = Number(env.FUNDME_TOPUP_CREDITS);
  const terms = env.FUNDME_TOPUP_TERMS?.trim();
  if (
    !integer(amount) ||
    !currencyCode(currency) ||
    !integer(credits, 1, 1000) ||
    !terms ||
    terms.length > 2000
  ) {
    return null;
  }
  return { account: creds.account, amount, currency, credits, terms, expiry: "none" } as const;
}

export function billingTopupConfigForCurrency(
  requestedCurrency?: string | null,
  env: NodeJS.ProcessEnv = process.env,
): TopupConfig | null {
  const base = billingTopupConfig(env);
  if (!base) return null;

  const normalized = requestedCurrency?.trim().toUpperCase();
  const targetCurrency = normalized || base.currency;
  if (!isAllowlistedTopupCurrency(targetCurrency)) {
    return null;
  }

  const allowlisted = TOPUP_PACK_ALLOWLIST[targetCurrency];
  return {
    account: base.account,
    amount: allowlisted.amount,
    currency: allowlisted.currency,
    credits: allowlisted.credits,
    terms:
      targetCurrency === base.currency && base.credits === allowlisted.credits
        ? base.terms
        : allowlisted.terms,
    expiry: "none",
  } as const;
}

export function topupQuote(config: TopupConfig) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        account: config.account,
        amount: config.amount,
        currency: config.currency,
        credits: config.credits,
        terms: config.terms,
        expiry: config.expiry,
      }),
    )
    .digest("hex");
}

export function billingTopupQuotes(env: NodeJS.ProcessEnv = process.env) {
  const inrConfig = billingTopupConfigForCurrency("INR", env);
  const usdConfig = billingTopupConfigForCurrency("USD", env);
  return {
    inr: inrConfig ? { ...inrConfig, quoteId: topupQuote(inrConfig) } : null,
    usd: usdConfig ? { ...usdConfig, quoteId: topupQuote(usdConfig) } : null,
  };
}
