import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";

test("PricingPackCard removes fake scarcity, matches real features, and routes paid CTA to checkout or sign-up", () => {
  const card = fs.readFileSync(path.resolve("components/public/homepage-v2/pricing-pack-card.tsx"), "utf8");
  assert.ok(!card.includes("4 of 15 slots remaining capacity"), "Must remove fake scarcity countdown string");
  assert.ok(!card.includes("Simulated Partner Readiness Score"), "Must not advertise simulated score");
  assert.ok(card.includes("useUser"), "Must inspect Clerk auth state via useUser()");
  assert.ok(card.includes("/app/settings?checkout=pack"), "Paid CTA must link into real Razorpay checkout");
  assert.ok(card.includes("/sign-up?redirect_url="), "Signed-out paid CTA must preserve checkout redirect_url through sign-up");
  assert.ok(card.includes("/proof/[docketId]") || card.includes("/proof/"), "Must match real /proof/[docketId] receipts feature");
  assert.ok(card.includes("48h") && card.includes("100% Money-Back"), "Must include 48h 100% money-back risk reversal");
  assert.ok(card.includes("min-h-11"), "Interactive buttons/CTAs must meet 44px touch target");
});

test("BillingSettings fixes invalid Tailwind class, wraps Suspense, supports deep-link ?checkout=pack, and uses toast.promise", () => {
  const billing = fs.readFileSync(path.resolve("app/app/settings/billing.tsx"), "utf8");
  const settingsPage = fs.readFileSync(path.resolve("app/app/settings/page.tsx"), "utf8");

  assert.ok(!billing.includes("var(--primary, #3b82f6)"), "Fix invalid Tailwind class containing space");
  assert.ok(billing.includes("border-[#ff6b3d]/40"), "Must use valid Tailwind border-[#ff6b3d]/40 highlight");
  assert.ok(billing.includes("useSearchParams"), "Must read ?checkout=pack&currency= query params");
  assert.ok(billing.includes("Complete Your 15-Submission Launch Pack"), "Must display launch pack checkout banner");
  assert.ok(billing.includes("toast.promise"), "Must use Sonner toast.promise() for async checkout requests");
  assert.ok(billing.includes("billing.offer"), "Must render optional Monthly Co-Pilot subscription card when billing.offer is enabled");
  assert.ok(billing.includes("min-h-11"), "Must ensure >=44px touch targets");
  assert.ok(settingsPage.includes("Suspense"), "Settings page must wrap BillingSettings in <Suspense> for useSearchParams");
});

test("ApplicationWorkspaceView surfaces Out-of-Credits checkout prompt and removes Flowstate AI branding", () => {
  const view = fs.readFileSync(path.resolve("components/application/application-workspace-view.tsx"), "utf8");
  assert.ok(!view.includes("Flowstate AI") && !view.includes("Flowstate_AI"), "Must remove hardcoded Flowstate AI leftovers");
  assert.ok(view.includes("/app/settings?checkout=pack"), "Out-of-credits prompt must link directly to /app/settings?checkout=pack");
  assert.match(view, /out of (?:submission )?credits|0 credits|credit/i, "Must surface credit availability and out-of-credits upgrade prompt");
});

test("billing repository and cron use SECURITY DEFINER RPCs for subscription intents and SLA flagging", () => {
  const billingRepo = fs.readFileSync(path.resolve("lib/db/billing.ts"), "utf8");
  const cron = fs.readFileSync(path.resolve("app/api/cron/billing/route.ts"), "utf8");

  assert.ok(!billingRepo.includes("FROM public.fundme_subscription_intents"), "Must not run raw SELECT on RLS-protected fundme_subscription_intents");
  assert.ok(billingRepo.includes("public.list_due_fundme_subscription_intents"), "Must call SECURITY DEFINER RPC list_due_fundme_subscription_intents");
  assert.ok(billingRepo.includes("public.flag_due_submission_batch_sla"), "Must call SECURITY DEFINER RPC flag_due_submission_batch_sla");
  assert.ok(cron.includes("flag_due_submission_batch_sla"), "Billing cron must invoke flag_due_submission_batch_sla()");
});

