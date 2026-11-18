export const PACKET_MAX_LENGTH = 20_000;
export const RECEIPT_MAX_LENGTH = 500;

export const applicationStatusLabels = {
  draft: "Draft",
  founder_action_required: "Founder action required",
  founder_reported: "Founder-reported receipt (unverified)",
  delivery_verified: "Delivery verified",
} as const;

export type ApplicationSummary = {
  id: string;
  opportunity_slug: string;
  opportunity_name: string;
  workflow_slug: string;
  destination_url: string;
  status: keyof typeof applicationStatusLabels;
  packet_version: number;
  updated_at: string;
};

export type Application = ApplicationSummary & {
  packet_body: string | null;
  reported_reference: string | null;
  verified_reference: string | null;
};

export type ApplicationList = {
  hasStartup: boolean;
  applications: ApplicationSummary[];
};

export function isApplicationUuid(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
}

export function isWorkflowSlug(value: unknown): value is string {
  return typeof value === "string" && value.length <= 120 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
}

export function parseApplicationChange(value: unknown) {
  if (!value || typeof value !== "object") return null;

  const { workflowSlug, version, action, requestId, content } = value as Record<string, unknown>;
  if (!isWorkflowSlug(workflowSlug) || typeof version !== "number" || !Number.isInteger(version)
    || version < 0 || version >= 2_147_483_647) return null;

  if (action === "release") return { workflowSlug, version, action, requestId: null, content: null };
  if (action !== "approve" && action !== "report") return null;
  if (typeof content !== "string" || content.includes("\0")) return null;

  const canonicalContent = content.trim();
  const maxLength = action === "approve" ? PACKET_MAX_LENGTH : RECEIPT_MAX_LENGTH;
  if (!canonicalContent || canonicalContent.length > maxLength) return null;
  if (action === "approve" && !isApplicationUuid(requestId)) return null;
  if (action === "report" && version === 0) return null;

  return {
    workflowSlug,
    version,
    action,
    requestId: typeof requestId === "string" && action === "approve" ? requestId : null,
    content: canonicalContent,
  };
}
