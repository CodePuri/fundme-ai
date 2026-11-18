import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";
import { getEmailPreferences, readEmailPreferences } from "@/lib/email/outbox";
import { parseEmailPreferences } from "@/lib/email/preferences";

export function GET() {
  return applicationRequest(async (owner, db) => applicationJson(readEmailPreferences(await getEmailPreferences(db, owner))));
}

export function PUT(request: Request) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send a JSON request." }, 415);
    const prefs = parseEmailPreferences(await request.json().catch(() => null));
    if (!prefs) return applicationJson({ error: "Invalid email preferences." }, 400);
    const result = await db.rpc("save_fundme_email_preferences", {
      p_owner: owner, p_city: prefs.city, p_niche: prefs.niche, p_days: prefs.deadlineDays,
      p_alerts: prefs.alerts, p_newsletter: prefs.newsletter,
    });
    return result.error ? applicationResult(result, "email_preferences") : applicationJson(readEmailPreferences(result.data));
  });
}
