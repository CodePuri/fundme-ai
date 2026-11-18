import { isApplicationUuid } from "@/lib/applications/contract";
import { isFundmeOperator } from "@/lib/applications/operator";
import { applicationJson, applicationRequest, isApplicationJson } from "@/lib/applications/server";
import { emailDigestPreview, getEmailPreferences, queueDailyUpdates, readEmailPreferences } from "@/lib/email/outbox";

export function GET() {
  return applicationRequest(async (actor, db) => {
    if (!isFundmeOperator(actor)) return applicationJson({ error: "Operator access is required." }, 403);
    const [jobs, assessments] = await Promise.all([
      db.from("fundme_email_jobs").select("id,kind,state,attempts,failure,created_at")
        .or("state.in.(unknown,dead),failure.in.(hard_bounce,spam)").order("created_at", { ascending: false }).limit(50),
      db.from("fundme_assessment_email_dispatches").select("id,started_at,outcome")
        .or(`outcome.in.(hard_bounce,spam,refused),and(outcome.is.null,started_at.lt.${new Date(Date.now() - 120_000).toISOString()})`)
        .order("started_at", { ascending: false }).limit(50),
    ]);
    if (jobs.error || assessments.error) return applicationJson({ error: "Email failures could not be loaded." }, 503);
    const failures = [...jobs.data, ...assessments.data.map((row) => ({
      id: row.id, kind: "assessment_saved", state: row.outcome === "refused" ? "refused" : row.outcome ? "sent" : "unknown",
      attempts: 1, failure: row.outcome ?? "awaiting_provider", created_at: row.started_at,
    }))].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 50);
    return applicationJson({ failures });
  });
}

export function POST(request: Request) {
  return applicationRequest(async (actor, db) => {
    if (!isFundmeOperator(actor)) return applicationJson({ error: "Operator access is required." }, 403);
    if (!isApplicationJson(request)) return applicationJson({ error: "Send a JSON request." }, 415);
    const body = await request.json().catch(() => null);
    const action = body?.action;
    if (action === "retry" && isApplicationUuid(body.requestId) && isApplicationUuid(body.jobId)) {
      const { data, error } = await db.rpc("retry_fundme_email_job", {
        p_actor: actor, p_request: body.requestId, p_id: body.jobId,
      });
      if (error) return applicationJson({ error: "Retry could not be recorded." }, 503);
      if (!data) return applicationJson({ error: "Only failed jobs with a known outcome can be retried." }, 409);
      return applicationJson({ queued: true });
    }
    if ((action !== "preview" && action !== "queue") || !isApplicationUuid(body?.requestId)) {
      return applicationJson({ error: "Invalid operation." }, 400);
    }
    const { error } = await db.from("fundme_email_operator_audit").insert({
      request_id: body.requestId, actor, action,
    });
    if (error) return applicationJson({ error: "Email audit could not be recorded." }, 503);
    if (action === "preview") {
      const preferences = readEmailPreferences(await getEmailPreferences(db, actor));
      return applicationJson({ preview: (await emailDigestPreview(db, actor, preferences, Date.now())).slice(0, 5) });
    }
    return applicationJson({ queued: await queueDailyUpdates(db, Date.now(), true) });
  });
}
