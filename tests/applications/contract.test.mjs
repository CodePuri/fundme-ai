import assert from "node:assert/strict";
import test from "node:test";

import { isApplicationUuid, parseApplicationChange, PACKET_MAX_LENGTH, RECEIPT_MAX_LENGTH } from "../../lib/applications/contract.ts";
import { getApplicationDestination, getApplicationDestinationForOpportunity } from "../../lib/applications/destinations.ts";

const checkedAt = Date.parse("2026-11-25T10:00:00Z");
const requestId = "f2c52a64-42a9-40eb-929e-731151e62758";
const approveUrl = "https://example.test/apply";
const approval = { action: "approve", destinationUrl: approveUrl, version: 0, requestId, content: "  Packet text  " };

test("approval requires a bounded, nonempty packet, idempotency key, version and known action", () => {
  assert.deepEqual(parseApplicationChange(approval), {
    action: "approve", destinationUrl: approveUrl, version: 0, requestId, content: "Packet text",
  });
  for (const fields of [
    { requestId: "invalid" },
    { content: "" },
    { content: "a".repeat(PACKET_MAX_LENGTH + 1) },
    { content: "a\0b" },
    { destinationUrl: undefined },
    { destinationUrl: "//external.test" },
    { destinationUrl: "http://external.test" },
    { destinationUrl: "https://someone@external.test" },
    { version: -1 },
    { version: 0.5 },
    { action: "verify" },
  ]) {
    assert.equal(parseApplicationChange({ ...approval, ...fields }), null);
  }
  assert.equal(isApplicationUuid(requestId), true);
});

test("founder reports require a valid approved version and a bounded reference", () => {
  const report = { ...approval, action: "report", version: 1, content: "Confirmation ABC" };
  assert.equal(parseApplicationChange(report).requestId, null);
  assert.equal(parseApplicationChange({ ...report, destinationUrl: undefined }).destinationUrl, null);
  assert.equal(parseApplicationChange({ ...report, version: 0 }), null);
  assert.equal(parseApplicationChange({ ...report, content: "r".repeat(RECEIPT_MAX_LENGTH + 1) }), null);
});

test("workflow aliases resolve to a stable opportunity and a configured HTTPS destination", () => {
  const destination = getApplicationDestination("yc-w26", checkedAt);
  assert.equal(destination.slug, "y-combinator");
  assert.equal(destination.workflowSlug, "yc-w26");
  assert.deepEqual(getApplicationDestinationForOpportunity("y-combinator", checkedAt), destination);
  assert.equal(getApplicationDestinationForOpportunity("removed-program"), null);
  assert.equal(new URL(destination.url).protocol, "https:");
  assert.equal(getApplicationDestination("https://external.test/portfolio"), null);
  assert.equal(getApplicationDestination("unknown-program"), null);
});

test("release needs no live route and rebinding requires the destination shown to the founder", () => {
  assert.deepEqual(parseApplicationChange({ action: "release", version: 1 }), {
    action: "release", version: 1, requestId: null, content: null, destinationUrl: null,
  });
  assert.equal(parseApplicationChange({ action: "rebind", version: 1 }), null);
  assert.equal(parseApplicationChange({ action: "rebind", version: 1, destinationUrl: approveUrl }).destinationUrl, approveUrl);
});
