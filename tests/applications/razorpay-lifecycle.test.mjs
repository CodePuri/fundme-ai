import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import test from "node:test";
import { fundmeNotes, validProviderSignature, webhookEnvelope } from "../../lib/billing/razorpay.ts";

const secret = "test_webhook_secret_key_12345678";

test("G17-WEBHOOK-SIGNATURE: rejects requests with invalid or missing signature", () => {
  const body = Buffer.from(JSON.stringify({ event: "subscription.charged" }));
  const invalidSig = "0000000000000000000000000000000000000000000000000000000000000000";
  assert.equal(validProviderSignature(body, invalidSig, secret), false);
  assert.equal(validProviderSignature(body, "", secret), false);
  assert.equal(validProviderSignature(body, null, secret), false);
  
  const validSig = createHmac("sha256", secret).update(body).digest("hex");
  assert.equal(validProviderSignature(body, validSig, secret), true);
});

test("G17-CROSS-APP: notes.app isolation rejects other products on shared Razorpay account", () => {
  const buyerId = randomUUID();
  const intentId = randomUUID();
  
  const fundmePayload = { app: "fundme", fundme_intent: intentId, fundme_buyer: buyerId };
  assert.notEqual(fundmeNotes(fundmePayload), null);
  
  const nosleepPayload = { app: "nosleep", fundme_intent: intentId, fundme_buyer: buyerId };
  assert.equal(fundmeNotes(nosleepPayload), null, "Must reject non-fundme app tag");
  
  const untaggedPayload = { fundme_intent: intentId, fundme_buyer: buyerId };
  assert.equal(fundmeNotes(untaggedPayload), null, "Must reject payload without app tag");
});

test("G17-WEBHOOK-ENVELOPE: validates Razorpay envelope structure", () => {
  const envelope = {
    account_id: "acc_synthetic123",
    created_at: 1732000000,
    event: "subscription.charged",
    payload: {
      subscription: { entity: { id: "sub_123" } }
    }
  };
  const parsed = webhookEnvelope(envelope);
  assert.notEqual(parsed, null);
  assert.equal(parsed.account_id, "acc_synthetic123");
  assert.equal(parsed.event, "subscription.charged");
  
  assert.equal(webhookEnvelope({ ...envelope, account_id: "bad_acc" }), null);
  assert.equal(webhookEnvelope({ ...envelope, event: 123 }), null);
});