test("topup-config enforces server-allowlisted multi-currency quotes (INR 300000 / USD 3500) and rejects tampering", async () => {
  const mod = await import("../../lib/billing/topup-config.ts");
  assert.equal(typeof mod.billingTopupConfigForCurrency, "function", "Must export billingTopupConfigForCurrency");
  assert.equal(typeof mod.billingTopupQuotes, "function", "Must export billingTopupQuotes");
  assert.equal(typeof mod.TOPUP_PACK_ALLOWLIST, "object", "Must export TOPUP_PACK_ALLOWLIST");

  const env = {
    FUNDME_BILLING_ENABLED: "true",
    FUNDME_RAZORPAY_KEY_ID: "rzp_test_synthetic123",
    FUNDME_RAZORPAY_KEY_SECRET: "test_secret_key_123456",
    FUNDME_RAZORPAY_WEBHOOK_SECRET: "test_webhook_secret_123456",
    FUNDME_RAZORPAY_ACCOUNT_ID: "acc_synthetic123",
    FUNDME_TOPUP_AMOUNT: "300000",
    FUNDME_TOPUP_CURRENCY: "INR",
    FUNDME_TOPUP_CREDITS: "15",
    FUNDME_TOPUP_TERMS: "₹3,000 for 15 submission credits.",
    FUNDME_TOPUP_EXPIRY: "none",
  };

  const inr = mod.billingTopupConfigForCurrency("INR", env);
  assert.ok(inr);
  assert.equal(inr.currency, "INR");
  assert.equal(inr.amount, 300000);
  assert.equal(inr.credits, 15);

  const usd = mod.billingTopupConfigForCurrency("usd", env);
  assert.ok(usd);
  assert.equal(usd.currency, "USD");
  assert.equal(usd.amount, 3500);
  assert.equal(usd.credits, 15);

  assert.equal(mod.billingTopupConfigForCurrency("EUR", env), null, "Unsupported currency must return null");
  assert.equal(mod.billingTopupConfigForCurrency("BTC", env), null, "Unsupported currency must return null");

  const quotes = mod.billingTopupQuotes(env);
  assert.ok(quotes.inr && quotes.usd);
  assert.equal(quotes.inr.amount, 300000);
  assert.equal(quotes.usd.amount, 3500);
  assert.notEqual(quotes.inr.quoteId, quotes.usd.quoteId);
});

