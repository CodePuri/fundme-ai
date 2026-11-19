BEGIN;

CREATE TABLE public.fundme_email_preferences (
  owner text PRIMARY KEY,
  city text NOT NULL DEFAULT '' CHECK (char_length(city) <= 80),
  niche text NOT NULL DEFAULT '' CHECK (char_length(niche) <= 40),
  deadline_days integer NOT NULL DEFAULT 7 CHECK (deadline_days IN (3, 7, 14, 30)),
  recipient_hash text CHECK (recipient_hash ~ '^[a-f0-9]{64}$'),
  alerts_consent uuid,
  newsletter_consent uuid,
  scanned_on date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (recipient_hash IS NOT NULL OR (alerts_consent IS NULL AND newsletter_consent IS NULL))
);
CREATE INDEX fundme_email_preferences_scan ON public.fundme_email_preferences(scanned_on NULLS FIRST, owner)
  WHERE alerts_consent IS NOT NULL OR newsletter_consent IS NOT NULL;

CREATE TABLE public.fundme_email_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('new_opportunity', 'deadline', 'newsletter', 'welcome', 'receipt',
    'payment_receipt', 'renewal', 'payment_failed', 'cancellation', 'low_credit')),
  event_key text NOT NULL CHECK (char_length(event_key) BETWEEN 1 AND 180),
  consent uuid,
  state text NOT NULL DEFAULT 'queued'
    CHECK (state IN ('queued', 'leased', 'dispatching', 'sent', 'skipped', 'unknown', 'dead')),
  attempts integer NOT NULL DEFAULT 0,
  lease uuid,
  lease_until timestamptz,
  available_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  provider_id text,
  email_hash text,
  failure text,
  UNIQUE (owner, kind, event_key),
  CHECK ((kind IN ('new_opportunity', 'deadline', 'newsletter')) = (consent IS NOT NULL))
);
CREATE INDEX fundme_email_job_queue ON public.fundme_email_jobs(available_at, id) WHERE state = 'queued';
CREATE INDEX fundme_email_job_leases ON public.fundme_email_jobs(lease_until, id) WHERE state IN ('leased', 'dispatching');
CREATE INDEX fundme_email_job_errors ON public.fundme_email_jobs(created_at DESC, id) WHERE state IN ('dead', 'unknown');

