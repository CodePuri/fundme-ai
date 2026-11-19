import assert from "node:assert/strict";
import test from "node:test";
import { getMerchantPolicyData } from "../../lib/compliance/policies.ts";

test("merchant compliance policy contains mandatory Razorpay disclosure fields", () => {
  const policy = getMerchantPolicyData();
  assert.equal(policy.supportEmail, "notifications@email.tryfundme.in");
  assert.ok(policy.refundSlaDays >= 5 && policy.refundSlaDays <= 7, "Refund SLA must be 5-7 business days");
  assert.ok(policy.cancellationWindow.includes("period-end"), "Cancellation must clarify period-end credit access");
  assert.ok(policy.merchantEntity.length > 3, "Entity name must be stated");
  assert.ok(policy.operatingAddress.length > 5, "Operating address must be stated");
});
