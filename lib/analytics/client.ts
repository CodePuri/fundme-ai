"use client";

import { sanitizeAnalyticsProperties, type AnalyticsEventName } from "./contracts";
import { trackPostHogEvent } from "./posthog";

export function trackClientEvent(
  eventName: AnalyticsEventName,
  properties?: Record<string, string | number | boolean | null | undefined>
) {
  if (typeof window === "undefined") return;

  try {
    const sanitized = sanitizeAnalyticsProperties(properties);
    trackPostHogEvent(eventName, sanitized);

    const body = JSON.stringify({
      eventName,
      properties: sanitized,
    });

    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/analytics/event", body);
    } else {
      fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Analytics failures must never interrupt user flow
  }
}
