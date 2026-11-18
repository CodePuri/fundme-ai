import { isApplicationUuid, isWorkflowSlug } from "./contract.ts";

function text(value: unknown) {
  return typeof value === "string" && !value.includes("\0") && value.trim().length > 0 && value.trim().length <= 500
    ? value.trim() : null;
}

export function parseOperatorAction(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const { requestId, operation, details } = value as Record<string, unknown>;
  if (!isApplicationUuid(requestId) || !details || typeof details !== "object") return null;
  const item = details as Record<string, unknown>;
  const reason = text(item.reason);
  if (!reason) return null;
  if (operation === "retry_cancellation" && item.confirmedNotAccepted === true
    && isApplicationUuid(item.intentId) && isApplicationUuid(item.attemptId)) {
    return { requestId, operation, details: { reason, intentId: item.intentId, attemptId: item.attemptId, confirmedNotAccepted: true } };
  }
  if (operation === "pause" && isWorkflowSlug(item.slug) && typeof item.paused === "boolean") {
    return { requestId, operation, details: { reason, slug: item.slug, paused: item.paused } };
  }
  if (operation === "adjust" && isApplicationUuid(item.startupId) && typeof item.delta === "number"
    && Number.isInteger(item.delta) && Math.abs(item.delta) <= 1000
    && (item.delta > 0 || (item.delta < 0 && isApplicationUuid(item.grantId)))) {
    return { requestId, operation, details: { reason, startupId: item.startupId, delta: item.delta, grantId: item.delta < 0 ? item.grantId : undefined } };
  }
  if (!isApplicationUuid(item.applicationId) || typeof item.version !== "number" || !Number.isInteger(item.version)
    || item.version < 1 || item.version > 2_147_483_647) return null;
  const work = { reason, applicationId: item.applicationId, version: item.version };
  if (operation === "claim") return { requestId, operation, details: work };
  if (!isApplicationUuid(item.leaseId)) return null;
  const leased = { ...work, leaseId: item.leaseId };
  if (operation === "failed" || operation === "needs_action" || operation === "requeue") return { requestId, operation, details: leased };
  const reference = text(item.reference);
  return operation === "verify" && reference ? { requestId, operation, details: { ...leased, reference } } : null;
}

export function isFundmeOperator(actor: string | null | undefined, allowlist = process.env.FUNDME_OPERATOR_USER_IDS) {
  return Boolean(actor && allowlist?.split(/[,\s]+/).some((id) => id === actor));
}
