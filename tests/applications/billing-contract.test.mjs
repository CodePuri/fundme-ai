import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import test from "node:test";

import { isFundmeOperator, parseOperatorAction } from "../../lib/applications/operator.ts";
import { billingSaleConfig, fundmeNotes, hostedCheckoutUrl, matchesSubscription, subscriptionEntity, validProviderSignature } from "../../lib/billing/razorpay.ts";
import { billingTopupConfig } from "../../lib/billing/topup-config.ts";

const intent = randomUUID();
const startup = randomUUID();
const secret = "test_signing_secret_without_live_access";
const shared = {
  FUNDME_BILLING_ENABLED: "true",
  FUNDME_RAZORPAY_KEY_ID: "rzp_test_synthetic",
  FUNDME_RAZORPAY_KEY_SECRET: secret,
  FUNDME_RAZORPAY_WEBHOOK_SECRET: secret,
  FUNDME_RAZORPAY_ACCOUNT_ID: "acc_synthetic",
};

test("billing offers need explicit prices, allowances, terms and supported expiry policy", () => {
  const plan = {
    ...shared, FUNDME_RAZORPAY_PLAN_ID: "plan_synthetic", FUNDME_RAZORPAY_CURRENCY: "INR", FUNDME_RAZORPAY_AMOUNT: "123",
    FUNDME_SUBSCRIPTION_ALLOWANCE: "2", FUNDME_SUBSCRIPTION_CYCLES: "12", FUNDME_RAZORPAY_PLAN_PERIOD: "monthly",
    FUNDME_RAZORPAY_PLAN_INTERVAL: "1", FUNDME_SUBSCRIPTION_TERMS: "Synthetic offer",
    FUNDME_SUBSCRIPTION_ROLLOVER: "none", FUNDME_SUBSCRIPTION_EXPIRY: "cycle_end", FUNDME_SUBSCRIPTION_GRACE_DAYS: "0",
  };
  assert.equal(billingSaleConfig(shared), null);
  assert.equal(billingSaleConfig({ ...plan, FUNDME_SUBSCRIPTION_TERMS: "" }), null);
  assert.equal(billingSaleConfig({ ...plan, FUNDME_BILLING_ENABLED: "false" }), null);
  assert.equal(billingSaleConfig({ ...plan, FUNDME_SUBSCRIPTION_GRACE_DAYS: "7" }), null);
  assert.equal(billingSaleConfig(plan).allowance, 2);
  const topup = { ...shared, FUNDME_TOPUP_AMOUNT: "400", FUNDME_TOPUP_CURRENCY: "INR", FUNDME_TOPUP_CREDITS: "1", FUNDME_TOPUP_TERMS: "Synthetic offer" };
  assert.equal(billingTopupConfig(topup), null);
  assert.equal(billingTopupConfig({ ...topup, FUNDME_TOPUP_EXPIRY: "none" }).credits, 1);
});

test("raw webhook bytes and order signatures must match the exact server-bound values", () => {
  const raw = '{ "event": "order.paid" }';
  const sign = (data) => createHmac("sha256", secret).update(data).digest("hex");
  const signature = sign(raw);
  assert.equal(validProviderSignature(Buffer.from(raw), signature, secret), true);
  assert.equal(validProviderSignature(JSON.stringify(JSON.parse(raw)), signature, secret), false);
  assert.equal(validProviderSignature(raw, "bad", secret), false);
  assert.equal(validProviderSignature("order_verified|pay_1", sign("order_other|pay_1"), secret), false);
  assert.equal(hostedCheckoutUrl("https://rzp.io/i/example"), "https://rzp.io/i/example");
  assert.equal(hostedCheckoutUrl("https://rzp.io.attacker.example/example"), null);
});

test("shared-account product tags and the opaque buyer must match the stored intent", () => {
  const notes = { app: "fundme", fundme_intent: intent, fundme_buyer: startup };
  assert.equal(fundmeNotes({ ...notes, app: "another-product" }), null);
  const subscription = subscriptionEntity({ id: "sub_synthetic", plan_id: "plan_synthetic", quantity: 1, notes, status: "active" });
  const local = { id: intent, startup_id: startup, provider_id: "sub_synthetic", plan_id: "plan_synthetic" };
  assert.equal(matchesSubscription(subscription, local), true);
  assert.equal(matchesSubscription(subscription, { ...local, startup_id: randomUUID() }), false);
  assert.equal(matchesSubscription(subscription, { ...local, plan_id: "plan_other" }), false);
  assert.equal(matchesSubscription(subscription, { ...local, provider_id: "sub_other" }), false);
});

test("operator allowlist is exact and request bodies cannot select the operator actor", () => {
  assert.equal(isFundmeOperator("user_founder", "user_founder2, user_operator"), false);
  assert.equal(isFundmeOperator("user_operator", "user_founder2, user_operator"), true);
  assert.equal(isFundmeOperator(null, "user_operator"), false);
  assert.equal(isFundmeOperator("user_operator", ""), false);
  const requestId = randomUUID();
  const details = { reason: "Independent confirmation", version: 2, applicationId: randomUUID(), leaseId: randomUUID(), reference: "receipt", actor: "spoof" };
  assert.deepEqual(parseOperatorAction({ requestId, operation: "verify", details }).details, {
    reason: details.reason, version: details.version, applicationId: details.applicationId, leaseId: details.leaseId, reference: details.reference,
  });
  assert.equal(parseOperatorAction({ requestId, operation: "verify", details: { ...details, leaseId: "" } }), null);
});