test("GET /api/billing and POST /api/billing/topup enforce USD/INR allowlist and block price tampering", async (context) => {
  const project = new URL("../../", import.meta.url);
  const startupId = randomUUID();
  const recordedTopups = [];
  const boundOrders = [];
  let slaCalled = 0;

  globalThis.__checkoutTestDb = {
    async application_credit_balance() {
      return { data: { free: "used", credits: 0, reserved: 0, used: 1, subscription: null }, error: null };
    },
    async get_fundme_topup() {
      return { data: null, error: null };
    },
    async begin_fundme_topup(p) {
      recordedTopups.push(p);
      return {
        data: {
          id: p.p_intent,
          startup_id: startupId,
          account_id: p.p_account,
          provider_id: null,
          amount: p.p_amount,
          currency: p.p_currency,
          credits: p.p_credits,
        },
        error: null,
      };
    },
    async bind_fundme_topup(p) {
      boundOrders.push(p);
      return { data: null, error: null };
    },
    async flag_due_submission_batch_sla() {
      slaCalled += 1;
      return { data: { fulfilledCount: 1, flaggedCount: 1, flaggedBatchIds: [startupId] }, error: null };
    },
    async list_due_fundme_subscription_intents() {
      return { data: [], error: null };
    },
  };

  const hooks = registerHooks({
    resolve(specifier, options, nextResolve) {
      if (specifier === "@/lib/db/database") {
        return {
          url: "data:text/javascript,export function getDatabase(){return globalThis.__checkoutTestDb}",
          shortCircuit: true,
        };
      }
      if (specifier === "@clerk/nextjs/server") {
        return {
          url: "data:text/javascript,export async function auth(){return {userId:'user_checkout_test'}}",
          shortCircuit: true,
        };
      }
      if (specifier === "next/server") return nextResolve("next/server.js", options);
      if (specifier.startsWith("@/")) {
        return nextResolve(new URL(`${specifier.slice(2)}.ts`, project).href, options);
      }
      if (
        specifier.startsWith(".") &&
        options.parentURL?.startsWith(project.href) &&
        !options.parentURL.includes("/node_modules/") &&
        !/\.[a-z]+$/.test(specifier)
      ) {
        return nextResolve(`${specifier}.ts`, options);
      }
      return nextResolve(specifier, options);
    },
  });
  context.after(() => {
    hooks.deregister();
    delete globalThis.__checkoutTestDb;
  });

  const envBackup = new Map();
  const testEnv = {
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_synthetic",
    CLERK_SECRET_KEY: "sk_test_synthetic",
    FUNDME_BILLING_ENABLED: "true",
    FUNDME_RAZORPAY_KEY_ID: "rzp_test_synthetic123",
    FUNDME_RAZORPAY_KEY_SECRET: "test_secret_key_123456",
    FUNDME_RAZORPAY_WEBHOOK_SECRET: "test_webhook_secret_123456",
    FUNDME_RAZORPAY_ACCOUNT_ID: "acc_synthetic123",
    FUNDME_TOPUP_AMOUNT: "300000",
    FUNDME_TOPUP_CURRENCY: "INR",
    FUNDME_TOPUP_CREDITS: "15",
    FUNDME_TOPUP_TERMS: "₹3,000 for 15 submission credits.",
    FUNDME_TOPUP_EXPIRY: "none",
    CRON_SECRET: "cron_secret_valid_32_characters_long_123456",
    DATABASE_URL: "postgresql://fundme_runtime:secret@ep-test-pooler.us-east-2.aws.neon.tech/fundme",
  };
  for (const [key, value] of Object.entries(testEnv)) {
    envBackup.set(key, process.env[key]);
    process.env[key] = value;
  }
  context.after(() => {
    for (const [key, previous] of envBackup.entries()) {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    }
  });

  context.mock.method(globalThis, "fetch", async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.hostname, "api.razorpay.com");
    assert.equal(url.pathname, "/v1/orders");
    const payload = JSON.parse(String(init.body));
    return Response.json({
      id: "order_syntheticusd123",
      amount: payload.amount,
      currency: payload.currency,
      notes: payload.notes,
    });
  });

  const billingRoute = await import("../../app/api/billing/route.ts");
  const topupRoute = await import("../../app/api/billing/topup/route.ts");
  const cronRoute = await import("../../app/api/cron/billing/route.ts");

  const billingRes = await billingRoute.GET(new Request("https://tryfundme.in/api/billing"));
  assert.equal(billingRes.status, 200);
  const billingBody = await billingRes.json();
  assert.equal(billingBody.topup.currency, "INR");
  assert.equal(billingBody.topup.amount, 300000);
  assert.equal(billingBody.topups.inr.amount, 300000);
  assert.equal(billingBody.topups.usd.amount, 3500);
  assert.equal(billingBody.topups.usd.credits, 15);

  // Reject unsupported currency
  const badCurrencyRes = await topupRoute.POST(
    new Request("https://tryfundme.in/api/billing/topup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "checkout",
        intent: randomUUID(),
        currency: "EUR",
        quoteId: billingBody.topups.usd.quoteId,
      }),
    }),
  );
  assert.equal(badCurrencyRes.status, 400);

  // Reject client price tampering even with valid quoteId
  const tamperedAmountRes = await topupRoute.POST(
    new Request("https://tryfundme.in/api/billing/topup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "checkout",
        intent: randomUUID(),
        currency: "USD",
        amount: 100,
        credits: 999,
        quoteId: billingBody.topups.usd.quoteId,
      }),
    }),
  );
  assert.equal(tamperedAmountRes.status, 400);

  // Accept valid USD quote
  const usdIntent = randomUUID();
  const usdRes = await topupRoute.POST(
    new Request("https://tryfundme.in/api/billing/topup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "checkout",
        intent: usdIntent,
        currency: "USD",
        quoteId: billingBody.topups.usd.quoteId,
      }),
    }),
  );
  assert.equal(usdRes.status, 200);
  const usdBody = await usdRes.json();
  assert.equal(usdBody.orderId, "order_syntheticusd123");
  assert.equal(usdBody.amount, 3500);
  assert.equal(usdBody.currency, "USD");
  assert.equal(usdBody.credits, 15);
  assert.equal(recordedTopups.length, 1);
  assert.equal(recordedTopups[0].p_amount, 3500);
  assert.equal(recordedTopups[0].p_currency, "USD");
  assert.equal(recordedTopups[0].p_credits, 15);
  assert.equal(boundOrders.length, 1);

  // Cron calls flag_due_submission_batch_sla even when subscription plan is dormant
  const cronRes = await cronRoute.GET(
    new Request("https://tryfundme.in/api/cron/billing", {
      headers: { authorization: `Bearer ${testEnv.CRON_SECRET}` },
    }),
  );
  assert.equal(cronRes.status, 200);
  const cronBody = await cronRes.json();
  assert.equal(slaCalled, 1);
  assert.equal(cronBody.sla.flaggedCount, 1);
});
