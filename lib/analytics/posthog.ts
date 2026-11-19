import posthog from "posthog-js";
import { scrubPostHogCapture, type AnalyticsEventName } from "./contracts";

export function initPostHog() {
  if (typeof window === "undefined" || posthog.__loaded) return;

  const production = ["tryfundme.in", "www.tryfundme.in"].includes(window.location.hostname);
  const mode = process.env.NEXT_PUBLIC_FUNDME_POSTHOG_MODE;
  const productionKey = process.env.NEXT_PUBLIC_POSTHOG_KEY || process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const sandboxKey = process.env.NEXT_PUBLIC_FUNDME_SANDBOX_POSTHOG_KEY;
  const key = production && mode === "production" ? productionKey
    : !production && mode === "sandbox" && sandboxKey !== productionKey ? sandboxKey : null;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
  if (!key || !["https://us.i.posthog.com", "https://eu.i.posthog.com", "https://app.posthog.com"].includes(host)) return;

  try {
    const anonymousId = window.crypto.randomUUID();
    posthog.init(key, {
      api_host: host,
      person_profiles: "never",
      disable_persistence: true,
      capture_pageview: false,
      capture_pageleave: false,
      autocapture: false,
      capture_performance: false,
      disable_session_recording: true,
      advanced_disable_flags: true,
      disable_external_dependency_loading: true,
      before_send: (capture) => scrubPostHogCapture(capture, anonymousId),
    });
  } catch {
    console.warn("FundMe browser analytics unavailable");
  }
}

export function trackPostHogEvent(eventName: AnalyticsEventName, properties: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  try {
    if (posthog.__loaded) posthog.capture(eventName, properties);
  } catch {
    // Optional telemetry does not interrupt the product.
  }
}
