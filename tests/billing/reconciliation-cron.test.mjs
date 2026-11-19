import assert from "node:assert/strict";
import test from "node:test";
import { authorizedEmailRequest, validEmailSecret } from "../../lib/email/security.ts";

test("G22-CRON-SECRET: billing cron rejects requests lacking valid bearer secret", () => {
  const secret = "cron_secret_valid_32_characters_long_123456";
  assert.equal(validEmailSecret(secret), true);
  
  const reqNoAuth = new Request("http://localhost/api/cron/billing");
  assert.equal(authorizedEmailRequest(reqNoAuth, secret), false);
  
  const reqWrongAuth = new Request("http://localhost/api/cron/billing", {
    headers: { authorization: "Bearer wrong_secret_with_32_chars_1234567" }
  });
  assert.equal(authorizedEmailRequest(reqWrongAuth, secret), false);
  
  const reqValidAuth = new Request("http://localhost/api/cron/billing", {
    headers: { authorization: `Bearer ${secret}` }
  });
  assert.equal(authorizedEmailRequest(reqValidAuth, secret), true);
});
