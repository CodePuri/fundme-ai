import { getSupabaseAdmin } from "@/lib/assessment/database";
import { applicationJson } from "@/lib/applications/server";
import { processEmailJobs, queueDailyUpdates } from "@/lib/email/outbox";
import { authorizedEmailRequest, validEmailSecret } from "@/lib/email/security";

export const maxDuration = 60;

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const unsubscribeSecret = process.env.FUNDME_EMAIL_UNSUBSCRIBE_SECRET;
  if (!validEmailSecret(cronSecret)) return applicationJson({ error: "Email scheduler is unavailable." }, 503);
  if (!authorizedEmailRequest(request, cronSecret)) return applicationJson({ error: "Unauthorized." }, 401);
  const origin = URL.parse(process.env.NEXT_PUBLIC_APP_URL ?? "");
  if (!validEmailSecret(unsubscribeSecret) || !validEmailSecret(process.env.BREVO_WEBHOOK_SECRET)
    || !process.env.BREVO_API_KEY || !process.env.CLERK_SECRET_KEY
    || process.env.BREVO_FROM_EMAIL !== "notifications@email.tryfundme.in" || origin?.origin !== origin?.href.slice(0, -1)
    || origin?.protocol !== "https:") return applicationJson({ error: "Email delivery is unconfigured." }, 503);
  try {
    const db = getSupabaseAdmin();
    const now = Date.now();
    const queued = await queueDailyUpdates(db, now).catch(() => null);
    const processed = await processEmailJobs(db, origin, unsubscribeSecret, now);
    if (queued === null) {
      console.error("Scheduled email preference scan failed.");
      return applicationJson({ error: "Email scan failed.", processed }, 503);
    }
    return applicationJson({ queued, processed });
  } catch {
    console.error("Scheduled email worker failed.");
    return applicationJson({ error: "Email worker failed." }, 503);
  }
}
