import assert from "node:assert/strict";
import test from "node:test";
import { billingSaleConfig } from "../../lib/billing/razorpay.ts";

test("billing sale config generates valid offer matching frozen commercial contract", () => {
  const env = {
    FUNDME_BILLING_ENABLED: "true",
    FUNDME_RAZORPAY_KEY_ID: "rzp_test_synthetic123",
    FUNDME_RAZORPAY_KEY_SECRET: "test_secret_key_123456",
    FUNDME_RAZORPAY_WEBHOOK_SECRET: "test_webhook_secret_123456",
    FUNDME_RAZORPAY_ACCOUNT_ID: "acc_synthetic123",
    FUNDME_RAZORPAY_PLAN_ID: "plan_synthetic123",
    FUNDME_RAZORPAY_CURRENCY: "INR",
    FUNDME_RAZORPAY_AMOUNT: "299900",
    FUNDME_SUBSCRIPTION_ALLOWANCE: "3",
    FUNDME_SUBSCRIPTION_CYCLES: "12",
    FUNDME_RAZORPAY_PLAN_PERIOD: "monthly",
    FUNDME_RAZORPAY_PLAN_INTERVAL: "1",
    FUNDME_SUBSCRIPTION_TERMS: "₹2,999/month for 3 application filing credits. Cancel anytime.",
    FUNDME_SUBSCRIPTION_ROLLOVER: "none",
    FUNDME_SUBSCRIPTION_EXPIRY: "cycle_end",
    FUNDME_SUBSCRIPTION_GRACE_DAYS: "0",
  };

  const config = billingSaleConfig(env);
  assert.notEqual(config, null, "Config must be valid under frozen terms");
  assert.equal(config.amount, 299900);
  assert.equal(config.currency, "INR");
  assert.equal(config.allowance, 3);
  assert.equal(config.period, "monthly");
  assert.equal(config.interval, 1);
  assert.equal(config.cycles, 12);
  assert.equal(config.rollover, "none");
  assert.equal(config.expiry, "cycle_end");
  assert.equal(config.graceDays, 0);
});
