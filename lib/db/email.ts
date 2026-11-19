import { json, type DatabaseExecutor } from "./server.ts";

export type EmailPreferenceRow = {
  owner: string;
  city: string;
  niche: string;
  deadline_days: number;
  recipient_hash: string | null;
  alerts_consent: string | null;
  newsletter_consent: string | null;
  updated_at: string;
};

const preferenceColumns = `owner, city, niche, deadline_days, recipient_hash, alerts_consent, newsletter_consent,
  to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at`;

export function emailRepository({ rows, first, scalar }: DatabaseExecutor) {
  return {
    begin_fundme_assessment_email(p: { p_id: string | null; p_owner: string | null; p_email_hash: string | null }) {
      return scalar<string>("begin_fundme_assessment_email",
        "SELECT public.begin_fundme_assessment_email($1::uuid, $2::text, $3::text) AS value",
        [p.p_id, p.p_owner, p.p_email_hash]);
    },
    claim_fundme_email_jobs(p: { p_limit: number | null }) {
      return rows<{ id: string; owner: string; kind: string; event_key: string; consent: string | null; lease: string }>("claim_fundme_email_jobs",
        "SELECT id, owner, kind, event_key, consent, lease FROM public.claim_fundme_email_jobs($1::integer)",
        [p.p_limit]);
    },
    finish_fundme_assessment_email(p: { p_id: string | null; p_dispatch: string | null; p_outcome: string | null; p_provider: string | null }) {
      return scalar<boolean>("finish_fundme_assessment_email",
        "SELECT public.finish_fundme_assessment_email($1::uuid, $2::uuid, $3::text, $4::text) AS value",
        [p.p_id, p.p_dispatch, p.p_outcome, p.p_provider]);
    },
    queue_fundme_email_updates(p: { p_owner: string | null; p_preferences_at: string | null; p_jobs: unknown }) {
      return scalar<number>("queue_fundme_email_updates",
        "SELECT public.queue_fundme_email_updates($1::text, $2::timestamptz, $3::jsonb) AS value",
        [p.p_owner, p.p_preferences_at, json(p.p_jobs)]);
    },
    record_fundme_assessment_email_webhook(p: { p_id: string | null; p_dispatch: string | null; p_email_hash: string | null; p_event: string | null; p_provider: string | null }) {
      return scalar<boolean>("record_fundme_assessment_email_webhook",
        "SELECT public.record_fundme_assessment_email_webhook($1::uuid, $2::uuid, $3::text, $4::text, $5::text) AS value",
        [p.p_id, p.p_dispatch, p.p_email_hash, p.p_event, p.p_provider]);
    },
    record_fundme_email_webhook(p: { p_id: string | null; p_email_hash: string | null; p_event: string | null; p_provider: string | null }) {
      return scalar<boolean>("record_fundme_email_webhook",
        "SELECT public.record_fundme_email_webhook($1::uuid, $2::text, $3::text, $4::text) AS value",
        [p.p_id, p.p_email_hash, p.p_event, p.p_provider]);
    },
    retry_fundme_email_job(p: { p_actor: string | null; p_request: string | null; p_id: string | null }) {
      return scalar<boolean>("retry_fundme_email_job",
        "SELECT public.retry_fundme_email_job($1::text, $2::uuid, $3::uuid) AS value",
        [p.p_actor, p.p_request, p.p_id]);
    },
    save_fundme_email_preferences(p: {
      p_owner: string | null; p_city: string | null; p_niche: string | null;
      p_days: number | null; p_alerts: boolean | null; p_newsletter: boolean | null;
      p_recipient_hash: string | null; p_revision: string | null;
    }) {
      return scalar<EmailPreferenceRow>("save_fundme_email_preferences",
        "SELECT public.save_fundme_email_preferences($1::text, $2::text, $3::text, $4::integer, $5::boolean, $6::boolean, $7::text, $8::timestamptz) AS value",
        [p.p_owner, p.p_city, p.p_niche, p.p_days, p.p_alerts, p.p_newsletter, p.p_recipient_hash, p.p_revision]);
    },
    transition_fundme_email_job(p: {
      p_id: string | null; p_lease: string | null; p_state: string | null;
      p_outcome?: string | null; p_provider?: string | null; p_email_hash?: string | null;
      p_preferences_at?: string | null;
    }) {
      return scalar<boolean>("transition_fundme_email_job",
        "SELECT public.transition_fundme_email_job($1::uuid, $2::uuid, $3::text, $4::text, $5::text, $6::text, $7::timestamptz) AS value",
        [p.p_id, p.p_lease, p.p_state, p.p_outcome, p.p_provider, p.p_email_hash, p.p_preferences_at]);
    },
    unsubscribe_fundme_email(p: { p_consent: string | null; p_scope: string | null }) {
      return scalar<boolean>("unsubscribe_fundme_email",
        "SELECT public.unsubscribe_fundme_email($1::uuid, $2::text) AS value",
        [p.p_consent, p.p_scope]);
    },
    readFirstSaveEmail(assessmentId: string, owner: string) {
      return first<{ first_save_email_sent_at: Date | null }>("read_first_save_email",
        "SELECT first_save_email_sent_at FROM public.assessments WHERE id = $1::uuid AND clerk_user_id = $2::text",
        [assessmentId, owner]);
    },
    markFirstSaveEmail(assessmentId: string, owner: string, sentAt: string, providerId: string | null) {
      return first<{ id: string }>("mark_first_save_email",
        `UPDATE public.assessments SET first_save_email_sent_at = $3::timestamptz, first_save_email_provider_id = $4::text
         WHERE id = $1::uuid AND clerk_user_id = $2::text AND first_save_email_sent_at IS NULL RETURNING id`,
        [assessmentId, owner, sentAt, providerId]);
    },
    readEmailPreferences(owner: string) {
      return first<EmailPreferenceRow>("read_email_preferences",
        `SELECT ${preferenceColumns} FROM public.fundme_email_preferences WHERE owner = $1::text`, [owner]);
    },
    listEmailPreferences(day: string, newsletterOnly: boolean) {
      return rows<EmailPreferenceRow>("list_email_preferences",
        `SELECT ${preferenceColumns} FROM public.fundme_email_preferences
         WHERE ($2::boolean AND newsletter_consent IS NOT NULL)
            OR (NOT $2::boolean AND (alerts_consent IS NOT NULL OR newsletter_consent IS NOT NULL)
                AND (scanned_on IS NULL OR scanned_on < $1::date))
         ORDER BY scanned_on ASC NULLS FIRST, owner ASC LIMIT 50`, [day, newsletterOnly]);
    },
    markEmailPreferencesScanned(owner: string, updatedAt: string, day: string) {
      return rows("mark_email_preferences_scanned",
        `UPDATE public.fundme_email_preferences SET scanned_on = $3::date
         WHERE owner = $1::text AND updated_at = $2::timestamptz`, [owner, updatedAt, day]);
    },
    listEmailFailures() {
      return rows<{ id: string; kind: string; state: string; attempts: number; failure: string | null; created_at: string }>(
        "list_email_failures",
        `SELECT id, kind, state, attempts, failure,
           to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at
         FROM public.fundme_email_jobs
         WHERE state IN ('unknown', 'dead') OR failure IN ('hard_bounce', 'spam')
         ORDER BY fundme_email_jobs.created_at DESC LIMIT 50`);
    },
    listAssessmentDispatchFailures(staleBefore: string) {
      return rows<{ id: string; started_at: string; outcome: string | null }>("list_assessment_dispatch_failures",
        `SELECT id, to_char(started_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS started_at, outcome
         FROM public.fundme_assessment_email_dispatches
         WHERE outcome IN ('hard_bounce', 'spam', 'refused') OR (outcome IS NULL AND started_at < $1::timestamptz)
         ORDER BY fundme_assessment_email_dispatches.started_at DESC LIMIT 50`, [staleBefore]);
    },
    auditEmailOperator(requestId: string, actor: string, action: "preview" | "queue") {
      return rows("audit_email_operator",
        "INSERT INTO public.fundme_email_operator_audit (request_id, actor, action) VALUES ($1::uuid, $2::text, $3::text)",
        [requestId, actor, action]);
    },
  };
}
