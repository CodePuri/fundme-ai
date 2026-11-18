import test from "node:test";
import assert from "node:assert/strict";
import { emailIdempotencyKey, sendAssessmentSavedEmail } from "../../lib/email/brevo.ts";

const emailProps = {
  founderName: "Avery Founder",
  startupName: "Northstar Labs",
  readinessScore: 72,
  verdict: "Promising foundation",
  workspaceUrl: "https://staging.tryfundme.in/app/preview",
};
const assessmentId = "assessment-123";
const to = "founder@example.test";
const provider = { apiKey: "test-api-key", fromEmail: "notifications@email.tryfundme.in" };

test("first-save email fails closed if the FundMe Brevo sender is unconfigured", async () => {
  const result = await sendAssessmentSavedEmail(to, emailProps, {
    apiKey: "",
    assessmentId,
    transport: async () => assert.fail("Should not call provider"),
  });
  assert.equal(result.ok, false);
  assert.match(result.error, /not configured/i);
});

test("first-save email retains its template and uses a stable assessment-scoped key", async () => {
  const result = await sendAssessmentSavedEmail(to, emailProps, {
    ...provider,
    assessmentId,
    transport: async (url, request) => {
      assert.equal(url, "https://api.brevo.com/v3/smtp/email");
      const body = JSON.parse(request.body);
      assert.deepEqual(body.to, [{ email: to }]);
      assert.equal(body.sender.email, provider.fromEmail);
      assert.match(body.htmlContent, /Northstar Labs/);
      assert.match(body.textContent, /Northstar Labs/);
      assert.equal(body.headers.IdempotencyKey, emailIdempotencyKey("assessment-saved:assessment-123"));
      assert.notEqual(body.headers.IdempotencyKey, emailIdempotencyKey("assessment-saved:assessment-456"));
      assert.match(body.headers.IdempotencyKey, /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-8[\da-f]{3}-[\da-f]{12}$/);
      return Response.json({ messageId: "email-123" }, { status: 201 });
    },
  });
  assert.deepEqual(result, { ok: true, messageId: "email-123" });
});

test("Brevo dedupe accepts replay and discards private provider errors", async () => {
  const send = (message) => sendAssessmentSavedEmail(to, emailProps, {
    ...provider,
    assessmentId,
    transport: async () => Response.json({ code: "duplicate_parameter", message }, { status: 400 }),
  });
  assert.deepEqual(await send("Idempotency key already used"), { ok: true });
  assert.deepEqual(await send("Recipient duplicate: founder@example.test"), {
    ok: false,
    retryable: false,
    error: "Brevo returned HTTP 400.",
  });
});
