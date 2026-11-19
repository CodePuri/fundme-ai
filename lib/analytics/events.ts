import { getDatabase } from "../db/database.ts";
import { sanitizeAnalyticsProperties, type AnalyticsPayload } from "./contracts.ts";

export async function logAnalyticsEvent(payload: AnalyticsPayload): Promise<boolean> {
  try {
    const { error } = await getDatabase().insertAnalytics(
      payload.eventName, payload.sessionId || null, payload.clerkUserId || null,
      sanitizeAnalyticsProperties(payload.properties),
    );
    return !error;
  } catch {
    return false;
  }
}