CREATE TABLE public.fundme_email_suppression (
  email_hash text PRIMARY KEY CHECK (email_hash ~ '^[a-f0-9]{64}$'),
  reason text NOT NULL CHECK (reason IN ('hard_bounce', 'complaint')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.fundme_email_operator_audit (
  request_id uuid PRIMARY KEY,
  actor text NOT NULL,
  action text NOT NULL CHECK (action IN ('preview', 'queue', 'retry')),
  job_id uuid REFERENCES public.fundme_email_jobs(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((action = 'retry') = (job_id IS NOT NULL))
);

ALTER TABLE public.fundme_email_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundme_email_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundme_email_suppression ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundme_email_operator_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fundme_email_preferences, public.fundme_email_jobs,
  public.fundme_email_suppression, public.fundme_email_operator_audit FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE ON public.fundme_email_preferences TO service_role;
GRANT SELECT, INSERT ON public.fundme_email_jobs TO service_role;
GRANT SELECT, INSERT ON public.fundme_email_suppression TO service_role;
GRANT INSERT ON public.fundme_email_operator_audit TO service_role;

CREATE FUNCTION public.save_fundme_email_preferences(
  p_owner text, p_city text, p_niche text, p_days int, p_alerts bool, p_newsletter bool, p_recipient_hash text, p_revision timestamptz
) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO public.fundme_email_preferences AS prefs
    (owner, city, niche, deadline_days, recipient_hash, alerts_consent, newsletter_consent)
  SELECT p_owner, p_city, p_niche, p_days, p_recipient_hash,
    CASE WHEN p_alerts THEN gen_random_uuid() END,
    CASE WHEN p_newsletter THEN gen_random_uuid() END
  -- A null revision expects to create the row. A non-null revision can only update it.
  WHERE p_revision IS NULL OR EXISTS (SELECT 1 FROM public.fundme_email_preferences WHERE owner = p_owner)
  ON CONFLICT (owner) DO UPDATE SET city = excluded.city, niche = excluded.niche, deadline_days = excluded.deadline_days,
    alerts_consent = CASE WHEN prefs.recipient_hash = excluded.recipient_hash AND p_alerts
      THEN coalesce(prefs.alerts_consent, excluded.alerts_consent) ELSE excluded.alerts_consent END,
    newsletter_consent = CASE WHEN prefs.recipient_hash = excluded.recipient_hash AND p_newsletter
      THEN coalesce(prefs.newsletter_consent, excluded.newsletter_consent) ELSE excluded.newsletter_consent END,
    recipient_hash = excluded.recipient_hash,
    updated_at = greatest(clock_timestamp(), prefs.updated_at + interval '1 microsecond'), scanned_on = NULL
  WHERE prefs.updated_at = p_revision
  RETURNING to_jsonb(prefs);
$$;

CREATE FUNCTION public.unsubscribe_fundme_email(p_consent uuid, p_scope text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_scope = 'alerts' THEN
    UPDATE public.fundme_email_preferences SET alerts_consent = NULL, updated_at = greatest(clock_timestamp(), updated_at + interval '1 microsecond')
    WHERE alerts_consent = p_consent;
  ELSIF p_scope = 'newsletter' THEN
    UPDATE public.fundme_email_preferences SET newsletter_consent = NULL, updated_at = greatest(clock_timestamp(), updated_at + interval '1 microsecond')
    WHERE newsletter_consent = p_consent;
  END IF;
  RETURN FOUND;
END;
$$;
CREATE UNIQUE INDEX fundme_email_alert_consent ON public.fundme_email_preferences(alerts_consent) WHERE alerts_consent IS NOT NULL;
CREATE UNIQUE INDEX fundme_email_newsletter_consent ON public.fundme_email_preferences(newsletter_consent) WHERE newsletter_consent IS NOT NULL;

CREATE FUNCTION public.queue_fundme_email_updates(p_owner text, p_preferences_at timestamptz, p_jobs jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE prefs public.fundme_email_preferences%ROWTYPE; queued integer;
BEGIN
  SELECT * INTO prefs FROM public.fundme_email_preferences WHERE owner = p_owner FOR SHARE;
  IF NOT FOUND OR prefs.updated_at IS DISTINCT FROM p_preferences_at OR prefs.recipient_hash IS NULL THEN RETURN 0; END IF;
  INSERT INTO public.fundme_email_jobs AS existing (owner, kind, event_key, consent)
    SELECT p_owner, jobs.kind, jobs.key,
      CASE WHEN jobs.kind = 'newsletter' THEN prefs.newsletter_consent ELSE prefs.alerts_consent END
    FROM (SELECT DISTINCT kind, key FROM jsonb_to_recordset(p_jobs) AS proposed(kind text, key text) LIMIT 64) jobs
    WHERE (jobs.kind = 'newsletter' AND prefs.newsletter_consent IS NOT NULL)
      OR (jobs.kind IN ('deadline', 'new_opportunity') AND prefs.alerts_consent IS NOT NULL)
    ORDER BY jobs.kind, jobs.key
  ON CONFLICT (owner, kind, event_key) DO UPDATE SET consent = excluded.consent,
    state = 'queued', attempts = 0, lease = NULL, lease_until = NULL, available_at = now(),
    provider_id = NULL, email_hash = NULL, failure = NULL
    WHERE existing.consent IS DISTINCT FROM excluded.consent
      AND existing.state IN ('queued', 'leased', 'skipped', 'dead');
  GET DIAGNOSTICS queued = ROW_COUNT;
  RETURN queued;
END;
$$;

CREATE FUNCTION public.claim_fundme_email_jobs(p_limit int)
RETURNS SETOF public.fundme_email_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  -- Lost leased work is retryable. A request may have reached the provider after dispatch began.
  WITH expired AS (
    SELECT id FROM public.fundme_email_jobs WHERE state IN ('leased', 'dispatching')
      AND lease_until <= now() ORDER BY lease_until, id LIMIT 50 FOR UPDATE SKIP LOCKED
  )
  UPDATE public.fundme_email_jobs j SET state = CASE
    WHEN j.state = 'dispatching' THEN 'unknown'
    WHEN j.attempts >= 4 THEN 'dead' ELSE 'queued' END,
    failure = 'lease_expired', lease = NULL, lease_until = NULL
  FROM expired e WHERE j.id = e.id;
  RETURN QUERY
    WITH queued AS (
      SELECT id FROM public.fundme_email_jobs WHERE state = 'queued'
        AND available_at <= now() AND attempts < 4
      ORDER BY available_at, id LIMIT greatest(1, least(coalesce(p_limit, 1), 25)) FOR UPDATE SKIP LOCKED
    )
    UPDATE public.fundme_email_jobs j SET state = 'leased', attempts = attempts + 1,
      lease = gen_random_uuid(), lease_until = now() + interval '2 minutes', failure = NULL
    FROM queued q WHERE j.id = q.id RETURNING j.*;
END;
$$;

CREATE FUNCTION public.transition_fundme_email_job(
  p_id uuid, p_lease uuid, p_state text, p_outcome text DEFAULT NULL, p_provider text DEFAULT NULL,
  p_email_hash text DEFAULT NULL, p_preferences_at timestamptz DEFAULT NULL
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE j public.fundme_email_jobs%ROWTYPE; prefs public.fundme_email_preferences%ROWTYPE;
BEGIN
  -- Queueing and dispatch both lock preferences before the job.
  IF p_state = 'dispatching' THEN
    SELECT p.* INTO prefs FROM public.fundme_email_preferences p
      JOIN public.fundme_email_jobs job ON job.owner = p.owner
      WHERE job.id = p_id AND job.consent IS NOT NULL FOR SHARE OF p;
  END IF;
  SELECT * INTO j FROM public.fundme_email_jobs WHERE id = p_id AND lease = p_lease
    AND lease_until > now() AND state IN ('leased', 'dispatching') FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF p_state = 'dispatching' THEN
    IF j.state <> 'leased' OR p_email_hash IS NULL THEN RETURN false; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(p_email_hash, 817));
    IF EXISTS (SELECT 1 FROM public.fundme_email_suppression WHERE email_hash = p_email_hash)
      OR (j.consent IS NOT NULL AND (prefs.recipient_hash IS DISTINCT FROM p_email_hash OR j.consent IS DISTINCT FROM
        CASE WHEN j.kind = 'newsletter' THEN prefs.newsletter_consent ELSE prefs.alerts_consent END)) THEN
      UPDATE public.fundme_email_jobs SET state = 'skipped', failure = 'consent_or_suppression',
        lease = NULL, lease_until = NULL WHERE id = p_id;
      RETURN false;
    END IF;
    IF j.consent IS NOT NULL AND p_preferences_at IS DISTINCT FROM prefs.updated_at THEN
      UPDATE public.fundme_email_jobs SET state = CASE WHEN attempts >= 4 THEN 'dead' ELSE 'queued' END,
        failure = 'preferences_changed', lease = NULL, lease_until = NULL WHERE id = p_id;
      RETURN false;
    END IF;
    UPDATE public.fundme_email_jobs SET state = 'dispatching', email_hash = p_email_hash WHERE id = p_id;
    RETURN true;
  END IF;
  IF p_state NOT IN ('sent', 'skipped', 'dead', 'retry', 'unknown') OR p_state IS NULL
    OR (p_state = 'sent' AND j.state <> 'dispatching') THEN RETURN false; END IF;
  UPDATE public.fundme_email_jobs SET state = CASE WHEN p_state <> 'retry' THEN p_state
    WHEN attempts >= 4 THEN 'dead' ELSE 'queued' END,
    lease = NULL, lease_until = NULL, failure = left(p_outcome, 100), provider_id = left(p_provider, 250),
    available_at = CASE WHEN p_state = 'retry' THEN now() + attempts * interval '5 minutes' ELSE available_at END
  WHERE id = p_id;
  RETURN true;
END;
$$;

CREATE FUNCTION public.record_fundme_email_webhook(p_id uuid, p_email_hash text, p_event text, p_provider text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_event NOT IN ('request', 'delivered', 'hard_bounce', 'spam') OR p_event IS NULL THEN RETURN false; END IF;
  UPDATE public.fundme_email_jobs
    SET state = 'sent', provider_id = coalesce(provider_id, left(p_provider, 250)), lease = NULL, lease_until = NULL,
      failure = CASE WHEN p_event IN ('hard_bounce', 'spam') THEN p_event ELSE failure END
    WHERE id = p_id AND email_hash = p_email_hash AND state IN ('dispatching', 'unknown', 'sent');
  IF NOT FOUND THEN RETURN false; END IF;
  IF p_event IN ('hard_bounce', 'spam') THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(p_email_hash, 817));
    INSERT INTO public.fundme_email_suppression(email_hash, reason)
      VALUES (p_email_hash, CASE WHEN p_event = 'spam' THEN 'complaint' ELSE 'hard_bounce' END)
      ON CONFLICT DO NOTHING;
  END IF;
  RETURN true;
END;
$$;

-- Keep the synchronous assessment template and existing delivery columns. An
-- ambiguous dispatch stays pending until provider evidence arrives.
CREATE TABLE public.fundme_assessment_email_dispatches (
  assessment_id uuid PRIMARY KEY REFERENCES public.assessments(id) ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  email_hash text NOT NULL CHECK (email_hash ~ '^[a-f0-9]{64}$'),
  started_at timestamptz NOT NULL DEFAULT now(),
  outcome text CHECK (outcome IN ('sent', 'refused', 'hard_bounce', 'spam'))
);
ALTER TABLE public.fundme_assessment_email_dispatches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fundme_assessment_email_dispatches FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.fundme_assessment_email_dispatches TO service_role;

CREATE FUNCTION public.begin_fundme_assessment_email(p_id uuid, p_owner text, p_email_hash text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_dispatch uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_email_hash, 817));
  IF EXISTS (SELECT 1 FROM public.fundme_email_suppression WHERE email_hash = p_email_hash) THEN RETURN NULL; END IF;
  INSERT INTO public.fundme_assessment_email_dispatches AS dispatch (assessment_id, email_hash)
    SELECT id, p_email_hash FROM public.assessments
    WHERE id = p_id AND clerk_user_id = p_owner AND first_save_email_sent_at IS NULL
    ON CONFLICT (assessment_id) DO UPDATE SET id = excluded.id, email_hash = excluded.email_hash,
      started_at = now(), outcome = NULL
      WHERE dispatch.outcome = 'refused'
    RETURNING id INTO v_dispatch;
  RETURN v_dispatch;
END;
$$;

CREATE FUNCTION public.finish_fundme_assessment_email(p_id uuid, p_dispatch uuid, p_outcome text, p_provider text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_outcome = 'refused' THEN
    UPDATE public.fundme_assessment_email_dispatches SET outcome = 'refused'
      WHERE assessment_id = p_id AND id = p_dispatch AND outcome IS NULL;
  ELSIF p_outcome = 'sent' THEN
    UPDATE public.fundme_assessment_email_dispatches SET outcome = 'sent'
      WHERE assessment_id = p_id AND id = p_dispatch AND outcome IS NULL;
    IF NOT FOUND THEN RETURN false; END IF;
    UPDATE public.assessments SET first_save_email_sent_at = now(), first_save_email_provider_id = left(p_provider, 250)
      WHERE id = p_id AND first_save_email_sent_at IS NULL;
  ELSE
    RETURN false;
  END IF;
  RETURN FOUND;
END;
$$;

CREATE FUNCTION public.record_fundme_assessment_email_webhook(
  p_id uuid, p_dispatch uuid, p_email_hash text, p_event text, p_provider text
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_event NOT IN ('request', 'delivered', 'hard_bounce', 'spam') OR p_event IS NULL THEN RETURN false; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_email_hash, 817));
  UPDATE public.fundme_assessment_email_dispatches SET outcome = CASE WHEN p_event IN ('hard_bounce', 'spam')
    THEN p_event ELSE coalesce(outcome, 'sent') END
    WHERE assessment_id = p_id AND id = p_dispatch AND email_hash = p_email_hash
      AND outcome IS DISTINCT FROM 'refused';
  IF NOT FOUND THEN RETURN false; END IF;
  UPDATE public.assessments SET first_save_email_sent_at = coalesce(first_save_email_sent_at, now()),
    first_save_email_provider_id = coalesce(first_save_email_provider_id, left(p_provider, 250))
    WHERE id = p_id;
  IF p_event IN ('hard_bounce', 'spam') THEN
    INSERT INTO public.fundme_email_suppression(email_hash, reason)
      VALUES (p_email_hash, CASE WHEN p_event = 'spam' THEN 'complaint' ELSE 'hard_bounce' END)
      ON CONFLICT DO NOTHING;
  END IF;
  RETURN true;
END;
$$;

CREATE FUNCTION public.retry_fundme_email_job(p_actor text, p_request uuid, p_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.fundme_email_jobs SET state = 'queued', attempts = 0, available_at = now(),
    failure = NULL, email_hash = NULL
  WHERE id = p_id AND state = 'dead';
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.fundme_email_operator_audit(request_id, actor, action, job_id)
    VALUES (p_request, p_actor, 'retry', p_id);
  RETURN true;
END;
$$;

CREATE FUNCTION public.capture_fundme_email_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_owner text; v_kind text; v_key text; v_startup uuid;
BEGIN
  CASE TG_TABLE_NAME
    WHEN 'startup_profiles' THEN
      v_owner := NEW.clerk_user_id; v_kind := 'welcome'; v_key := 'first-startup';
    WHEN 'application_delivery_receipts' THEN
      IF NEW.kind <> 'verified' THEN RETURN NEW; END IF;
      SELECT startup_id INTO v_startup FROM public.funding_applications WHERE id = NEW.application_id;
      v_kind := 'receipt'; v_key := NEW.application_id::text;
    WHEN 'application_credit_grants' THEN
      IF NEW.payment_id IS NULL OR NEW.revoked_at IS NOT NULL THEN RETURN NEW; END IF;
      v_startup := NEW.startup_id; v_key := NEW.id::text; v_kind := 'payment_receipt';
      IF NEW.subscription_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.application_credit_grants g WHERE g.subscription_id = NEW.subscription_id
          AND g.id <> NEW.id
      ) THEN v_kind := 'renewal'; END IF;
    WHEN 'fundme_subscription_intents' THEN
      v_startup := NEW.startup_id;
      IF NEW.status = 'cancelled' AND OLD.status <> 'cancelled' THEN
        v_kind := 'cancellation'; v_key := NEW.id::text;
      ELSIF NEW.status IN ('pending', 'halted') AND OLD.status NOT IN ('pending', 'halted') THEN
        v_kind := 'payment_failed'; v_key := NEW.id::text || ':' || NEW.status_at::text;
      END IF;
    WHEN 'application_credit_entitlements' THEN
      IF NEW.grant_id IS NULL OR NEW.consumed_at IS NULL OR OLD.consumed_at IS NOT NULL THEN RETURN NEW; END IF;
      v_startup := NEW.startup_id; v_key := NEW.grant_id::text; v_kind := 'low_credit';
  END CASE;
  IF v_owner IS NULL THEN SELECT clerk_user_id INTO v_owner FROM public.startup_profiles WHERE id = v_startup; END IF;
  IF v_kind = 'low_credit' AND coalesce((public.application_credit_balance(v_owner)->>'credits')::int, 2) > 1 THEN
    RETURN NEW;
  END IF;
  IF v_kind IS NOT NULL AND v_owner IS NOT NULL THEN
    INSERT INTO public.fundme_email_jobs(owner, kind, event_key) VALUES (v_owner, v_kind, v_key) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER fundme_email_welcome AFTER INSERT ON public.startup_profiles
  FOR EACH ROW EXECUTE FUNCTION public.capture_fundme_email_event();
CREATE TRIGGER fundme_email_receipt AFTER INSERT ON public.application_delivery_receipts
  FOR EACH ROW EXECUTE FUNCTION public.capture_fundme_email_event();
CREATE TRIGGER fundme_email_charge AFTER INSERT ON public.application_credit_grants
  FOR EACH ROW EXECUTE FUNCTION public.capture_fundme_email_event();
CREATE TRIGGER fundme_email_subscription AFTER UPDATE OF status ON public.fundme_subscription_intents
  FOR EACH ROW EXECUTE FUNCTION public.capture_fundme_email_event();
CREATE TRIGGER fundme_email_low_credit AFTER UPDATE OF consumed_at ON public.application_credit_entitlements
  FOR EACH ROW EXECUTE FUNCTION public.capture_fundme_email_event();

REVOKE ALL ON FUNCTION public.save_fundme_email_preferences(text, text, text, int, bool, bool, text, timestamptz),
  public.queue_fundme_email_updates(text, timestamptz, jsonb),
  public.begin_fundme_assessment_email(uuid, text, text),
  public.finish_fundme_assessment_email(uuid, uuid, text, text),
  public.record_fundme_assessment_email_webhook(uuid, uuid, text, text, text),
  public.unsubscribe_fundme_email(uuid, text), public.claim_fundme_email_jobs(int),
  public.record_fundme_email_webhook(uuid, text, text, text), public.retry_fundme_email_job(text, uuid, uuid),
  public.transition_fundme_email_job(uuid, uuid, text, text, text, text, timestamptz), public.capture_fundme_email_event()
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.save_fundme_email_preferences(text, text, text, int, bool, bool, text, timestamptz),
  public.queue_fundme_email_updates(text, timestamptz, jsonb),
  public.begin_fundme_assessment_email(uuid, text, text),
  public.finish_fundme_assessment_email(uuid, uuid, text, text),
  public.record_fundme_assessment_email_webhook(uuid, uuid, text, text, text),
  public.unsubscribe_fundme_email(uuid, text), public.claim_fundme_email_jobs(int),
  public.record_fundme_email_webhook(uuid, text, text, text), public.retry_fundme_email_job(text, uuid, uuid),
  public.transition_fundme_email_job(uuid, uuid, text, text, text, text, timestamptz) TO service_role;

COMMIT;
