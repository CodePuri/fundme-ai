export const PACKET_MAX_LENGTH = 20_000;
export const RECEIPT_MAX_LENGTH = 500;

export const applicationStatusLabels = {
  draft: "Draft",
  founder_action_required: "Founder action required",
  founder_reported: "Founder-reported receipt (unverified)",
  delivery_failed: "Delivery could not be verified",
  delivery_verified: "Delivery verified",
} as const;

export type ApplicationSummary = {
  id: string;
  opportunity_slug: string;
  opportunity_name: string;
  workflow_slug: string;
  destination_url: string;
  status: keyof typeof applicationStatusLabels;
  review_state?: "review" | "needs_action" | "failed" | "verified" | null;
  packet_version: number;
  updated_at: string;
};

export type Application = ApplicationSummary & {
  packet_body: string | null;
  packet_destination_url: string | null;
  packet_profile_revision: string | null;
  packet_profile_confirmed_at: string | null;
  packet_has_assessment: boolean | null;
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

  const { version, action, requestId, content, destinationUrl } = value as Record<string, unknown>;
  if (typeof version !== "number" || !Number.isInteger(version)
    || version < 0 || version >= 2_147_483_647) return null;

  if (action === "release") return { version, action, requestId: null, content: null, destinationUrl: null };

  let reviewedDestination: string | null = null;
  if (action === "approve" || action === "rebind") {
    if (typeof destinationUrl !== "string" || destinationUrl.length > 2048) return null;
    const url = URL.parse(destinationUrl);
    if (!url || url.protocol !== "https:" || url.username || url.password) return null;
    reviewedDestination = url.href;
  }
  if (action === "rebind") return { version, action, requestId: null, content: null, destinationUrl: reviewedDestination };
  if (action !== "approve" && action !== "report") return null;
  if (typeof content !== "string" || content.includes("\0")) return null;

  const canonicalContent = content.trim();
  const maxLength = action === "approve" ? PACKET_MAX_LENGTH : RECEIPT_MAX_LENGTH;
  if (!canonicalContent || canonicalContent.length > maxLength) return null;
  if (action === "approve" && !isApplicationUuid(requestId)) return null;
  if (action === "report" && version === 0) return null;

  return {
    version,
    action,
    requestId: typeof requestId === "string" && action === "approve" ? requestId : null,
    content: canonicalContent,
    destinationUrl: reviewedDestination,
  };
}
