const publicEventNames = [
  "assessment_started", "result_viewed", "save_cta_clicked", "assessment_shared", "signup_started",
] as const;

export type PublicAnalyticsEventName = typeof publicEventNames[number];
export type AnalyticsEventName = PublicAnalyticsEventName;
type ServerAnalyticsEventName = "assessment_completed" | "assessment_saved" | "shared_assessment_viewed";

export type AnalyticsPayload = {
  eventName: PublicAnalyticsEventName | ServerAnalyticsEventName;
  clerkUserId?: string;
  properties?: Record<string, unknown>;
};

const propertyValues: Readonly<Record<string, ReadonlySet<string>>> = {
  device: new Set(["desktop", "mobile", "tablet"]),
  source: new Set(["hero", "bottom"]),
  utm_source: new Set(["founder-community"]),
  utm_medium: new Set(["email", "social", "referral", "organic"]),
  scoreBucket: new Set(["low", "medium", "high"]),
};

export function sanitizeAnalyticsProperties(properties?: unknown): Record<string, string | boolean> {
  if (!properties || typeof properties !== "object") return {};
  const fields = properties as Record<string, unknown>;
  const sanitized: Record<string, string | boolean> = {};
  for (const [key, allowed] of Object.entries(propertyValues)) {
    const value = fields[key];
    if (typeof value === "string" && allowed.has(value)) sanitized[key] = value;
  }
  if (typeof fields.hasReferral === "boolean") sanitized.hasReferral = fields.hasReferral;
  return sanitized;
}

export function isPublicAnalyticsEventName(name: unknown): name is PublicAnalyticsEventName {
  return publicEventNames.some((event) => event === name);
}

export function parsePublicAnalyticsEvent(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const { eventName, properties } = input as Record<string, unknown>;
  if (!isPublicAnalyticsEventName(eventName)) return null;
  return { eventName, properties: sanitizeAnalyticsProperties(properties) };
}

export function scrubPostHogCapture(capture: {
  uuid: string;
  event: string;
  properties: Record<string, unknown>;
  timestamp?: Date;
} | null, anonymousId: string) {
  if (!capture || !isPublicAnalyticsEventName(capture.event)) return null;
  return {
    uuid: capture.uuid,
    event: capture.event,
    ...(capture.timestamp ? { timestamp: capture.timestamp } : {}),
    properties: {
      ...sanitizeAnalyticsProperties(capture.properties),
      distinct_id: anonymousId,
      $process_person_profile: false,
      $geoip_disable: true,
    },
  };
}
