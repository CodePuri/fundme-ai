import { currentUser } from "@clerk/nextjs/server";

import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";
import { getEmailPreferences, readEmailPreferences } from "@/lib/email/outbox";
import { parseEmailPreferences } from "@/lib/email/preferences";
import { recipientHash, verifiedPrimaryEmail } from "@/lib/email/security";

async function currentRecipient(owner: string) {
  const user = await currentUser();
  return user?.id === owner ? verifiedPrimaryEmail(user) : null;
}

export function GET() {
  return applicationRequest(async (owner, db) => {
    const [prefs, recipient] = await Promise.all([getEmailPreferences(db, owner), currentRecipient(owner)]);
    return applicationJson({
      ...readEmailPreferences(prefs, recipient ? recipientHash(recipient.emailAddress) : null),
      recipientRevision: recipient?.id ?? null,
      revision: prefs?.updated_at ?? null,
    });
  });
}

export function PUT(request: Request) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send a JSON request." }, 415);
    const body = await request.json().catch(() => null);
    const prefs = parseEmailPreferences(body);
    const revision = body?.revision;
    if (!prefs || (revision !== null && (typeof revision !== "string" || revision.length > 40 || !Number.isFinite(Date.parse(revision))))) {
      return applicationJson({ error: "Invalid email preferences." }, 400);
    }
    const recipient = await currentRecipient(owner);
    if ((prefs.alerts || prefs.newsletter) && (!recipient || recipient.id !== body.recipientRevision)) {
      return applicationJson({ error: "Your verified primary email changed or is unavailable. Refresh settings before opting in." }, 409);
    }
    const hash = recipient ? recipientHash(recipient.emailAddress) : null;
    const result = await db.rpc("save_fundme_email_preferences", {
      p_owner: owner, p_city: prefs.city, p_niche: prefs.niche, p_days: prefs.deadlineDays,
      p_alerts: prefs.alerts, p_newsletter: prefs.newsletter, p_recipient_hash: hash, p_revision: revision,
    });
    if (result.error) return applicationResult(result, "email_preferences");
    if (!result.data) return applicationJson({ error: "Email preferences changed. Review your current settings." }, 409);
    return applicationJson({
      ...readEmailPreferences(result.data, hash),
      revision: result.data.updated_at,
      recipientRevision: recipient?.id ?? null,
    });
  });
}
