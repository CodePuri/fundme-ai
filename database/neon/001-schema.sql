-- Generated from a fresh replay through 20261118000011. See README.md.
--
-- PostgreSQL database dump
--

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: advance_fundme_reconciliation(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.advance_fundme_reconciliation(p_intent uuid, p_previous text, p_next text) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$
  UPDATE public.fundme_subscription_intents SET reconcile_after = p_next
  WHERE id = p_intent AND reconcile_after IS NOT DISTINCT FROM p_previous;
$$;


--
-- Name: application_credit_balance(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.application_credit_balance(p_owner text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT jsonb_build_object(
    'free', COALESCE((SELECT CASE WHEN consumed_at IS NULL THEN 'reserved' ELSE 'used' END
      FROM public.application_credit_entitlements WHERE startup_id = s.id AND grant_id IS NULL), 'available'),
    'reserved', (SELECT count(*) FROM public.application_credit_entitlements WHERE startup_id = s.id AND consumed_at IS NULL),
    'used', (SELECT count(*) FROM public.application_credit_entitlements WHERE startup_id = s.id AND consumed_at IS NOT NULL),
    'credits', COALESCE((SELECT sum(g.credits - (SELECT count(*) FROM public.application_credit_entitlements WHERE grant_id = g.id))
      FROM public.application_credit_grants g WHERE g.startup_id = s.id AND g.revoked_at IS NULL AND g.starts_at <= now()
        AND (g.ends_at IS NULL OR g.ends_at > now())), 0),
    'subscription', (SELECT jsonb_build_object('status', i.status, 'allowance', i.allowance,
      'cancelScheduled', i.cancel_scheduled,
      'cancelPending', i.cancel_requested_at IS NOT NULL AND NOT i.cancel_scheduled AND i.status NOT IN ('cancelled', 'completed', 'expired'),
      'cancelDispatch', CASE WHEN NOT i.cancel_scheduled AND i.status NOT IN ('cancelled', 'completed', 'expired') THEN
        CASE WHEN i.cancel_dispatch_state = 'leased' AND i.cancel_dispatch_until <= now() THEN 'ready' ELSE i.cancel_dispatch_state END END,
      'cancelReference', CASE WHEN i.cancel_dispatch_state = 'unknown' AND NOT i.cancel_scheduled AND i.status NOT IN ('cancelled', 'completed', 'expired') THEN i.id END,
      'reconciliationPending', i.reconcile_after IS NOT NULL,
      'offer', jsonb_build_object('amount', i.amount, 'currency', i.currency, 'allowance', i.allowance,
        'period', i.cadence_period, 'interval', i.cadence_interval, 'cycles', i.total_cycles, 'terms', i.terms,
        'expiry', i.expiry, 'rollover', i.rollover, 'graceDays', i.grace_days),
      'checkoutExpiresAt', to_timestamp(i.checkout_expires_at), 'paidThrough', (
        SELECT max(g.ends_at) FROM public.application_credit_grants g WHERE g.subscription_id = i.id AND g.revoked_at IS NULL
      ), 'checkoutUrl', CASE WHEN i.status IN ('created', 'checkout_pending') AND to_timestamp(i.checkout_expires_at) > now() THEN i.checkout_url END,
      'canManage', i.provider_id IS NOT NULL)
      FROM public.fundme_subscription_intents i WHERE i.startup_id = s.id ORDER BY i.created_at DESC LIMIT 1)
  ) FROM public.startup_profiles s WHERE s.clerk_user_id = p_owner;
$$;


--
-- Name: application_snapshot(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.application_snapshot(p_application_id uuid) RETURNS jsonb
    LANGUAGE sql STABLE
    SET search_path TO ''
    AS $$
  SELECT to_jsonb(a) - 'startup_id' || jsonb_build_object(
    'packet_body', p.body, 'packet_destination_url', p.destination_url,
    'packet_profile_revision', p.profile_revision, 'packet_profile_confirmed_at', p.profile_snapshot->>'confirmedAt',
    'packet_catalog_version', p.catalog_version,
    'packet_has_assessment', CASE WHEN p.profile_revision IS NOT NULL THEN p.assessment_id IS NOT NULL END,
    'reported_reference', f.reference, 'verified_reference', v.reference, 'review_state', q.state
  )
  FROM public.funding_applications a
  LEFT JOIN public.application_packets p ON p.application_id = a.id AND p.version = a.packet_version
  LEFT JOIN public.application_delivery_receipts f ON f.application_id = a.id AND f.kind = 'founder_reported'
  LEFT JOIN public.application_delivery_receipts v ON v.application_id = a.id AND v.kind = 'verified'
  LEFT JOIN public.application_operator_queue q ON q.application_id = a.id
  WHERE a.id = p_application_id;
$$;


--
-- Name: approve_catalog_funding_application(text, uuid, text, text, integer, uuid, text, uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.approve_catalog_funding_application(p_owner text, p_application_id uuid, p_opportunity text, p_destination text, p_version integer, p_request_id uuid, p_content text, p_profile_revision uuid, p_catalog_version uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_prior_catalog uuid;
BEGIN
  -- Match the profile lock order used by the existing idempotent approval.
  PERFORM 1 FROM public.funding_applications a JOIN public.startup_profiles s ON s.id = a.startup_id
  WHERE a.id = p_application_id AND s.clerk_user_id = p_owner FOR NO KEY UPDATE OF s;
  IF NOT FOUND THEN
    RAISE SQLSTATE 'PT404' USING MESSAGE = 'Application not found.';
  END IF;

  SELECT catalog_version INTO v_prior_catalog FROM public.application_packets
  WHERE application_id = p_application_id AND request_id = p_request_id;
  IF FOUND THEN
    IF v_prior_catalog IS DISTINCT FROM p_catalog_version THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'This approval request has already been used.';
    END IF;
    RETURN public.approve_funding_application(
      p_owner, p_application_id, p_opportunity, p_destination, p_version, p_request_id, p_content, p_profile_revision
    );
  END IF;

  PERFORM public.assert_current_fundme_opportunity(p_opportunity, p_destination, p_catalog_version);
  PERFORM public.approve_funding_application(
    p_owner, p_application_id, p_opportunity, p_destination, p_version, p_request_id, p_content, p_profile_revision
  );
  UPDATE public.application_packets SET catalog_version = p_catalog_version
  WHERE application_id = p_application_id AND request_id = p_request_id;
  RETURN public.application_snapshot(p_application_id);
END;
$$;


--
-- Name: approve_funding_application(text, uuid, text, text, integer, uuid, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.approve_funding_application(p_owner text, p_application_id uuid, p_opportunity text, p_destination text, p_version integer, p_request_id uuid, p_content text, p_profile_revision uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_profile jsonb;
  v_prior_revision uuid;
BEGIN
  SELECT s.confirmed_application_profile INTO v_profile
  FROM public.funding_applications a JOIN public.startup_profiles s ON s.id = a.startup_id
  WHERE a.id = p_application_id AND s.clerk_user_id = p_owner
  FOR NO KEY UPDATE OF s;
  IF NOT FOUND THEN
    RAISE SQLSTATE 'PT404' USING MESSAGE = 'Application not found.';
  END IF;

  SELECT profile_revision INTO v_prior_revision FROM public.application_packets
  WHERE application_id = p_application_id AND request_id = p_request_id;
  IF FOUND THEN
    IF v_prior_revision IS NOT NULL AND v_prior_revision IS DISTINCT FROM p_profile_revision THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'This approval request has already been used.';
    END IF;
    RETURN public.change_funding_application_internal(
      p_owner, p_application_id, p_opportunity, p_destination, p_version, 'approve', p_request_id, p_content
    );
  END IF;

  IF p_profile_revision IS NULL OR (v_profile->>'revision')::uuid IS DISTINCT FROM p_profile_revision THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Your startup profile changed. Reload the application and review the packet again.';
  END IF;

  PERFORM public.change_funding_application_internal(
    p_owner, p_application_id, p_opportunity, p_destination, p_version, 'approve', p_request_id, p_content
  );
  UPDATE public.application_packets SET profile_revision = p_profile_revision,
    assessment_id = (v_profile->>'assessmentId')::uuid, profile_snapshot = v_profile
  WHERE application_id = p_application_id AND request_id = p_request_id;

  RETURN public.application_snapshot(p_application_id);
END;
$$;


--
-- Name: assert_application_destination_active(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.assert_application_destination_active(p_slug text) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  PERFORM pg_advisory_xact_lock_shared(hashtextextended(p_slug, 815));
  IF EXISTS (SELECT 1 FROM public.application_destination_pauses WHERE slug = p_slug AND paused) THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'This filing destination is paused.';
  END IF;
END;
$$;


--
-- Name: assert_current_fundme_opportunity(text, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.assert_current_fundme_opportunity(p_slug text, p_destination text, p_version uuid) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
DECLARE
  r jsonb;
  v_now timestamptz;
BEGIN
  -- Serialize filing actions against publish and failed rechecks for this cycle.
  PERFORM pg_advisory_xact_lock_shared(hashtextextended(p_slug, 819));
  SELECT v.record INTO r FROM public.fundme_opportunity_cycles c
  JOIN public.fundme_opportunity_versions v ON v.id = c.active_version
  WHERE c.slug = p_slug AND c.active_version = p_version AND NOT c.stale;
  v_now := clock_timestamp();
  IF NOT FOUND
    OR r->'intake'->>'status' IS DISTINCT FROM 'open'
    OR r->'intake'->>'url' IS DISTINCT FROM p_destination
    OR NOT COALESCE(p_destination LIKE 'https://%', false)
    OR v_now < (r->>'checkedAt')::timestamptz
    OR v_now >= (r->>'checkedAt')::timestamptz + interval '720 hours'
    OR v_now >= (r->'intake'->>'recheckBy')::timestamptz
    OR v_now >= ((r->'intake'->>'deadlineDate')::date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata'
  THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'The published filing window changed. Reload the application and review the current source.';
  END IF;
END;
$$;


--
-- Name: begin_fundme_assessment_email(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.begin_fundme_assessment_email(p_id uuid, p_owner text, p_email_hash text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: begin_fundme_subscription(text, text, text, integer, text, integer, integer, text, integer, text, text, text, integer, bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.begin_fundme_subscription(p_owner text, p_account text, p_plan text, p_amount integer, p_currency text, p_allowance integer, p_cycles integer, p_period text, p_interval integer, p_terms text, p_expiry text, p_rollover text, p_grace_days integer, p_checkout_expires_at bigint) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE v_startup uuid; i public.fundme_subscription_intents%ROWTYPE;
BEGIN
  SELECT id INTO v_startup FROM public.startup_profiles WHERE clerk_user_id = p_owner;
  IF NOT FOUND THEN RAISE SQLSTATE 'PT409' USING MESSAGE = 'Save a startup profile before starting checkout.'; END IF;
  INSERT INTO public.fundme_subscription_intents(startup_id, account_id, plan_id, amount, currency, allowance, total_cycles,
    cadence_period, cadence_interval, terms, expiry, rollover, grace_days, checkout_expires_at)
  VALUES (v_startup, p_account, p_plan, p_amount, p_currency, p_allowance, p_cycles,
    p_period, p_interval, p_terms, p_expiry, p_rollover, p_grace_days, p_checkout_expires_at)
  ON CONFLICT DO NOTHING RETURNING * INTO i;
  IF NOT FOUND THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'A subscription or checkout already exists. Reconcile it before starting another.';
  END IF;
  RETURN to_jsonb(i);
END;
$$;


--
-- Name: begin_fundme_topup(text, uuid, text, integer, text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.begin_fundme_topup(p_owner text, p_intent uuid, p_account text, p_amount integer, p_currency text, p_credits integer) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE v_startup uuid; t public.fundme_topup_intents%ROWTYPE;
BEGIN
  SELECT id INTO v_startup FROM public.startup_profiles WHERE clerk_user_id = p_owner;
  IF NOT FOUND THEN RAISE SQLSTATE 'PT409' USING MESSAGE = 'Save a startup profile before buying filing credits.'; END IF;
  INSERT INTO public.fundme_topup_intents(id, startup_id, account_id, amount, currency, credits)
  VALUES (p_intent, v_startup, p_account, p_amount, p_currency, p_credits) ON CONFLICT DO NOTHING
  RETURNING * INTO t;
  IF NOT FOUND THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'This checkout request has already been used.';
  END IF;
  RETURN to_jsonb(t);
END;
$$;


--
-- Name: bind_fundme_subscription(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.bind_fundme_subscription(p_intent uuid, p_provider text, p_checkout text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE i public.fundme_subscription_intents%ROWTYPE;
BEGIN
  UPDATE public.fundme_subscription_intents SET provider_id = p_provider, checkout_url = p_checkout,
    status = CASE WHEN status = 'checkout_pending' THEN 'created' ELSE status END
  WHERE id = p_intent AND status <> 'checkout_rejected' AND (provider_id IS NULL OR provider_id = p_provider)
  RETURNING * INTO i;
  IF NOT FOUND THEN RAISE SQLSTATE 'PT409' USING MESSAGE = 'Subscription cannot be bound to this checkout.'; END IF;
  RETURN to_jsonb(i);
END;
$$;


--
-- Name: bind_fundme_topup(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.bind_fundme_topup(p_intent uuid, p_order text) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$
  UPDATE public.fundme_topup_intents SET provider_id = p_order WHERE id = p_intent AND provider_id IS NULL;
$$;


--
-- Name: capture_fundme_email_event(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.capture_fundme_email_event() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: change_funding_application(text, uuid, text, text, integer, text, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.change_funding_application(p_owner text, p_application_id uuid, p_opportunity text, p_destination text, p_version integer, p_action text, p_request_id uuid, p_content text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  IF p_action IS NULL OR p_action NOT IN ('report', 'release') THEN
    RAISE insufficient_privilege USING MESSAGE = 'Use a published catalog version for this filing action.';
  END IF;
  RETURN public.change_funding_application_internal(
    p_owner, p_application_id, p_opportunity, p_destination, p_version, p_action, p_request_id, p_content
  );
END;
$$;


--
-- Name: change_funding_application_internal(text, uuid, text, text, integer, text, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.change_funding_application_internal(p_owner text, p_application_id uuid, p_opportunity text, p_destination text, p_version integer, p_action text, p_request_id uuid, p_content text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  a public.funding_applications%ROWTYPE;
  v_previous public.application_packets%ROWTYPE;
  v_reference text;
  v_version integer;
  v_event text;
BEGIN
  SELECT f.* INTO a
  FROM public.funding_applications f JOIN public.startup_profiles s ON s.id = f.startup_id
  WHERE f.id = p_application_id AND s.clerk_user_id = p_owner
  FOR UPDATE OF f;

  IF NOT FOUND THEN
    RAISE SQLSTATE 'PT404' USING MESSAGE = 'Application not found.';
  END IF;
  -- Only approval and rebinding require a currently configured destination.
  -- Reports use the frozen destination on the approved packet below.
  IF p_action IN ('approve', 'rebind') AND a.opportunity_slug IS DISTINCT FROM p_opportunity THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'The configured route is for a different opportunity.';
  END IF;
  IF p_action = 'approve' AND a.destination_url IS DISTINCT FROM p_destination THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Update the filing destination before approving this packet.';
  END IF;

  IF p_action = 'approve' THEN
    SELECT * INTO v_previous FROM public.application_packets WHERE application_id = a.id AND request_id = p_request_id;
    IF FOUND THEN
      IF v_previous.body IS DISTINCT FROM p_content OR v_previous.version IS DISTINCT FROM p_version + 1 THEN
        RAISE SQLSTATE 'PT409' USING MESSAGE = 'This approval request has already been used.';
      END IF;
      RETURN public.application_snapshot(a.id);
    END IF;
  ELSIF p_action = 'report' THEN
    SELECT reference INTO v_reference FROM public.application_delivery_receipts
    WHERE application_id = a.id AND kind = 'founder_reported' AND packet_version = p_version;
    IF FOUND AND v_reference = p_content THEN
      RETURN public.application_snapshot(a.id);
    END IF;
  ELSIF p_action = 'release' AND a.status = 'draft' AND a.packet_version = p_version THEN
    RETURN public.application_snapshot(a.id);
  END IF;

  IF a.packet_version IS DISTINCT FROM p_version THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'The packet changed. Reopen the application and review the latest version.';
  END IF;

  IF p_action = 'approve' AND a.status IN ('draft', 'founder_action_required') THEN
    v_version := a.packet_version + 1;

    PERFORM public.assert_application_destination_active(a.opportunity_slug);
    IF public.reserve_application_credit(a.startup_id, a.id) THEN
      INSERT INTO public.application_audit_events(application_id, event, actor_id, packet_version)
      VALUES (a.id, 'credit_reserved', p_owner, v_version);
    END IF;

    INSERT INTO public.application_packets(application_id, version, request_id, body, destination_url)
    VALUES (a.id, v_version, p_request_id, p_content, a.destination_url);
    UPDATE public.funding_applications SET status = 'founder_action_required', packet_version = v_version, updated_at = now()
    WHERE id = a.id;
    v_event := 'packet_approved';
  ELSIF p_action = 'report' AND a.status = 'founder_action_required' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.application_packets
      WHERE application_id = a.id AND version = p_version AND destination_url = a.destination_url
    ) OR NOT EXISTS (
      SELECT 1 FROM public.application_credit_entitlements
      WHERE startup_id = a.startup_id AND application_id = a.id AND consumed_at IS NULL
    ) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'An approved packet and a reserved filing are required.';
    END IF;
    INSERT INTO public.application_delivery_receipts(application_id, packet_version, kind, reference)
    VALUES (a.id, p_version, 'founder_reported', p_content);
    UPDATE public.funding_applications SET status = 'founder_reported', updated_at = now() WHERE id = a.id;
    v_event := 'founder_reported';
  ELSIF p_action = 'rebind' AND a.status IN ('draft', 'founder_action_required') THEN
    IF a.destination_url = p_destination THEN
      RETURN public.application_snapshot(a.id);
    END IF;
    PERFORM public.assert_application_destination_active(a.opportunity_slug);
    DELETE FROM public.application_credit_entitlements
    WHERE startup_id = a.startup_id AND application_id = a.id AND consumed_at IS NULL;
    IF FOUND THEN
      INSERT INTO public.application_audit_events(application_id, event, actor_id, packet_version)
      VALUES (a.id, 'credit_released', p_owner, p_version);
    END IF;
    UPDATE public.funding_applications SET destination_url = p_destination, status = 'draft', updated_at = now()
    WHERE id = a.id;
    v_event := 'destination_rebound';
  ELSIF p_action = 'release' AND a.status = 'founder_action_required' THEN
    DELETE FROM public.application_credit_entitlements WHERE startup_id = a.startup_id AND application_id = a.id AND consumed_at IS NULL;
    UPDATE public.funding_applications SET status = 'draft', updated_at = now() WHERE id = a.id;
    v_event := 'credit_released';
  ELSE
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'This action is unavailable in the current application state.';
  END IF;

  INSERT INTO public.application_audit_events(application_id, event, actor_id, packet_version)
  VALUES (a.id, v_event, p_owner, COALESCE(v_version, p_version));
  RETURN public.application_snapshot(a.id);
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: fundme_email_jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_email_jobs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner text NOT NULL,
    kind text NOT NULL,
    event_key text NOT NULL,
    consent uuid,
    state text DEFAULT 'queued'::text NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    lease uuid,
    lease_until timestamp with time zone,
    available_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    provider_id text,
    email_hash text,
    failure text,
    CONSTRAINT fundme_email_jobs_check CHECK (((kind = ANY (ARRAY['new_opportunity'::text, 'deadline'::text, 'newsletter'::text])) = (consent IS NOT NULL))),
    CONSTRAINT fundme_email_jobs_event_key_check CHECK (((char_length(event_key) >= 1) AND (char_length(event_key) <= 180))),
    CONSTRAINT fundme_email_jobs_kind_check CHECK ((kind = ANY (ARRAY['new_opportunity'::text, 'deadline'::text, 'newsletter'::text, 'welcome'::text, 'receipt'::text, 'payment_receipt'::text, 'renewal'::text, 'payment_failed'::text, 'cancellation'::text, 'low_credit'::text]))),
    CONSTRAINT fundme_email_jobs_state_check CHECK ((state = ANY (ARRAY['queued'::text, 'leased'::text, 'dispatching'::text, 'sent'::text, 'skipped'::text, 'unknown'::text, 'dead'::text])))
);


--
-- Name: claim_fundme_email_jobs(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.claim_fundme_email_jobs(p_limit integer) RETURNS SETOF public.fundme_email_jobs
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: confirm_application_startup(text, jsonb, uuid, uuid, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.confirm_application_startup(p_owner text, p_profile jsonb, p_expected_revision uuid, p_assessment_id uuid, p_same_venture boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  s public.startup_profiles%ROWTYPE;
  v_assessment_evidence jsonb;
  v_assessment_session jsonb;
  v_profile jsonb;
BEGIN
  IF jsonb_typeof(p_profile) IS DISTINCT FROM 'object' THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Confirm the startup profile before saving.';
  END IF;
  IF p_same_venture IS DISTINCT FROM true THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Confirm this is the same venture before saving.';
  END IF;

  SELECT * INTO s FROM public.startup_profiles WHERE clerk_user_id = p_owner FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Save your free assessment before confirming your startup.';
  END IF;

  IF (s.confirmed_application_profile->>'revision')::uuid IS DISTINCT FROM p_expected_revision THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Your startup profile changed. Reload it before saving.';
  END IF;

  IF p_assessment_id IS NOT NULL THEN
    SELECT raw_session INTO v_assessment_session FROM public.assessments
    WHERE id = p_assessment_id AND clerk_user_id = p_owner;
    IF NOT FOUND THEN
      RAISE SQLSTATE 'PT404' USING MESSAGE = 'Saved assessment not found.';
    END IF;

    IF (s.confirmed_application_profile->>'assessmentId')::uuid = p_assessment_id THEN
      v_assessment_evidence := s.confirmed_assessment_evidence;
    ELSE
      SELECT jsonb_object_agg(key, left(value #>> '{}', 1500)) INTO v_assessment_evidence
      FROM jsonb_each(jsonb_build_object(
        'description', v_assessment_session #> '{input,description}',
        'traction', v_assessment_session #> '{answers,traction,text}',
        'founderFit', v_assessment_session #> '{answers,founder-fit,text}',
        'differentiation', v_assessment_session #> '{answers,differentiation,text}',
        'fundingOutcome', v_assessment_session #> '{answers,funding-outcome,text}'
      ))
      WHERE jsonb_typeof(value) = 'string';
    END IF;
  END IF;

  v_profile := p_profile || jsonb_build_object(
    'revision', gen_random_uuid(), 'assessmentId', p_assessment_id, 'confirmedAt', now()
  );
  UPDATE public.startup_profiles SET confirmed_application_profile = v_profile,
    confirmed_assessment_evidence = v_assessment_evidence, updated_at = now() WHERE id = s.id;

  RETURN v_profile;
END;
$$;


--
-- Name: create_catalog_funding_application(text, text, text, text, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_catalog_funding_application(p_owner text, p_opportunity text, p_name text, p_workflow text, p_destination text, p_catalog_version uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  PERFORM public.assert_current_fundme_opportunity(p_opportunity, p_destination, p_catalog_version);
  RETURN public.create_funding_application(p_owner, p_opportunity, p_name, p_workflow, p_destination);
END;
$$;


--
-- Name: create_funding_application(text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_funding_application(p_owner text, p_opportunity text, p_name text, p_workflow text, p_destination text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_startup uuid;
  v_id uuid;
BEGIN
  SELECT id INTO v_startup FROM public.startup_profiles WHERE clerk_user_id = p_owner;
  IF NOT FOUND THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Save a startup profile before starting an application.';
  END IF;

  SELECT id INTO v_id FROM public.funding_applications WHERE startup_id = v_startup AND opportunity_slug = p_opportunity;
  IF FOUND THEN RETURN public.application_snapshot(v_id); END IF;

  INSERT INTO public.funding_applications (startup_id, opportunity_slug, opportunity_name, workflow_slug, destination_url)
  VALUES (v_startup, p_opportunity, p_name, p_workflow, p_destination)
  ON CONFLICT (startup_id, opportunity_slug) DO NOTHING
  RETURNING id INTO v_id;

  IF FOUND THEN
    INSERT INTO public.application_audit_events(application_id, event, actor_id) VALUES (v_id, 'created', p_owner);
  ELSE
    SELECT id INTO v_id FROM public.funding_applications WHERE startup_id = v_startup AND opportunity_slug = p_opportunity;
  END IF;
  RETURN public.application_snapshot(v_id);
END;
$$;


--
-- Name: finish_fundme_assessment_email(uuid, uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.finish_fundme_assessment_email(p_id uuid, p_dispatch uuid, p_outcome text, p_provider text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: fundme_refund_subscription(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fundme_refund_subscription(p_account text, p_payment text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT to_jsonb(i) FROM public.fundme_subscription_intents i WHERE i.account_id = p_account AND
    (i.id = (SELECT subscription_id FROM public.fundme_subscription_payments WHERE payment_id = p_payment)
    OR i.id = (SELECT subscription_id FROM public.application_credit_grants WHERE payment_id = p_payment));
$$;


--
-- Name: get_funding_application(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_funding_application(p_owner text, p_opportunity text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT public.application_snapshot(a.id)
  FROM public.funding_applications a
  JOIN public.startup_profiles s ON s.id = a.startup_id
  WHERE s.clerk_user_id = p_owner AND a.opportunity_slug = p_opportunity;
$$;


--
-- Name: get_funding_application_by_id(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_funding_application_by_id(p_owner text, p_application_id uuid) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT public.application_snapshot(a.id)
  FROM public.funding_applications a
  JOIN public.startup_profiles s ON s.id = a.startup_id
  WHERE s.clerk_user_id = p_owner AND a.id = p_application_id;
$$;


--
-- Name: get_fundme_subscription(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_fundme_subscription(p_owner text, p_provider text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT to_jsonb(i) FROM public.fundme_subscription_intents i
  JOIN public.startup_profiles s ON s.id = i.startup_id
  WHERE (p_owner IS NOT NULL AND s.clerk_user_id = p_owner AND (p_provider IS NULL OR i.provider_id = p_provider))
    OR (p_owner IS NULL AND i.provider_id = p_provider)
  ORDER BY i.created_at DESC LIMIT 1;
$$;


--
-- Name: get_fundme_topup(text, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_fundme_topup(p_owner text, p_intent uuid, p_order text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT to_jsonb(t) FROM public.fundme_topup_intents t JOIN public.startup_profiles s ON s.id = t.startup_id
  WHERE (p_owner IS NOT NULL AND s.clerk_user_id = p_owner AND t.id = p_intent)
    OR (p_owner IS NULL AND t.provider_id = p_order);
$$;


--
-- Name: get_public_share_report(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_public_share_report(p_share_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_row record;
  v_result jsonb;
BEGIN
  IF p_share_token IS NULL OR trim(p_share_token) = '' THEN
    RETURN NULL;
  END IF;

  SELECT
    share_token,
    startup_name,
    readiness_score,
    verdict,
    concise_verdict,
    confidence,
    evidence_coverage,
    strongest_dimension,
    weakest_dimension,
    traction_state,
    dimensions,
    actions,
    created_at,
    clerk_user_id,
    claim_token
  INTO v_row
  FROM public.assessments
  WHERE share_token = p_share_token;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  UPDATE public.assessments
  SET share_views = COALESCE(share_views, 0) + 1
  WHERE share_token = p_share_token;

  v_result := jsonb_build_object(
    'shareToken', v_row.share_token,
    'startupName', COALESCE(v_row.startup_name, 'Startup'),
    'readinessScore', v_row.readiness_score,
    'verdict', v_row.verdict,
    'conciseVerdict', COALESCE(v_row.concise_verdict, v_row.verdict),
    'confidence', v_row.confidence,
    'evidenceCoverage', v_row.evidence_coverage,
    'strongestDimension', v_row.strongest_dimension,
    'weakestDimension', v_row.weakest_dimension,
    'tractionState', COALESCE(v_row.traction_state, 'unverified'),
    'dimensions', COALESCE(v_row.dimensions, '[]'::jsonb),
    'publicActions', COALESCE(v_row.actions, '[]'::jsonb),
    'generatedAt', v_row.created_at
  );

  RETURN v_result;
END;
$$;


--
-- Name: guard_new_application_destination(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_new_application_destination() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  PERFORM public.assert_application_destination_active(NEW.opportunity_slug);
  RETURN NEW;
END;
$$;


--
-- Name: lease_fundme_cancellation(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.lease_fundme_cancellation(p_intent uuid, p_attempt uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  UPDATE public.fundme_subscription_intents
    SET cancel_dispatch_state = 'leased', cancel_dispatch_id = p_attempt, cancel_dispatch_until = clock_timestamp() + interval '30 seconds'
  WHERE id = p_intent AND cancel_requested_at IS NOT NULL AND NOT cancel_scheduled
    AND status NOT IN ('cancelled', 'completed', 'expired')
    AND (cancel_dispatch_state IN ('ready', 'rejected')
      OR (cancel_dispatch_state = 'leased' AND cancel_dispatch_until <= clock_timestamp()));
  RETURN FOUND;
END;
$$;


--
-- Name: list_application_operator_queue(text, timestamp with time zone, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.list_application_operator_queue(p_actor text, p_after_at timestamp with time zone, p_after_id uuid) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(work) ORDER BY work.updated_at, work.id), '[]'::jsonb) FROM (
    SELECT a.id, a.startup_id, a.opportunity_name, a.opportunity_slug, a.updated_at, a.packet_version, a.status,
      COALESCE(q.state, 'review') AS review_state, q.lease_until,
      CASE WHEN q.lease_until > now() AND q.lease_actor = p_actor THEN q.lease_id END AS lease_id,
      CASE WHEN q.lease_until > now() AND q.lease_actor = p_actor THEN r.reference END AS reported_reference,
      CASE WHEN q.lease_until > now() AND q.lease_actor = p_actor THEN p.destination_url END AS destination_url
    FROM public.funding_applications a
    LEFT JOIN public.application_operator_queue q ON q.application_id = a.id
    JOIN public.application_delivery_receipts r ON r.application_id = a.id AND r.kind = 'founder_reported'
    JOIN public.application_packets p ON p.application_id = a.id AND p.version = a.packet_version
    WHERE a.status = 'founder_reported'
      AND ((p_after_at IS NULL AND p_after_id IS NULL) OR (a.updated_at, a.id) > (p_after_at, p_after_id))
    ORDER BY a.updated_at, a.id LIMIT 101
  ) work;
$$;


--
-- Name: list_funding_applications(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.list_funding_applications(p_owner text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT jsonb_build_object(
    'hasStartup', EXISTS (SELECT 1 FROM public.startup_profiles WHERE clerk_user_id = p_owner),
    'applications', COALESCE(jsonb_agg(public.application_snapshot(a.id) - 'packet_body' - 'packet_destination_url'
      - 'packet_profile_revision' - 'packet_profile_confirmed_at' - 'packet_has_assessment' - 'reported_reference' - 'verified_reference'
      ORDER BY a.updated_at DESC), '[]'::jsonb)
  )
  FROM public.funding_applications a
  JOIN public.startup_profiles s ON s.id = a.startup_id
  WHERE s.clerk_user_id = p_owner;
$$;


--
-- Name: list_fundme_cancellation_exceptions(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.list_fundme_cancellation_exceptions() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(work) ORDER BY work.requested_at), '[]'::jsonb) FROM (
    SELECT id AS intent_id, provider_id, cancel_requested_at AS requested_at, cancel_dispatch_id AS attempt_id,
      cancel_dispatch_until AS review_after
    FROM public.fundme_subscription_intents
    WHERE cancel_dispatch_state = 'unknown' AND NOT cancel_scheduled AND status NOT IN ('cancelled', 'completed', 'expired')
    ORDER BY cancel_requested_at LIMIT 100
  ) work;
$$;


--
-- Name: process_fundme_subscription_event(uuid, text, text, text, text, bigint, text, boolean, jsonb, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.process_fundme_subscription_event(p_intent uuid, p_account text, p_provider text, p_event_id text, p_event text, p_at bigint, p_status text DEFAULT NULL::text, p_cancel boolean DEFAULT NULL::boolean, p_charge jsonb DEFAULT NULL::jsonb, p_refund jsonb DEFAULT NULL::jsonb) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  i public.fundme_subscription_intents%ROWTYPE;
  v_payment text;
  v_invoice text;
  v_start timestamptz;
  v_end timestamptz;
BEGIN
  SELECT * INTO i FROM public.fundme_subscription_intents
    WHERE id = p_intent AND account_id = p_account AND provider_id = p_provider FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF p_event_id IS NOT NULL THEN
    INSERT INTO public.fundme_billing_events(account_id, event_id, event, provider_id)
    VALUES (p_account, p_event_id, p_event, p_provider) ON CONFLICT DO NOTHING;
    IF NOT FOUND THEN RETURN false; END IF;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(i.startup_id::text, 814));
  IF p_status IN ('created', 'authenticated', 'active', 'pending', 'halted', 'paused', 'resumed', 'cancelled', 'completed', 'expired')
    AND (p_at > i.status_at OR (p_at = i.status_at AND (p_cancel IS TRUE OR p_status IN ('cancelled', 'completed', 'expired'))))
    AND i.status NOT IN ('cancelled', 'completed', 'expired') THEN
    UPDATE public.fundme_subscription_intents SET status = p_status, status_at = p_at,
      cancel_scheduled = CASE WHEN p_status IN ('cancelled', 'completed', 'expired') THEN false ELSE cancel_scheduled END
    WHERE id = i.id;
  END IF;
  IF p_cancel IS TRUE THEN
    UPDATE public.fundme_subscription_intents SET cancel_scheduled = true WHERE id = i.id
      AND cancel_requested_at IS NOT NULL AND status NOT IN ('cancelled', 'completed', 'expired');
  END IF;

  IF p_charge IS NOT NULL THEN
    v_payment := p_charge->>'payment';
    v_invoice := p_charge->>'invoice';
    v_start := to_timestamp((p_charge->>'start')::bigint);
    v_end := to_timestamp((p_charge->>'end')::bigint);
    IF (p_charge->>'amount')::integer IS DISTINCT FROM i.amount OR p_charge->>'currency' IS DISTINCT FROM i.currency
      OR p_charge->>'plan' IS DISTINCT FROM i.plan_id OR v_start IS NULL OR v_end IS NULL OR v_start >= v_end
      OR v_payment IS NULL OR v_invoice IS NULL THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'Paid invoice does not match the FundMe subscription.';
    END IF;
    INSERT INTO public.application_credit_grants(startup_id, subscription_id, payment_id, invoice_id, starts_at, ends_at, credits)
    VALUES (i.startup_id, i.id, v_payment, v_invoice, v_start, v_end, i.allowance) ON CONFLICT DO NOTHING;
    IF EXISTS (SELECT 1 FROM public.application_credit_grants WHERE subscription_id = i.id AND payment_id = v_payment AND invoice_id = v_invoice) THEN
      INSERT INTO public.fundme_billing_refunds(account_id, refund_id, payment_id, amount)
      SELECT p_account, refunds.id, v_payment, refunds.amount
      FROM jsonb_to_recordset(COALESCE(p_charge->'refunds', '[]'::jsonb)) AS refunds(id text, amount integer)
      ON CONFLICT DO NOTHING;
    END IF;
    IF (SELECT sum(amount) FROM public.fundme_billing_refunds WHERE account_id = p_account AND payment_id = v_payment) >= i.amount THEN
      UPDATE public.application_credit_grants SET revoked_at = COALESCE(revoked_at, now())
      WHERE subscription_id = i.id AND payment_id = v_payment;
    END IF;
  END IF;

  IF p_refund IS NOT NULL THEN
    v_payment := p_refund->>'payment';
    IF NOT EXISTS (SELECT 1 FROM public.fundme_subscription_payments WHERE subscription_id = i.id AND payment_id = v_payment)
      AND NOT EXISTS (SELECT 1 FROM public.application_credit_grants WHERE subscription_id = i.id AND payment_id = v_payment) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'The FundMe invoice must be reconciled before its refund.';
    END IF;
    INSERT INTO public.fundme_billing_refunds(account_id, refund_id, payment_id, amount)
    VALUES (p_account, p_refund->>'id', v_payment, (p_refund->>'amount')::integer) ON CONFLICT DO NOTHING;
    IF (SELECT sum(amount) FROM public.fundme_billing_refunds WHERE account_id = p_account AND payment_id = v_payment) >= i.amount THEN
      UPDATE public.application_credit_grants SET revoked_at = COALESCE(revoked_at, now())
      WHERE subscription_id = i.id AND payment_id = v_payment;
    END IF;
  END IF;
  RETURN true;
END;
$$;


--
-- Name: process_fundme_topup_event(uuid, text, text, text, text, integer, text, jsonb, text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.process_fundme_topup_event(p_intent uuid, p_account text, p_order text, p_event_id text, p_payment text, p_amount integer, p_currency text, p_refunds jsonb DEFAULT '[]'::jsonb, p_refund_id text DEFAULT NULL::text, p_refund_amount integer DEFAULT NULL::integer) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE t public.fundme_topup_intents%ROWTYPE;
BEGIN
  SELECT * INTO t FROM public.fundme_topup_intents
    WHERE id = p_intent AND account_id = p_account AND provider_id = p_order FOR UPDATE;
  IF NOT FOUND OR t.amount IS DISTINCT FROM p_amount OR t.currency IS DISTINCT FROM p_currency THEN RETURN false; END IF;
  IF p_event_id IS NOT NULL THEN
    INSERT INTO public.fundme_billing_events(account_id, event_id, event, provider_id)
    VALUES (p_account, p_event_id, CASE WHEN p_refund_id IS NULL THEN 'order.paid' ELSE 'refund.processed' END, p_order)
    ON CONFLICT DO NOTHING;
    IF NOT FOUND THEN RETURN false; END IF;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(t.startup_id::text, 814));
  IF p_refund_id IS NOT NULL THEN
    INSERT INTO public.fundme_billing_refunds(account_id, refund_id, payment_id, amount)
    VALUES (p_account, p_refund_id, p_payment, p_refund_amount) ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.application_credit_grants(startup_id, topup_id, payment_id, credits)
    VALUES (t.startup_id, t.id, p_payment, t.credits) ON CONFLICT DO NOTHING;
    IF EXISTS (SELECT 1 FROM public.application_credit_grants WHERE topup_id = t.id AND payment_id = p_payment) THEN
      INSERT INTO public.fundme_billing_refunds(account_id, refund_id, payment_id, amount)
      SELECT p_account, refunds.id, p_payment, refunds.amount FROM jsonb_to_recordset(p_refunds) AS refunds(id text, amount integer)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  IF (SELECT sum(amount) FROM public.fundme_billing_refunds
      WHERE account_id = p_account AND payment_id = p_payment) >= t.amount THEN
    UPDATE public.application_credit_grants SET revoked_at = COALESCE(revoked_at, now())
    WHERE topup_id = t.id AND payment_id = p_payment;
  END IF;
  RETURN true;
END;
$$;


--
-- Name: publish_fundme_opportunity(text, uuid, text, uuid, jsonb, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.publish_fundme_opportunity(p_actor text, p_request uuid, p_slug text, p_expected uuid, p_record jsonb, p_evidence jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
DECLARE
  c public.fundme_opportunity_cycles%ROWTYPE;
  a public.fundme_opportunity_audit%ROWTYPE;
  v_version uuid;
  v_now timestamptz := clock_timestamp();
  v_details jsonb := jsonb_build_object('expected', p_expected, 'record', p_record, 'evidence', p_evidence);
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_slug, 819));
  SELECT * INTO a FROM public.fundme_opportunity_audit WHERE request_id = p_request;
  IF FOUND THEN
    IF a.actor = p_actor AND a.slug = p_slug AND a.action = 'publish' AND a.details = v_details THEN
      RETURN jsonb_build_object('version', a.version);
    END IF;
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'This catalog request has already been used.';
  END IF;

  IF ((p_record->>'slug') IS DISTINCT FROM p_slug AND NOT EXISTS (
      SELECT 1 FROM public.fundme_opportunity_aliases WHERE alias = p_record->>'slug' AND slug = p_slug
    )) OR p_evidence->>'sourceUrl' IS DISTINCT FROM p_record->>'sourceUrl'
    OR (p_evidence->>'reviewedAt') IS DISTINCT FROM (p_record->>'checkedAt')
    OR NOT COALESCE((p_record->>'checkedAt')::timestamptz BETWEEN v_now - interval '30 days' AND v_now, false)
    OR NOT COALESCE(length(p_evidence->>'excerpt') BETWEEN 20 AND 4000, false)
    OR NOT COALESCE(length(p_evidence->>'programKey') BETWEEN 1 AND 120 AND p_evidence->>'programKey' ~ '^[a-z0-9]+(-[a-z0-9]+)*$', false)
    OR NOT COALESCE(length(p_evidence->>'cycleKey') BETWEEN 1 AND 120 AND p_evidence->>'cycleKey' ~ '^[a-z0-9]+(-[a-z0-9]+)*$', false)
    OR NOT COALESCE(p_record->>'sourceUrl' LIKE 'https://%', false)
    OR NOT COALESCE(p_record->'intake'->>'status' IN ('open', 'closed', 'unknown'), false)
    OR (p_record->'intake'->>'status' = 'open' AND NOT COALESCE(p_record->'intake'->>'url' LIKE 'https://%', false))
  THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Publish requires dated official program and cycle evidence.';
  END IF;

  SELECT * INTO c FROM public.fundme_opportunity_cycles WHERE slug = p_slug;
  IF FOUND THEN
    IF c.program_key IS DISTINCT FROM p_evidence->>'programKey' OR c.cycle_key IS DISTINCT FROM p_evidence->>'cycleKey'
      OR c.active_version IS DISTINCT FROM p_expected OR p_record->>'slug' IS DISTINCT FROM (
        SELECT record->>'slug' FROM public.fundme_opportunity_versions WHERE id = c.active_version
      ) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'The catalog cycle changed. Reload it before publishing.';
    END IF;
    IF (p_record->>'checkedAt')::timestamptz < (
      SELECT (record->>'checkedAt')::timestamptz
      FROM public.fundme_opportunity_versions WHERE id = c.active_version
    ) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'Use evidence reviewed at or after the previous version.';
    END IF;
    IF c.stale AND EXISTS (
      SELECT 1 FROM public.fundme_opportunity_audit
      WHERE slug = p_slug AND version = c.active_version AND action = 'recheck' AND details->>'ok' = 'false'
        AND recorded_at > (p_record->>'checkedAt')::timestamptz
    ) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'Review the official evidence again after the failed source check.';
    END IF;
  ELSE
    PERFORM pg_advisory_xact_lock(hashtextextended(p_evidence->>'programKey', 820));
    IF p_expected IS NOT NULL OR EXISTS (SELECT 1 FROM public.fundme_opportunity_aliases WHERE alias = p_slug)
      OR EXISTS (SELECT 1 FROM public.fundme_opportunity_aliases WHERE alias = p_evidence->>'programKey')
    THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'Use the existing canonical program or cycle identifier.';
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.fundme_opportunity_cycles prior
      JOIN public.fundme_opportunity_versions v ON v.id = prior.active_version
      WHERE prior.program_key = p_evidence->>'programKey'
        AND lower(btrim(v.evidence->>'excerpt')) = lower(btrim(p_evidence->>'excerpt'))
    ) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'Use official evidence that identifies this separate application cycle.';
    END IF;
    INSERT INTO public.fundme_opportunity_cycles(slug, program_key, cycle_key, first_published_at)
    VALUES (p_slug, p_evidence->>'programKey', p_evidence->>'cycleKey', v_now);
  END IF;

  INSERT INTO public.fundme_opportunity_versions(slug, prior_version, record, evidence)
  VALUES (p_slug, p_expected, p_record, p_evidence) RETURNING id INTO v_version;
  UPDATE public.fundme_opportunity_cycles SET active_version = v_version, stale = false WHERE slug = p_slug;
  INSERT INTO public.fundme_opportunity_audit(request_id, actor, slug, action, version, details)
  VALUES (p_request, p_actor, p_slug, 'publish', v_version, v_details);
  RETURN jsonb_build_object('version', v_version);
EXCEPTION WHEN unique_violation THEN
  RAISE SQLSTATE 'PT409' USING MESSAGE = 'This program cycle or catalog request already exists.';
END;
$_$;


--
-- Name: queue_fundme_email_updates(text, timestamp with time zone, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.queue_fundme_email_updates(p_owner text, p_preferences_at timestamp with time zone, p_jobs jsonb) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: read_fundme_opportunity_catalog(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.read_fundme_opportunity_catalog() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT COALESCE(jsonb_agg(v.record || jsonb_build_object(
     'catalogVersion', v.id, 'catalogProgramKey', c.program_key,
    'catalogSeed', COALESCE(v.evidence->>'origin' = 'reviewed-inventory', false),
    'stale', c.stale, 'firstPublishedAt', c.first_published_at
  ) ORDER BY c.first_published_at, c.slug), '[]'::jsonb)
  FROM public.fundme_opportunity_cycles c
  JOIN public.fundme_opportunity_versions v ON v.id = c.active_version;
$$;


--
-- Name: read_fundme_opportunity_history(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.read_fundme_opportunity_history(p_slug text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT jsonb_build_object(
    'programKey', c.program_key, 'cycleKey', c.cycle_key, 'version', c.active_version, 'stale', c.stale,
    'versions', (SELECT COALESCE(jsonb_agg(to_jsonb(v) ORDER BY published_at DESC, id), '[]'::jsonb)
      FROM (SELECT * FROM public.fundme_opportunity_versions WHERE slug = p_slug ORDER BY published_at DESC, id LIMIT 20) v),
    'audit', (SELECT COALESCE(jsonb_agg(to_jsonb(a) ORDER BY recorded_at DESC, request_id), '[]'::jsonb)
      FROM (SELECT * FROM public.fundme_opportunity_audit WHERE slug = p_slug ORDER BY recorded_at DESC, request_id LIMIT 20) a)
  ) FROM public.fundme_opportunity_cycles c WHERE c.slug = p_slug;
$$;


--
-- Name: rebind_catalog_funding_application(text, uuid, text, text, integer, uuid, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rebind_catalog_funding_application(p_owner text, p_application_id uuid, p_opportunity text, p_destination text, p_version integer, p_request_id uuid, p_content text, p_catalog_version uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  PERFORM public.assert_current_fundme_opportunity(p_opportunity, p_destination, p_catalog_version);
  RETURN public.change_funding_application_internal(
    p_owner, p_application_id, p_opportunity, p_destination, p_version, 'rebind', p_request_id, p_content
  );
END;
$$;


--
-- Name: recheck_fundme_opportunity(text, uuid, text, uuid, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.recheck_fundme_opportunity(p_actor text, p_request uuid, p_slug text, p_expected uuid, p_observation jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  a public.fundme_opportunity_audit%ROWTYPE;
  v_source text;
  v_ok boolean := COALESCE((p_observation->>'ok')::boolean, false);
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_slug, 819));
  SELECT * INTO a FROM public.fundme_opportunity_audit WHERE request_id = p_request;
  IF FOUND THEN
    IF a.actor = p_actor AND a.slug = p_slug AND a.action = 'recheck' AND a.version = p_expected THEN
      RETURN a.details;
    END IF;
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'This catalog request has already been used.';
  END IF;

  SELECT v.record->>'sourceUrl' INTO v_source
  FROM public.fundme_opportunity_cycles c JOIN public.fundme_opportunity_versions v ON v.id = c.active_version
  WHERE c.slug = p_slug AND c.active_version = p_expected;
  IF NOT FOUND OR v_source IS DISTINCT FROM p_observation->>'sourceUrl' THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'The catalog version changed during recheck. Reload it to continue.';
  END IF;

  -- Observations have no authority to change a published source, availability, or verification time.
  IF NOT v_ok THEN
    UPDATE public.fundme_opportunity_cycles SET stale = true WHERE slug = p_slug;
  END IF;
  INSERT INTO public.fundme_opportunity_audit(request_id, actor, slug, action, version, details)
  VALUES (p_request, p_actor, p_slug, 'recheck', p_expected, p_observation);
  RETURN p_observation;
EXCEPTION WHEN unique_violation THEN
  RAISE SQLSTATE 'PT409' USING MESSAGE = 'This catalog request has already been used.';
END;
$$;


--
-- Name: record_fundme_assessment_email_webhook(uuid, uuid, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.record_fundme_assessment_email_webhook(p_id uuid, p_dispatch uuid, p_email_hash text, p_event text, p_provider text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: record_fundme_email_webhook(uuid, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.record_fundme_email_webhook(p_id uuid, p_email_hash text, p_event text, p_provider text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: reject_fundme_subscription_checkout(text, uuid, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reject_fundme_subscription_checkout(p_owner text, p_intent uuid, p_http_status integer) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  UPDATE public.fundme_subscription_intents i
  SET status = 'checkout_rejected', checkout_rejection_status = p_http_status, checkout_rejected_at = clock_timestamp()
  FROM public.startup_profiles s
  WHERE i.startup_id = s.id AND s.clerk_user_id = p_owner AND i.id = p_intent
    AND i.status = 'checkout_pending' AND i.provider_id IS NULL AND p_http_status IN (400, 401, 403, 422);
  RETURN FOUND;
END;
$$;


--
-- Name: request_fundme_cancellation(text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.request_fundme_cancellation(p_owner text, p_intent uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  UPDATE public.fundme_subscription_intents i SET cancel_requested_at = clock_timestamp(), cancel_dispatch_state = 'ready'
  FROM public.startup_profiles s WHERE i.id = p_intent AND s.id = i.startup_id AND s.clerk_user_id = p_owner
    AND i.provider_id IS NOT NULL AND i.cancel_requested_at IS NULL AND NOT i.cancel_scheduled
    AND i.status NOT IN ('cancelled', 'completed', 'expired');
  RETURN FOUND;
END;
$$;


--
-- Name: reserve_application_credit(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reserve_application_credit(p_startup uuid, p_application uuid) RETURNS boolean
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
DECLARE v_grant uuid;
BEGIN
  -- Protect aggregate capacity against concurrent reservations, grants and revocation.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_startup::text, 814));
  IF EXISTS (SELECT 1 FROM public.application_credit_entitlements
    WHERE application_id = p_application AND consumed_at IS NULL) THEN
    RETURN false;
  END IF;
  IF EXISTS (SELECT 1 FROM public.application_credit_entitlements WHERE startup_id = p_startup AND grant_id IS NULL) THEN
    SELECT g.id INTO v_grant FROM public.application_credit_grants g
    WHERE g.startup_id = p_startup AND g.revoked_at IS NULL AND g.starts_at <= now()
      AND (g.ends_at IS NULL OR g.ends_at > now())
      AND g.credits > (SELECT count(*) FROM public.application_credit_entitlements r WHERE r.grant_id = g.id)
    ORDER BY g.ends_at NULLS LAST, g.id LIMIT 1;
    IF NOT FOUND THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'No tracked filing credit is available for this startup.';
    END IF;
  END IF;
  INSERT INTO public.application_credit_entitlements(startup_id, application_id, grant_id)
  VALUES (p_startup, p_application, v_grant);
  RETURN true;
END;
$$;


--
-- Name: retry_fundme_email_job(text, uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.retry_fundme_email_job(p_actor text, p_request uuid, p_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: rpc_claim_assessment(text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rpc_claim_assessment(p_clerk_user_id text, p_claim_token text, p_user_email text DEFAULT NULL::text, p_user_name text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_existing record;
  v_updated record;
BEGIN
  IF p_clerk_user_id IS NULL OR trim(p_clerk_user_id) = '' THEN
    RAISE EXCEPTION 'clerk_user_id is required';
  END IF;

  IF p_claim_token IS NULL OR trim(p_claim_token) = '' THEN
    RAISE EXCEPTION 'claim_token is required';
  END IF;

  SELECT * INTO v_existing
  FROM public.assessments
  WHERE claim_token = p_claim_token;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Assessment not found for the provided claim token.';
  END IF;

  -- BOLA / IDOR guard: Cannot claim another user's assessment
  IF v_existing.clerk_user_id IS NOT NULL AND v_existing.clerk_user_id != p_clerk_user_id THEN
    RAISE EXCEPTION 'This assessment has already been claimed by another account.';
  END IF;

  UPDATE public.assessments
  SET
    clerk_user_id = p_clerk_user_id,
    claim_status = 'claimed',
    claimed_at = now()
  WHERE id = v_existing.id
  RETURNING id, clerk_user_id, claim_status, claimed_at INTO v_updated;

  -- Upsert profiles
  INSERT INTO public.founder_profiles (clerk_user_id, email, name, updated_at)
  VALUES (p_clerk_user_id, p_user_email, COALESCE(p_user_name, v_existing.founder_name, 'Founder'), now())
  ON CONFLICT (clerk_user_id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, founder_profiles.email),
    name = COALESCE(EXCLUDED.name, founder_profiles.name),
    updated_at = now();

  INSERT INTO public.startup_profiles (clerk_user_id, startup_name, website_url, updated_at)
  VALUES (p_clerk_user_id, COALESCE(v_existing.startup_name, 'Your startup'), v_existing.website_url, now())
  ON CONFLICT (clerk_user_id) DO UPDATE SET
    startup_name = COALESCE(EXCLUDED.startup_name, startup_profiles.startup_name),
    website_url = COALESCE(EXCLUDED.website_url, startup_profiles.website_url),
    updated_at = now();

  RETURN jsonb_build_object(
    'success', true,
    'assessmentId', v_updated.id,
    'assessment', row_to_json(v_existing),
    'already_claimed', (v_existing.claim_status = 'claimed')
  );
END;
$$;


--
-- Name: rpc_create_or_get_share_token(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rpc_create_or_get_share_token(p_assessment_id uuid DEFAULT NULL::uuid, p_claim_token text DEFAULT NULL::text, p_clerk_user_id text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_row record;
  v_token text;
BEGIN
  IF p_assessment_id IS NOT NULL THEN
    SELECT id, claim_token, share_token, clerk_user_id, startup_name INTO v_row
    FROM public.assessments
    WHERE id = p_assessment_id;
  ELSIF p_claim_token IS NOT NULL THEN
    SELECT id, claim_token, share_token, clerk_user_id, startup_name INTO v_row
    FROM public.assessments
    WHERE claim_token = p_claim_token;
  ELSE
    RAISE EXCEPTION 'assessment_id or claim_token required';
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Assessment not found for sharing';
  END IF;

  -- CRITICAL SECURITY GUARD:
  -- If assessment is claimed by a user, ONLY that exact user can create a share token.
  IF v_row.clerk_user_id IS NOT NULL THEN
    IF p_clerk_user_id IS NULL OR v_row.clerk_user_id != p_clerk_user_id THEN
      RAISE EXCEPTION 'Access denied: only the assessment owner can create a public share link.';
    END IF;
  ELSE
    -- If unclaimed/pending, caller MUST supply matching claim_token
    IF p_claim_token IS NULL OR v_row.claim_token != p_claim_token THEN
      RAISE EXCEPTION 'Access denied: claim_token required to share an unclaimed assessment.';
    END IF;
  END IF;

  IF v_row.share_token IS NOT NULL THEN
    RETURN jsonb_build_object(
      'shareToken', v_row.share_token,
      'shareUrl', '/share/' || v_row.share_token,
      'referralCode', COALESCE(v_row.clerk_user_id, v_row.claim_token)
    );
  END IF;

  v_token := 'sh_' || encode(fundme_extensions.gen_random_bytes(12), 'hex');

  UPDATE public.assessments
  SET share_token = v_token, shared_at = now()
  WHERE id = v_row.id;

  RETURN jsonb_build_object(
    'shareToken', v_token,
    'shareUrl', '/share/' || v_token,
    'referralCode', COALESCE(v_row.clerk_user_id, v_row.claim_token)
  );
END;
$$;


--
-- Name: rpc_get_assessment_by_claim_token(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rpc_get_assessment_by_claim_token(p_claim_token text, p_clerk_user_id text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_row record;
BEGIN
  IF p_claim_token IS NULL OR trim(p_claim_token) = '' THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  SELECT * INTO v_row
  FROM public.assessments
  WHERE claim_token = p_claim_token;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  -- BOLA guard: If claimed by another user, deny access
  IF v_row.claim_status = 'claimed' AND (v_row.clerk_user_id IS NOT NULL AND (p_clerk_user_id IS NULL OR v_row.clerk_user_id != p_clerk_user_id)) THEN
    RAISE EXCEPTION 'Access denied: assessment belongs to another account.';
  END IF;

  RETURN jsonb_build_object(
    'found', true,
    'assessment', row_to_json(v_row)
  );
END;
$$;


--
-- Name: rpc_get_latest_assessment(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rpc_get_latest_assessment(p_clerk_user_id text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_assessment record;
  v_founder record;
  v_startup record;
BEGIN
  IF p_clerk_user_id IS NULL OR trim(p_clerk_user_id) = '' THEN
    RETURN jsonb_build_object('hasAssessment', false);
  END IF;

  SELECT * INTO v_assessment
  FROM public.assessments
  WHERE clerk_user_id = p_clerk_user_id
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('hasAssessment', false);
  END IF;

  SELECT * INTO v_founder
  FROM public.founder_profiles
  WHERE clerk_user_id = p_clerk_user_id;

  SELECT * INTO v_startup
  FROM public.startup_profiles
  WHERE clerk_user_id = p_clerk_user_id;

  RETURN jsonb_build_object(
    'hasAssessment', true,
    'assessment', row_to_json(v_assessment),
    'founder', row_to_json(v_founder),
    'startup', row_to_json(v_startup)
  );
END;
$$;


--
-- Name: rpc_get_referral_stats(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rpc_get_referral_stats(p_clerk_user_id text, p_origin text DEFAULT 'https://tryfundme.in'::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_count integer;
  v_rank integer;
  v_tier text;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.referrals
  WHERE (
    referrer_clerk_user_id = p_clerk_user_id
    OR referral_code = p_clerk_user_id
    OR (referral_code = 'PREVIEW-018ODZSB' AND p_clerk_user_id = 'user_3DcZtKTGh2XKNAm9X5wZ2CNlfHe')
  ) AND status = 'signed_up';

  v_count := COALESCE(v_count, 0);
  v_rank := GREATEST(1, 100 - (v_count * 15));

  IF v_count >= 3 THEN
    v_tier := 'Top 5% Early Access';
  ELSIF v_count >= 1 THEN
    v_tier := 'Priority Waitlist';
  ELSE
    v_tier := 'Standard Waitlist';
  END IF;

  RETURN jsonb_build_object(
    'referralCount', v_count,
    'priorityRank', v_rank,
    'priorityTier', v_tier
  );
END;
$$;


--
-- Name: rpc_record_referral_signup(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rpc_record_referral_signup(p_referral_code text, p_referred_clerk_user_id text, p_referred_claim_token text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_referrer_id text;
  v_existing record;
BEGIN
  IF p_referral_code IS NULL OR trim(p_referral_code) = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'No referral code');
  END IF;

  IF p_referred_claim_token IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.referrals
    WHERE referred_claim_token = p_referred_claim_token;
  END IF;

  IF FOUND THEN
    UPDATE public.referrals
    SET
      referred_clerk_user_id = p_referred_clerk_user_id,
      status = 'signed_up',
      signed_up_at = now(),
      updated_at = now()
    WHERE id = v_existing.id;
  ELSE
    SELECT clerk_user_id INTO v_referrer_id
    FROM public.assessments
    WHERE clerk_user_id IS NOT NULL AND (clerk_user_id = p_referral_code OR claim_token = p_referral_code)
    LIMIT 1;

    INSERT INTO public.referrals (
      referrer_clerk_user_id,
      referral_code,
      referred_claim_token,
      referred_clerk_user_id,
      status,
      signed_up_at
    ) VALUES (
      COALESCE(v_referrer_id, p_referral_code),
      p_referral_code,
      p_referred_claim_token,
      p_referred_clerk_user_id,
      'signed_up',
      now()
    );
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;


--
-- Name: rpc_save_assessment(text, text, text, text, text, jsonb, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rpc_save_assessment(p_claim_token text, p_clerk_user_id text, p_founder_name text, p_startup_name text, p_website_url text, p_report jsonb, p_raw_session jsonb DEFAULT NULL::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_existing record;
  v_id uuid;
BEGIN
  IF p_claim_token IS NULL OR trim(p_claim_token) = '' THEN
    RAISE EXCEPTION 'claim_token is required';
  END IF;

  SELECT id, clerk_user_id, claim_status INTO v_existing
  FROM public.assessments
  WHERE claim_token = p_claim_token;

  IF FOUND AND v_existing.clerk_user_id IS NOT NULL AND p_clerk_user_id IS NOT NULL AND v_existing.clerk_user_id != p_clerk_user_id THEN
    RAISE EXCEPTION 'This assessment has already been claimed by another account.';
  END IF;

  INSERT INTO public.assessments (
    claim_token,
    clerk_user_id,
    claim_status,
    founder_name,
    startup_name,
    website_url,
    readiness_score,
    verdict,
    concise_verdict,
    confidence,
    completion_state,
    evidence_coverage,
    strongest_dimension,
    weakest_dimension,
    traction_state,
    rubric_version,
    dimensions,
    evidence,
    findings,
    founder_review,
    startup_review,
    deck_review,
    actions,
    raw_session,
    claimed_at
  ) VALUES (
    p_claim_token,
    p_clerk_user_id,
    CASE WHEN p_clerk_user_id IS NOT NULL THEN 'claimed' ELSE 'pending' END,
    p_founder_name,
    p_startup_name,
    p_website_url,
    COALESCE((p_report->>'readinessScore')::int, 0),
    COALESCE(p_report->>'verdict', 'Pending Assessment'),
    p_report->>'conciseVerdict',
    COALESCE(p_report->>'confidence', 'low'),
    COALESCE(p_report->>'completionState', 'complete'),
    COALESCE((p_report->>'evidenceCoverage')::int, 0),
    p_report->>'strongestDimension',
    p_report->>'weakestDimension',
    p_report->>'tractionState',
    COALESCE(p_report->>'rubricVersion', 'fundme-demo-rubric@1'),
    COALESCE(p_report->'dimensions', '[]'::jsonb),
    COALESCE(p_report->'evidence', '[]'::jsonb),
    COALESCE(p_report->'findings', '[]'::jsonb),
    COALESCE(p_report->'founderReview', '{}'::jsonb),
    COALESCE(p_report->'startupReview', '{}'::jsonb),
    COALESCE(p_report->'deckReview', '{}'::jsonb),
    COALESCE(p_report->'actions', '[]'::jsonb),
    p_raw_session,
    CASE WHEN p_clerk_user_id IS NOT NULL THEN now() ELSE NULL END
  )
  ON CONFLICT (claim_token) DO UPDATE SET
    clerk_user_id = COALESCE(EXCLUDED.clerk_user_id, assessments.clerk_user_id),
    claim_status = CASE WHEN EXCLUDED.clerk_user_id IS NOT NULL THEN 'claimed' ELSE assessments.claim_status END,
    founder_name = COALESCE(EXCLUDED.founder_name, assessments.founder_name),
    startup_name = COALESCE(EXCLUDED.startup_name, assessments.startup_name),
    website_url = COALESCE(EXCLUDED.website_url, assessments.website_url),
    readiness_score = EXCLUDED.readiness_score,
    verdict = EXCLUDED.verdict,
    concise_verdict = EXCLUDED.concise_verdict,
    confidence = EXCLUDED.confidence,
    completion_state = EXCLUDED.completion_state,
    evidence_coverage = EXCLUDED.evidence_coverage,
    strongest_dimension = EXCLUDED.strongest_dimension,
    weakest_dimension = EXCLUDED.weakest_dimension,
    traction_state = EXCLUDED.traction_state,
    dimensions = EXCLUDED.dimensions,
    evidence = EXCLUDED.evidence,
    findings = EXCLUDED.findings,
    founder_review = EXCLUDED.founder_review,
    startup_review = EXCLUDED.startup_review,
    deck_review = EXCLUDED.deck_review,
    actions = EXCLUDED.actions,
    raw_session = COALESCE(EXCLUDED.raw_session, assessments.raw_session),
    claimed_at = CASE WHEN EXCLUDED.clerk_user_id IS NOT NULL AND assessments.claimed_at IS NULL THEN now() ELSE assessments.claimed_at END
  RETURNING id INTO v_id;

  IF p_clerk_user_id IS NOT NULL THEN
    INSERT INTO public.founder_profiles (clerk_user_id, name, updated_at)
    VALUES (p_clerk_user_id, p_founder_name, now())
    ON CONFLICT (clerk_user_id) DO UPDATE SET
      name = COALESCE(EXCLUDED.name, founder_profiles.name),
      updated_at = now();

    INSERT INTO public.startup_profiles (clerk_user_id, startup_name, website_url, updated_at)
    VALUES (p_clerk_user_id, p_startup_name, p_website_url, now())
    ON CONFLICT (clerk_user_id) DO UPDATE SET
      startup_name = COALESCE(EXCLUDED.startup_name, startup_profiles.startup_name),
      website_url = COALESCE(EXCLUDED.website_url, startup_profiles.website_url),
      updated_at = now();
  END IF;

  RETURN jsonb_build_object('id', v_id, 'claim_token', p_claim_token, 'ok', true);
END;
$$;


--
-- Name: run_application_operator_action(text, uuid, text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.run_application_operator_action(p_actor text, p_request uuid, p_operation text, p_details jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  a public.funding_applications%ROWTYPE;
  q public.application_operator_queue%ROWTYPE;
  v_prior public.application_operator_audit%ROWTYPE;
  v_startup uuid;
  v_grant uuid;
  v_delta integer;
  v_used integer;
  v_slug text;
BEGIN
  IF COALESCE(btrim(p_actor), '') = '' OR p_request IS NULL
    OR jsonb_typeof(p_details) IS DISTINCT FROM 'object'
    OR coalesce(char_length(btrim(p_details->>'reason')), 0) NOT BETWEEN 1 AND 500 THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'An operator, request ID and reason are required.';
  END IF;

  INSERT INTO public.application_operator_audit(request_id, actor, operation, details)
  VALUES (p_request, p_actor, p_operation, p_details) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN
    SELECT * INTO v_prior FROM public.application_operator_audit WHERE request_id = p_request;
    IF (v_prior.actor, v_prior.operation, v_prior.details) IS DISTINCT FROM (p_actor, p_operation, p_details) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'This operator request ID has already been used.';
    END IF;
    RETURN jsonb_build_object('requestId', p_request);
  END IF;

  IF p_operation = 'pause' THEN
    v_slug := p_details->>'slug';
    PERFORM pg_advisory_xact_lock(hashtextextended(v_slug, 815));
    INSERT INTO public.application_destination_pauses(slug, paused)
    VALUES (v_slug, (p_details->>'paused')::boolean)
    ON CONFLICT (slug) DO UPDATE SET paused = excluded.paused;
  ELSIF p_operation = 'retry_cancellation' THEN
    UPDATE public.fundme_subscription_intents SET cancel_dispatch_state = 'ready', cancel_dispatch_id = NULL, cancel_dispatch_until = NULL
    WHERE p_details->'confirmedNotAccepted' = 'true'::jsonb
      AND id = (p_details->>'intentId')::uuid AND cancel_dispatch_state = 'unknown'
      AND cancel_dispatch_id = (p_details->>'attemptId')::uuid AND cancel_dispatch_until <= clock_timestamp()
      AND NOT cancel_scheduled AND status NOT IN ('cancelled', 'completed', 'expired');
    IF NOT FOUND THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'This cancellation attempt is no longer eligible for operator retry.';
    END IF;
  ELSIF p_operation = 'adjust' THEN
    v_startup := (p_details->>'startupId')::uuid;
    v_delta := (p_details->>'delta')::integer;
    PERFORM pg_advisory_xact_lock(hashtextextended(v_startup::text, 814));
    IF v_delta BETWEEN 1 AND 1000 THEN
      INSERT INTO public.application_credit_grants(id, startup_id, credits) VALUES (p_request, v_startup, v_delta);
    ELSIF v_delta BETWEEN -1000 AND -1 THEN
      v_grant := (p_details->>'grantId')::uuid;
      SELECT count(*) INTO v_used FROM public.application_credit_entitlements WHERE grant_id = v_grant;
      UPDATE public.application_credit_grants SET
        credits = greatest(credits + v_delta, 1),
        revoked_at = CASE WHEN credits + v_delta = 0 THEN now() END
      WHERE id = v_grant AND startup_id = v_startup AND revoked_at IS NULL
        AND (ends_at IS NULL OR ends_at > now()) AND credits + v_delta >= v_used;
      IF NOT FOUND THEN
        RAISE SQLSTATE 'PT409' USING MESSAGE = 'Only available credits may be removed from this grant.';
      END IF;
    ELSE
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'A credit adjustment between -1000 and 1000 is required.';
    END IF;
  ELSE
    SELECT * INTO a FROM public.funding_applications WHERE id = (p_details->>'applicationId')::uuid FOR UPDATE;
    IF NOT FOUND OR a.status <> 'founder_reported' OR a.packet_version IS DISTINCT FROM (p_details->>'version')::integer THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'The current founder receipt must be available for review.';
    END IF;
    SELECT * INTO q FROM public.application_operator_queue WHERE application_id = a.id FOR UPDATE;
    IF p_operation = 'claim' THEN
      IF q.lease_until > now() THEN
        RAISE SQLSTATE 'PT409' USING MESSAGE = 'An operator already has the review lease.';
      END IF;
      INSERT INTO public.application_operator_queue(application_id, state, lease_id, lease_actor, lease_until)
      VALUES (a.id, 'review', p_request, p_actor, now() + interval '15 minutes')
      ON CONFLICT (application_id) DO UPDATE
        SET lease_id = excluded.lease_id, lease_actor = excluded.lease_actor, lease_until = excluded.lease_until;
    ELSE
      IF q.lease_actor IS DISTINCT FROM p_actor OR q.lease_until IS NULL OR q.lease_until <= now()
        OR q.lease_id IS DISTINCT FROM (p_details->>'leaseId')::uuid THEN
        RAISE SQLSTATE 'PT409' USING MESSAGE = 'Claim an active review lease before resolving the receipt.';
      END IF;
      IF p_operation = 'verify' THEN
        PERFORM public.verify_funding_application_receipt(p_actor, a.id, a.packet_version, p_details->>'reference');
      ELSIF p_operation = 'failed' THEN
        DELETE FROM public.application_credit_entitlements WHERE application_id = a.id AND consumed_at IS NULL;
        INSERT INTO public.application_audit_events(application_id, event, actor_id, packet_version)
        VALUES (a.id, 'credit_released', p_actor, a.packet_version);
        UPDATE public.funding_applications SET status = 'delivery_failed', updated_at = now() WHERE id = a.id;
      ELSIF p_operation NOT IN ('needs_action', 'requeue') THEN
        RAISE SQLSTATE 'PT409' USING MESSAGE = 'Unknown operator action.';
      END IF;
      UPDATE public.application_operator_queue SET
        state = CASE p_operation WHEN 'verify' THEN 'verified' WHEN 'requeue' THEN 'review' ELSE p_operation END,
        lease_id = NULL, lease_actor = NULL, lease_until = NULL
      WHERE application_id = a.id;
    END IF;
  END IF;
  RETURN jsonb_build_object('requestId', p_request);
END;
$$;


--
-- Name: save_fundme_email_preferences(text, text, text, integer, boolean, boolean, text, timestamp with time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.save_fundme_email_preferences(p_owner text, p_city text, p_niche text, p_days integer, p_alerts boolean, p_newsletter boolean, p_recipient_hash text, p_revision timestamp with time zone) RETURNS jsonb
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: track_fundme_subscription_payment(uuid, text, text, text, text, integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.track_fundme_subscription_payment(p_intent uuid, p_provider text, p_payment text, p_invoice text, p_plan text, p_amount integer, p_currency text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  INSERT INTO public.fundme_subscription_payments(payment_id, invoice_id, subscription_id)
  SELECT p_payment, p_invoice, id FROM public.fundme_subscription_intents
  WHERE id = p_intent AND provider_id = p_provider AND plan_id = p_plan AND amount = p_amount AND currency = p_currency
  ON CONFLICT DO NOTHING;
  RETURN EXISTS (SELECT 1 FROM public.fundme_subscription_payments
    WHERE payment_id = p_payment AND invoice_id = p_invoice AND subscription_id = p_intent);
END;
$$;


--
-- Name: transition_fundme_cancellation_attempt(uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.transition_fundme_cancellation_attempt(p_intent uuid, p_attempt uuid, p_next text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  UPDATE public.fundme_subscription_intents
    SET cancel_dispatch_state = p_next,
      cancel_dispatch_until = CASE WHEN p_next = 'unknown' THEN clock_timestamp() + interval '1 minute' END
  WHERE id = p_intent AND cancel_dispatch_id = p_attempt AND NOT cancel_scheduled
    AND status NOT IN ('cancelled', 'completed', 'expired')
    AND ((p_next = 'unknown' AND cancel_dispatch_state = 'leased' AND cancel_dispatch_until > clock_timestamp())
      OR (p_next = 'rejected' AND cancel_dispatch_state = 'unknown'));
  RETURN FOUND;
END;
$$;


--
-- Name: transition_fundme_email_job(uuid, uuid, text, text, text, text, timestamp with time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.transition_fundme_email_job(p_id uuid, p_lease uuid, p_state text, p_outcome text DEFAULT NULL::text, p_provider text DEFAULT NULL::text, p_email_hash text DEFAULT NULL::text, p_preferences_at timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: unsubscribe_fundme_email(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.unsubscribe_fundme_email(p_consent uuid, p_scope text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


--
-- Name: verify_funding_application_receipt(text, uuid, integer, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.verify_funding_application_receipt(p_operator text, p_application_id uuid, p_version integer, p_reference text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  a public.funding_applications%ROWTYPE;
BEGIN
  IF COALESCE(btrim(p_operator), '') = '' THEN
    RAISE SQLSTATE 'PT403' USING MESSAGE = 'A trusted operator identity is required.';
  END IF;

  SELECT * INTO a FROM public.funding_applications WHERE id = p_application_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE SQLSTATE 'PT404' USING MESSAGE = 'Application not found.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.application_delivery_receipts
    WHERE application_id = a.id AND kind = 'verified' AND packet_version = p_version AND reference = p_reference
  ) THEN
    RETURN public.application_snapshot(a.id) - 'packet_body' - 'reported_reference';
  END IF;

  IF a.status <> 'founder_reported' OR a.packet_version IS DISTINCT FROM p_version THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'A founder report for the current packet is required.';
  END IF;

  UPDATE public.application_credit_entitlements SET consumed_at = now()
  WHERE startup_id = a.startup_id AND application_id = a.id AND consumed_at IS NULL;
  IF NOT FOUND THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'A reserved filing is required.';
  END IF;
  INSERT INTO public.application_delivery_receipts(application_id, packet_version, kind, reference)
  VALUES (a.id, p_version, 'verified', p_reference);
  UPDATE public.funding_applications SET status = 'delivery_verified', updated_at = now() WHERE id = a.id;
  INSERT INTO public.application_audit_events(application_id, event, actor_id, packet_version)
  VALUES (a.id, 'delivery_verified', p_operator, p_version), (a.id, 'credit_consumed', p_operator, p_version);
  RETURN public.application_snapshot(a.id) - 'packet_body' - 'reported_reference';
END;
$$;


--
-- Name: analytics_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    event_name text NOT NULL,
    session_id text,
    clerk_user_id text,
    properties jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: application_audit_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.application_audit_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    application_id uuid NOT NULL,
    event text NOT NULL,
    actor_id text NOT NULL,
    packet_version integer,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT application_audit_events_event_check CHECK ((event = ANY (ARRAY['created'::text, 'packet_approved'::text, 'destination_rebound'::text, 'credit_reserved'::text, 'credit_released'::text, 'founder_reported'::text, 'delivery_verified'::text, 'credit_consumed'::text])))
);


--
-- Name: application_credit_entitlements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.application_credit_entitlements (
    startup_id uuid NOT NULL,
    application_id uuid NOT NULL,
    consumed_at timestamp with time zone,
    reserved_at timestamp with time zone DEFAULT now() NOT NULL,
    grant_id uuid
);


--
-- Name: application_credit_grants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.application_credit_grants (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    startup_id uuid NOT NULL,
    subscription_id uuid,
    topup_id uuid,
    payment_id text,
    invoice_id text,
    starts_at timestamp with time zone DEFAULT now() NOT NULL,
    ends_at timestamp with time zone,
    credits integer NOT NULL,
    revoked_at timestamp with time zone,
    CONSTRAINT application_credit_grants_check CHECK (((ends_at IS NULL) OR (ends_at > starts_at))),
    CONSTRAINT application_credit_grants_credits_check CHECK (((credits >= 1) AND (credits <= 1000)))
);


--
-- Name: application_delivery_receipts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.application_delivery_receipts (
    application_id uuid NOT NULL,
    packet_version integer NOT NULL,
    kind text NOT NULL,
    reference text NOT NULL,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT application_delivery_receipts_kind_check CHECK ((kind = ANY (ARRAY['founder_reported'::text, 'verified'::text]))),
    CONSTRAINT application_delivery_receipts_reference_check CHECK (((char_length(btrim(reference)) >= 1) AND (char_length(btrim(reference)) <= 500)))
);


--
-- Name: application_destination_pauses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.application_destination_pauses (
    slug text NOT NULL,
    paused boolean NOT NULL
);


--
-- Name: application_operator_audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.application_operator_audit (
    request_id uuid NOT NULL,
    actor text NOT NULL,
    operation text NOT NULL,
    details jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: application_operator_queue; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.application_operator_queue (
    application_id uuid NOT NULL,
    state text NOT NULL,
    lease_id uuid,
    lease_actor text,
    lease_until timestamp with time zone,
    CONSTRAINT application_operator_queue_state_check CHECK ((state = ANY (ARRAY['review'::text, 'needs_action'::text, 'failed'::text, 'verified'::text])))
);


--
-- Name: application_packets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.application_packets (
    application_id uuid NOT NULL,
    version integer NOT NULL,
    request_id uuid NOT NULL,
    body text NOT NULL,
    destination_url text NOT NULL,
    approved_at timestamp with time zone DEFAULT now() NOT NULL,
    profile_revision uuid,
    assessment_id uuid,
    profile_snapshot jsonb,
    catalog_version uuid,
    CONSTRAINT application_packet_lineage_complete CHECK ((((profile_revision IS NULL) AND (profile_snapshot IS NULL) AND (assessment_id IS NULL)) OR ((profile_revision IS NOT NULL) AND (profile_snapshot IS NOT NULL) AND (jsonb_typeof(profile_snapshot) = 'object'::text)))),
    CONSTRAINT application_packets_body_check CHECK (((char_length(btrim(body)) >= 1) AND (char_length(btrim(body)) <= 20000))),
    CONSTRAINT application_packets_version_check CHECK ((version > 0))
);


--
-- Name: assessments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.assessments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    clerk_user_id text,
    claim_token text NOT NULL,
    claim_status text DEFAULT 'pending'::text NOT NULL,
    founder_name text,
    startup_name text,
    website_url text,
    readiness_score integer NOT NULL,
    verdict text NOT NULL,
    concise_verdict text,
    confidence text NOT NULL,
    completion_state text NOT NULL,
    evidence_coverage integer NOT NULL,
    strongest_dimension text,
    weakest_dimension text,
    traction_state text,
    rubric_version text NOT NULL,
    dimensions jsonb DEFAULT '[]'::jsonb NOT NULL,
    evidence jsonb DEFAULT '[]'::jsonb NOT NULL,
    findings jsonb DEFAULT '[]'::jsonb NOT NULL,
    founder_review jsonb DEFAULT '{}'::jsonb NOT NULL,
    startup_review jsonb DEFAULT '{}'::jsonb NOT NULL,
    deck_review jsonb DEFAULT '{}'::jsonb NOT NULL,
    actions jsonb DEFAULT '[]'::jsonb NOT NULL,
    raw_session jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    claimed_at timestamp with time zone,
    share_token text,
    shared_at timestamp with time zone,
    share_views integer DEFAULT 0 NOT NULL,
    first_save_email_sent_at timestamp with time zone,
    first_save_email_provider_id text
);


--
-- Name: founder_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.founder_profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    clerk_user_id text NOT NULL,
    email text,
    name text,
    role text,
    linkedin_url text,
    profile_text text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: funding_applications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.funding_applications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    startup_id uuid NOT NULL,
    opportunity_slug text NOT NULL,
    opportunity_name text NOT NULL,
    workflow_slug text NOT NULL,
    destination_url text NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    packet_version integer DEFAULT 0 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT funding_applications_destination_url_check CHECK ((destination_url ~ '^https://[^/[:space:]]+(/[^[:space:]]*)?$'::text)),
    CONSTRAINT funding_applications_opportunity_slug_check CHECK ((opportunity_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text)),
    CONSTRAINT funding_applications_packet_version_check CHECK ((packet_version >= 0)),
    CONSTRAINT funding_applications_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'founder_action_required'::text, 'founder_reported'::text, 'delivery_verified'::text, 'delivery_failed'::text])))
);


--
-- Name: fundme_assessment_email_dispatches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_assessment_email_dispatches (
    assessment_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email_hash text NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    outcome text,
    CONSTRAINT fundme_assessment_email_dispatches_email_hash_check CHECK ((email_hash ~ '^[a-f0-9]{64}$'::text)),
    CONSTRAINT fundme_assessment_email_dispatches_outcome_check CHECK ((outcome = ANY (ARRAY['sent'::text, 'refused'::text, 'hard_bounce'::text, 'spam'::text])))
);


--
-- Name: fundme_billing_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_billing_events (
    account_id text NOT NULL,
    event_id text NOT NULL,
    event text NOT NULL,
    provider_id text NOT NULL,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: fundme_billing_refunds; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_billing_refunds (
    account_id text NOT NULL,
    refund_id text NOT NULL,
    payment_id text NOT NULL,
    amount integer NOT NULL,
    CONSTRAINT fundme_billing_refunds_amount_check CHECK ((amount > 0))
);


--
-- Name: fundme_email_operator_audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_email_operator_audit (
    request_id uuid NOT NULL,
    actor text NOT NULL,
    action text NOT NULL,
    job_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT fundme_email_operator_audit_action_check CHECK ((action = ANY (ARRAY['preview'::text, 'queue'::text, 'retry'::text]))),
    CONSTRAINT fundme_email_operator_audit_check CHECK (((action = 'retry'::text) = (job_id IS NOT NULL)))
);


--
-- Name: fundme_email_preferences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_email_preferences (
    owner text NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    niche text DEFAULT ''::text NOT NULL,
    deadline_days integer DEFAULT 7 NOT NULL,
    recipient_hash text,
    alerts_consent uuid,
    newsletter_consent uuid,
    scanned_on date,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT fundme_email_preferences_check CHECK (((recipient_hash IS NOT NULL) OR ((alerts_consent IS NULL) AND (newsletter_consent IS NULL)))),
    CONSTRAINT fundme_email_preferences_city_check CHECK ((char_length(city) <= 80)),
    CONSTRAINT fundme_email_preferences_deadline_days_check CHECK ((deadline_days = ANY (ARRAY[3, 7, 14, 30]))),
    CONSTRAINT fundme_email_preferences_niche_check CHECK ((char_length(niche) <= 40)),
    CONSTRAINT fundme_email_preferences_recipient_hash_check CHECK ((recipient_hash ~ '^[a-f0-9]{64}$'::text))
);


--
-- Name: fundme_email_suppression; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_email_suppression (
    email_hash text NOT NULL,
    reason text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT fundme_email_suppression_email_hash_check CHECK ((email_hash ~ '^[a-f0-9]{64}$'::text)),
    CONSTRAINT fundme_email_suppression_reason_check CHECK ((reason = ANY (ARRAY['hard_bounce'::text, 'complaint'::text])))
);


--
-- Name: fundme_opportunity_aliases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_opportunity_aliases (
    alias text NOT NULL,
    slug text NOT NULL
);


--
-- Name: fundme_opportunity_audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_opportunity_audit (
    request_id uuid NOT NULL,
    actor text NOT NULL,
    slug text NOT NULL,
    action text NOT NULL,
    version uuid NOT NULL,
    details jsonb NOT NULL,
    recorded_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT fundme_opportunity_audit_action_check CHECK ((action = ANY (ARRAY['publish'::text, 'recheck'::text])))
);


--
-- Name: fundme_opportunity_cycles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_opportunity_cycles (
    slug text NOT NULL,
    program_key text NOT NULL,
    cycle_key text NOT NULL,
    first_published_at timestamp with time zone NOT NULL,
    active_version uuid,
    stale boolean DEFAULT false NOT NULL,
    CONSTRAINT fundme_opportunity_cycles_slug_check CHECK (((length(slug) <= 120) AND (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text)))
);


--
-- Name: fundme_opportunity_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_opportunity_versions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    slug text NOT NULL,
    prior_version uuid,
    record jsonb NOT NULL,
    evidence jsonb NOT NULL,
    published_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);


--
-- Name: fundme_subscription_intents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_subscription_intents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    startup_id uuid NOT NULL,
    provider_id text,
    account_id text NOT NULL,
    plan_id text NOT NULL,
    amount integer NOT NULL,
    currency text NOT NULL,
    allowance integer NOT NULL,
    total_cycles integer NOT NULL,
    status text DEFAULT 'checkout_pending'::text NOT NULL,
    status_at bigint DEFAULT 0 NOT NULL,
    cancel_scheduled boolean DEFAULT false NOT NULL,
    cancel_requested_at timestamp with time zone,
    cancel_dispatch_state text,
    cancel_dispatch_id uuid,
    cancel_dispatch_until timestamp with time zone,
    cadence_period text NOT NULL,
    cadence_interval integer NOT NULL,
    terms text NOT NULL,
    expiry text NOT NULL,
    rollover text NOT NULL,
    grace_days integer NOT NULL,
    checkout_expires_at bigint NOT NULL,
    reconcile_after text,
    checkout_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    checkout_rejection_status integer,
    checkout_rejected_at timestamp with time zone,
    CONSTRAINT fundme_checkout_rejection_evidence CHECK ((((status = 'checkout_rejected'::text) AND (provider_id IS NULL) AND (checkout_rejected_at IS NOT NULL) AND (checkout_rejection_status IS NOT NULL) AND (checkout_rejection_status = ANY (ARRAY[400, 401, 403, 422]))) OR ((status <> 'checkout_rejected'::text) AND (checkout_rejected_at IS NULL) AND (checkout_rejection_status IS NULL)))),
    CONSTRAINT fundme_subscription_intents_allowance_check CHECK (((allowance >= 1) AND (allowance <= 1000))),
    CONSTRAINT fundme_subscription_intents_amount_check CHECK ((amount > 0)),
    CONSTRAINT fundme_subscription_intents_cadence_interval_check CHECK ((cadence_interval > 0)),
    CONSTRAINT fundme_subscription_intents_cadence_period_check CHECK ((cadence_period = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text, 'yearly'::text]))),
    CONSTRAINT fundme_subscription_intents_cancel_dispatch_state_check CHECK ((cancel_dispatch_state = ANY (ARRAY['ready'::text, 'leased'::text, 'unknown'::text, 'rejected'::text]))),
    CONSTRAINT fundme_subscription_intents_checkout_expires_at_check CHECK ((checkout_expires_at > 0)),
    CONSTRAINT fundme_subscription_intents_currency_check CHECK ((currency ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT fundme_subscription_intents_expiry_check CHECK ((expiry = 'cycle_end'::text)),
    CONSTRAINT fundme_subscription_intents_grace_days_check CHECK ((grace_days = 0)),
    CONSTRAINT fundme_subscription_intents_rollover_check CHECK ((rollover = 'none'::text)),
    CONSTRAINT fundme_subscription_intents_terms_check CHECK (((char_length(btrim(terms)) >= 1) AND (char_length(btrim(terms)) <= 2000))),
    CONSTRAINT fundme_subscription_intents_total_cycles_check CHECK (((total_cycles >= 1) AND (total_cycles <= 120)))
);


--
-- Name: fundme_subscription_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_subscription_payments (
    payment_id text NOT NULL,
    invoice_id text NOT NULL,
    subscription_id uuid NOT NULL
);


--
-- Name: fundme_topup_intents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fundme_topup_intents (
    id uuid NOT NULL,
    startup_id uuid NOT NULL,
    account_id text NOT NULL,
    provider_id text,
    amount integer NOT NULL,
    currency text NOT NULL,
    credits integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT fundme_topup_intents_amount_check CHECK ((amount > 0)),
    CONSTRAINT fundme_topup_intents_credits_check CHECK (((credits >= 1) AND (credits <= 1000))),
    CONSTRAINT fundme_topup_intents_currency_check CHECK ((currency ~ '^[A-Z]{3}$'::text))
);


--
-- Name: onboarding_submissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.onboarding_submissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    clerk_user_id text,
    full_name text,
    name text,
    role text,
    company_name text,
    company text,
    email text,
    website_url text,
    linkedin_url text,
    x_url text,
    startup_idea text,
    notes text,
    voice_transcript text,
    files_metadata jsonb DEFAULT '[]'::jsonb NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    source_route text DEFAULT '/onboarding'::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    phone_country_name text,
    phone_country_code text,
    phone_country_iso2 text,
    phone_number_raw text,
    phone_number_e164 text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: referrals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.referrals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    referrer_clerk_user_id text NOT NULL,
    referral_code text NOT NULL,
    referred_claim_token text,
    referred_clerk_user_id text,
    status text DEFAULT 'visited'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    signed_up_at timestamp with time zone
);


--
-- Name: startup_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.startup_profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    clerk_user_id text NOT NULL,
    startup_name text,
    website_url text,
    description text,
    stage text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    confirmed_application_profile jsonb,
    confirmed_assessment_evidence jsonb,
    CONSTRAINT startup_profiles_confirmed_application_profile_check CHECK (((confirmed_application_profile IS NULL) OR (jsonb_typeof(confirmed_application_profile) = 'object'::text)))
);


--
-- Name: analytics_events analytics_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_events
    ADD CONSTRAINT analytics_events_pkey PRIMARY KEY (id);


--
-- Name: application_audit_events application_audit_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_audit_events
    ADD CONSTRAINT application_audit_events_pkey PRIMARY KEY (id);


--
-- Name: application_credit_entitlements application_credit_entitlements_application_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_entitlements
    ADD CONSTRAINT application_credit_entitlements_application_id_key UNIQUE (application_id);


--
-- Name: application_credit_grants application_credit_grants_invoice_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_grants
    ADD CONSTRAINT application_credit_grants_invoice_id_key UNIQUE (invoice_id);


--
-- Name: application_credit_grants application_credit_grants_payment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_grants
    ADD CONSTRAINT application_credit_grants_payment_id_key UNIQUE (payment_id);


--
-- Name: application_credit_grants application_credit_grants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_grants
    ADD CONSTRAINT application_credit_grants_pkey PRIMARY KEY (id);


--
-- Name: application_credit_grants application_credit_grants_startup_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_grants
    ADD CONSTRAINT application_credit_grants_startup_id_id_key UNIQUE (startup_id, id);


--
-- Name: application_credit_grants application_credit_grants_subscription_id_starts_at_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_grants
    ADD CONSTRAINT application_credit_grants_subscription_id_starts_at_key UNIQUE (subscription_id, starts_at);


--
-- Name: application_credit_grants application_credit_grants_topup_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_grants
    ADD CONSTRAINT application_credit_grants_topup_id_key UNIQUE (topup_id);


--
-- Name: application_delivery_receipts application_delivery_receipts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_delivery_receipts
    ADD CONSTRAINT application_delivery_receipts_pkey PRIMARY KEY (application_id, kind);


--
-- Name: application_destination_pauses application_destination_pauses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_destination_pauses
    ADD CONSTRAINT application_destination_pauses_pkey PRIMARY KEY (slug);


--
-- Name: application_operator_audit application_operator_audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_operator_audit
    ADD CONSTRAINT application_operator_audit_pkey PRIMARY KEY (request_id);


--
-- Name: application_operator_queue application_operator_queue_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_operator_queue
    ADD CONSTRAINT application_operator_queue_pkey PRIMARY KEY (application_id);


--
-- Name: application_packets application_packets_application_id_request_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_packets
    ADD CONSTRAINT application_packets_application_id_request_id_key UNIQUE (application_id, request_id);


--
-- Name: application_packets application_packets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_packets
    ADD CONSTRAINT application_packets_pkey PRIMARY KEY (application_id, version);


--
-- Name: assessments assessments_claim_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessments
    ADD CONSTRAINT assessments_claim_token_key UNIQUE (claim_token);


--
-- Name: assessments assessments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessments
    ADD CONSTRAINT assessments_pkey PRIMARY KEY (id);


--
-- Name: assessments assessments_share_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessments
    ADD CONSTRAINT assessments_share_token_key UNIQUE (share_token);


--
-- Name: founder_profiles founder_profiles_clerk_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.founder_profiles
    ADD CONSTRAINT founder_profiles_clerk_user_id_key UNIQUE (clerk_user_id);


--
-- Name: founder_profiles founder_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.founder_profiles
    ADD CONSTRAINT founder_profiles_pkey PRIMARY KEY (id);


--
-- Name: funding_applications funding_applications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.funding_applications
    ADD CONSTRAINT funding_applications_pkey PRIMARY KEY (id);


--
-- Name: funding_applications funding_applications_startup_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.funding_applications
    ADD CONSTRAINT funding_applications_startup_id_id_key UNIQUE (startup_id, id);


--
-- Name: funding_applications funding_applications_startup_id_opportunity_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.funding_applications
    ADD CONSTRAINT funding_applications_startup_id_opportunity_slug_key UNIQUE (startup_id, opportunity_slug);


--
-- Name: fundme_assessment_email_dispatches fundme_assessment_email_dispatches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_assessment_email_dispatches
    ADD CONSTRAINT fundme_assessment_email_dispatches_pkey PRIMARY KEY (assessment_id);


--
-- Name: fundme_billing_events fundme_billing_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_billing_events
    ADD CONSTRAINT fundme_billing_events_pkey PRIMARY KEY (account_id, event_id);


--
-- Name: fundme_billing_refunds fundme_billing_refunds_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_billing_refunds
    ADD CONSTRAINT fundme_billing_refunds_pkey PRIMARY KEY (account_id, refund_id);


--
-- Name: fundme_email_jobs fundme_email_jobs_owner_kind_event_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_email_jobs
    ADD CONSTRAINT fundme_email_jobs_owner_kind_event_key_key UNIQUE (owner, kind, event_key);


--
-- Name: fundme_email_jobs fundme_email_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_email_jobs
    ADD CONSTRAINT fundme_email_jobs_pkey PRIMARY KEY (id);


--
-- Name: fundme_email_operator_audit fundme_email_operator_audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_email_operator_audit
    ADD CONSTRAINT fundme_email_operator_audit_pkey PRIMARY KEY (request_id);


--
-- Name: fundme_email_preferences fundme_email_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_email_preferences
    ADD CONSTRAINT fundme_email_preferences_pkey PRIMARY KEY (owner);


--
-- Name: fundme_email_suppression fundme_email_suppression_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_email_suppression
    ADD CONSTRAINT fundme_email_suppression_pkey PRIMARY KEY (email_hash);


--
-- Name: fundme_opportunity_aliases fundme_opportunity_aliases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_aliases
    ADD CONSTRAINT fundme_opportunity_aliases_pkey PRIMARY KEY (alias);


--
-- Name: fundme_opportunity_audit fundme_opportunity_audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_audit
    ADD CONSTRAINT fundme_opportunity_audit_pkey PRIMARY KEY (request_id);


--
-- Name: fundme_opportunity_cycles fundme_opportunity_cycles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_cycles
    ADD CONSTRAINT fundme_opportunity_cycles_pkey PRIMARY KEY (slug);


--
-- Name: fundme_opportunity_cycles fundme_opportunity_cycles_program_key_cycle_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_cycles
    ADD CONSTRAINT fundme_opportunity_cycles_program_key_cycle_key_key UNIQUE (program_key, cycle_key);


--
-- Name: fundme_opportunity_versions fundme_opportunity_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_versions
    ADD CONSTRAINT fundme_opportunity_versions_pkey PRIMARY KEY (id);


--
-- Name: fundme_opportunity_versions fundme_opportunity_versions_slug_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_versions
    ADD CONSTRAINT fundme_opportunity_versions_slug_id_key UNIQUE (slug, id);


--
-- Name: fundme_subscription_intents fundme_subscription_intents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_subscription_intents
    ADD CONSTRAINT fundme_subscription_intents_pkey PRIMARY KEY (id);


--
-- Name: fundme_subscription_intents fundme_subscription_intents_provider_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_subscription_intents
    ADD CONSTRAINT fundme_subscription_intents_provider_id_key UNIQUE (provider_id);


--
-- Name: fundme_subscription_intents fundme_subscription_intents_startup_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_subscription_intents
    ADD CONSTRAINT fundme_subscription_intents_startup_id_id_key UNIQUE (startup_id, id);


--
-- Name: fundme_subscription_payments fundme_subscription_payments_invoice_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_subscription_payments
    ADD CONSTRAINT fundme_subscription_payments_invoice_id_key UNIQUE (invoice_id);


--
-- Name: fundme_subscription_payments fundme_subscription_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_subscription_payments
    ADD CONSTRAINT fundme_subscription_payments_pkey PRIMARY KEY (payment_id);


--
-- Name: fundme_topup_intents fundme_topup_intents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_topup_intents
    ADD CONSTRAINT fundme_topup_intents_pkey PRIMARY KEY (id);


--
-- Name: fundme_topup_intents fundme_topup_intents_provider_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_topup_intents
    ADD CONSTRAINT fundme_topup_intents_provider_id_key UNIQUE (provider_id);


--
-- Name: fundme_topup_intents fundme_topup_intents_startup_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_topup_intents
    ADD CONSTRAINT fundme_topup_intents_startup_id_id_key UNIQUE (startup_id, id);


--
-- Name: onboarding_submissions onboarding_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.onboarding_submissions
    ADD CONSTRAINT onboarding_submissions_pkey PRIMARY KEY (id);


--
-- Name: referrals referrals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT referrals_pkey PRIMARY KEY (id);


--
-- Name: startup_profiles startup_profiles_clerk_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.startup_profiles
    ADD CONSTRAINT startup_profiles_clerk_user_id_key UNIQUE (clerk_user_id);


--
-- Name: startup_profiles startup_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.startup_profiles
    ADD CONSTRAINT startup_profiles_pkey PRIMARY KEY (id);


--
-- Name: application_grant_reservations; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX application_grant_reservations ON public.application_credit_entitlements USING btree (grant_id) WHERE (grant_id IS NOT NULL);


--
-- Name: application_lifetime_free_credit; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX application_lifetime_free_credit ON public.application_credit_entitlements USING btree (startup_id) WHERE (grant_id IS NULL);


--
-- Name: funding_applications_receipt_queue_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX funding_applications_receipt_queue_order ON public.funding_applications USING btree (updated_at, id) WHERE (status = 'founder_reported'::text);


--
-- Name: fundme_email_alert_consent; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX fundme_email_alert_consent ON public.fundme_email_preferences USING btree (alerts_consent) WHERE (alerts_consent IS NOT NULL);


--
-- Name: fundme_email_job_errors; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX fundme_email_job_errors ON public.fundme_email_jobs USING btree (created_at DESC, id) WHERE (state = ANY (ARRAY['dead'::text, 'unknown'::text]));


--
-- Name: fundme_email_job_leases; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX fundme_email_job_leases ON public.fundme_email_jobs USING btree (lease_until, id) WHERE (state = ANY (ARRAY['leased'::text, 'dispatching'::text]));


--
-- Name: fundme_email_job_queue; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX fundme_email_job_queue ON public.fundme_email_jobs USING btree (available_at, id) WHERE (state = 'queued'::text);


--
-- Name: fundme_email_newsletter_consent; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX fundme_email_newsletter_consent ON public.fundme_email_preferences USING btree (newsletter_consent) WHERE (newsletter_consent IS NOT NULL);


--
-- Name: fundme_email_preferences_scan; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX fundme_email_preferences_scan ON public.fundme_email_preferences USING btree (scanned_on NULLS FIRST, owner) WHERE ((alerts_consent IS NOT NULL) OR (newsletter_consent IS NOT NULL));


--
-- Name: fundme_opportunity_audit_history; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX fundme_opportunity_audit_history ON public.fundme_opportunity_audit USING btree (slug, recorded_at DESC);


--
-- Name: fundme_opportunity_version_history; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX fundme_opportunity_version_history ON public.fundme_opportunity_versions USING btree (slug, published_at DESC);


--
-- Name: fundme_subscription_open_intent; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX fundme_subscription_open_intent ON public.fundme_subscription_intents USING btree (startup_id) WHERE (status <> ALL (ARRAY['checkout_rejected'::text, 'cancelled'::text, 'completed'::text, 'expired'::text]));


--
-- Name: idx_analytics_events_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_analytics_events_created ON public.analytics_events USING btree (created_at DESC);


--
-- Name: idx_analytics_events_name; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_analytics_events_name ON public.analytics_events USING btree (event_name);


--
-- Name: idx_assessments_claim_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assessments_claim_token ON public.assessments USING btree (claim_token);


--
-- Name: idx_assessments_clerk_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assessments_clerk_user_id ON public.assessments USING btree (clerk_user_id);


--
-- Name: idx_assessments_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assessments_created_at ON public.assessments USING btree (created_at DESC);


--
-- Name: idx_assessments_share_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assessments_share_token ON public.assessments USING btree (share_token);


--
-- Name: idx_founder_profiles_clerk; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_founder_profiles_clerk ON public.founder_profiles USING btree (clerk_user_id);


--
-- Name: idx_onboarding_submissions_clerk; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_onboarding_submissions_clerk ON public.onboarding_submissions USING btree (clerk_user_id);


--
-- Name: idx_onboarding_submissions_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_onboarding_submissions_created_at ON public.onboarding_submissions USING btree (created_at DESC);


--
-- Name: idx_referrals_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_referrals_code ON public.referrals USING btree (referral_code);


--
-- Name: idx_referrals_referred_clerk; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_referrals_referred_clerk ON public.referrals USING btree (referred_clerk_user_id);


--
-- Name: idx_referrals_referrer_clerk; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_referrals_referrer_clerk ON public.referrals USING btree (referrer_clerk_user_id);


--
-- Name: idx_startup_profiles_clerk; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_startup_profiles_clerk ON public.startup_profiles USING btree (clerk_user_id);


--
-- Name: funding_applications enforce_new_application_destination; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER enforce_new_application_destination BEFORE INSERT ON public.funding_applications FOR EACH ROW EXECUTE FUNCTION public.guard_new_application_destination();


--
-- Name: application_credit_grants fundme_email_charge; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER fundme_email_charge AFTER INSERT ON public.application_credit_grants FOR EACH ROW EXECUTE FUNCTION public.capture_fundme_email_event();


--
-- Name: application_credit_entitlements fundme_email_low_credit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER fundme_email_low_credit AFTER UPDATE OF consumed_at ON public.application_credit_entitlements FOR EACH ROW EXECUTE FUNCTION public.capture_fundme_email_event();


--
-- Name: application_delivery_receipts fundme_email_receipt; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER fundme_email_receipt AFTER INSERT ON public.application_delivery_receipts FOR EACH ROW EXECUTE FUNCTION public.capture_fundme_email_event();


--
-- Name: fundme_subscription_intents fundme_email_subscription; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER fundme_email_subscription AFTER UPDATE OF status ON public.fundme_subscription_intents FOR EACH ROW EXECUTE FUNCTION public.capture_fundme_email_event();


--
-- Name: startup_profiles fundme_email_welcome; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER fundme_email_welcome AFTER INSERT ON public.startup_profiles FOR EACH ROW EXECUTE FUNCTION public.capture_fundme_email_event();


--
-- Name: application_audit_events application_audit_events_application_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_audit_events
    ADD CONSTRAINT application_audit_events_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.funding_applications(id);


--
-- Name: application_credit_entitlements application_credit_entitlements_startup_id_application_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_entitlements
    ADD CONSTRAINT application_credit_entitlements_startup_id_application_id_fkey FOREIGN KEY (startup_id, application_id) REFERENCES public.funding_applications(startup_id, id);


--
-- Name: application_credit_entitlements application_credit_entitlements_startup_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_entitlements
    ADD CONSTRAINT application_credit_entitlements_startup_id_fkey FOREIGN KEY (startup_id) REFERENCES public.startup_profiles(id);


--
-- Name: application_credit_entitlements application_credit_entitlements_startup_id_grant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_entitlements
    ADD CONSTRAINT application_credit_entitlements_startup_id_grant_id_fkey FOREIGN KEY (startup_id, grant_id) REFERENCES public.application_credit_grants(startup_id, id);


--
-- Name: application_credit_grants application_credit_grants_startup_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_grants
    ADD CONSTRAINT application_credit_grants_startup_id_fkey FOREIGN KEY (startup_id) REFERENCES public.startup_profiles(id);


--
-- Name: application_credit_grants application_credit_grants_startup_id_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_grants
    ADD CONSTRAINT application_credit_grants_startup_id_subscription_id_fkey FOREIGN KEY (startup_id, subscription_id) REFERENCES public.fundme_subscription_intents(startup_id, id);


--
-- Name: application_credit_grants application_credit_grants_startup_id_topup_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_credit_grants
    ADD CONSTRAINT application_credit_grants_startup_id_topup_id_fkey FOREIGN KEY (startup_id, topup_id) REFERENCES public.fundme_topup_intents(startup_id, id);


--
-- Name: application_delivery_receipts application_delivery_receipts_application_id_packet_versio_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_delivery_receipts
    ADD CONSTRAINT application_delivery_receipts_application_id_packet_versio_fkey FOREIGN KEY (application_id, packet_version) REFERENCES public.application_packets(application_id, version);


--
-- Name: application_operator_queue application_operator_queue_application_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_operator_queue
    ADD CONSTRAINT application_operator_queue_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.funding_applications(id);


--
-- Name: application_packets application_packets_application_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_packets
    ADD CONSTRAINT application_packets_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.funding_applications(id);


--
-- Name: application_packets application_packets_catalog_version_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_packets
    ADD CONSTRAINT application_packets_catalog_version_fkey FOREIGN KEY (catalog_version) REFERENCES public.fundme_opportunity_versions(id);


--
-- Name: funding_applications funding_applications_startup_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.funding_applications
    ADD CONSTRAINT funding_applications_startup_id_fkey FOREIGN KEY (startup_id) REFERENCES public.startup_profiles(id);


--
-- Name: fundme_assessment_email_dispatches fundme_assessment_email_dispatches_assessment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_assessment_email_dispatches
    ADD CONSTRAINT fundme_assessment_email_dispatches_assessment_id_fkey FOREIGN KEY (assessment_id) REFERENCES public.assessments(id) ON DELETE CASCADE;


--
-- Name: fundme_email_operator_audit fundme_email_operator_audit_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_email_operator_audit
    ADD CONSTRAINT fundme_email_operator_audit_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.fundme_email_jobs(id);


--
-- Name: fundme_opportunity_cycles fundme_opportunity_active_version; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_cycles
    ADD CONSTRAINT fundme_opportunity_active_version FOREIGN KEY (slug, active_version) REFERENCES public.fundme_opportunity_versions(slug, id);


--
-- Name: fundme_opportunity_aliases fundme_opportunity_aliases_slug_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_aliases
    ADD CONSTRAINT fundme_opportunity_aliases_slug_fkey FOREIGN KEY (slug) REFERENCES public.fundme_opportunity_cycles(slug);


--
-- Name: fundme_opportunity_audit fundme_opportunity_audit_slug_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_audit
    ADD CONSTRAINT fundme_opportunity_audit_slug_fkey FOREIGN KEY (slug) REFERENCES public.fundme_opportunity_cycles(slug);


--
-- Name: fundme_opportunity_audit fundme_opportunity_audit_version_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_audit
    ADD CONSTRAINT fundme_opportunity_audit_version_fkey FOREIGN KEY (version) REFERENCES public.fundme_opportunity_versions(id);


--
-- Name: fundme_opportunity_versions fundme_opportunity_versions_prior_version_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_versions
    ADD CONSTRAINT fundme_opportunity_versions_prior_version_fkey FOREIGN KEY (prior_version) REFERENCES public.fundme_opportunity_versions(id);


--
-- Name: fundme_opportunity_versions fundme_opportunity_versions_slug_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_opportunity_versions
    ADD CONSTRAINT fundme_opportunity_versions_slug_fkey FOREIGN KEY (slug) REFERENCES public.fundme_opportunity_cycles(slug);


--
-- Name: fundme_subscription_intents fundme_subscription_intents_startup_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_subscription_intents
    ADD CONSTRAINT fundme_subscription_intents_startup_id_fkey FOREIGN KEY (startup_id) REFERENCES public.startup_profiles(id);


--
-- Name: fundme_subscription_payments fundme_subscription_payments_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_subscription_payments
    ADD CONSTRAINT fundme_subscription_payments_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.fundme_subscription_intents(id);


--
-- Name: fundme_topup_intents fundme_topup_intents_startup_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fundme_topup_intents
    ADD CONSTRAINT fundme_topup_intents_startup_id_fkey FOREIGN KEY (startup_id) REFERENCES public.startup_profiles(id);


--
-- Name: analytics_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

--
-- Name: application_audit_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.application_audit_events ENABLE ROW LEVEL SECURITY;

--
-- Name: application_credit_entitlements; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.application_credit_entitlements ENABLE ROW LEVEL SECURITY;

--
-- Name: application_credit_grants; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.application_credit_grants ENABLE ROW LEVEL SECURITY;

--
-- Name: application_delivery_receipts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.application_delivery_receipts ENABLE ROW LEVEL SECURITY;

--
-- Name: application_destination_pauses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.application_destination_pauses ENABLE ROW LEVEL SECURITY;

--
-- Name: application_operator_audit; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.application_operator_audit ENABLE ROW LEVEL SECURITY;

--
-- Name: application_operator_queue; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.application_operator_queue ENABLE ROW LEVEL SECURITY;

--
-- Name: application_packets; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.application_packets ENABLE ROW LEVEL SECURITY;

--
-- Name: assessments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;

--
-- Name: founder_profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.founder_profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: funding_applications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.funding_applications ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_assessment_email_dispatches; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_assessment_email_dispatches ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_billing_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_billing_events ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_billing_refunds; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_billing_refunds ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_email_jobs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_email_jobs ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_email_operator_audit; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_email_operator_audit ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_email_preferences; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_email_preferences ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_email_suppression; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_email_suppression ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_opportunity_aliases; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_opportunity_aliases ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_opportunity_audit; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_opportunity_audit ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_opportunity_cycles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_opportunity_cycles ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_opportunity_versions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_opportunity_versions ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_subscription_intents; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_subscription_intents ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_subscription_payments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_subscription_payments ENABLE ROW LEVEL SECURITY;

--
-- Name: fundme_topup_intents; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fundme_topup_intents ENABLE ROW LEVEL SECURITY;

--
-- Name: onboarding_submissions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.onboarding_submissions ENABLE ROW LEVEL SECURITY;

--
-- Name: referrals; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

--
-- Name: startup_profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.startup_profiles ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--
