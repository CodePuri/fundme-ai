BEGIN;

CREATE TABLE public.fundme_subscription_intents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  startup_id uuid NOT NULL REFERENCES public.startup_profiles(id),
  provider_id text UNIQUE,
  account_id text NOT NULL,
  plan_id text NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  allowance integer NOT NULL CHECK (allowance BETWEEN 1 AND 1000),
  total_cycles integer NOT NULL CHECK (total_cycles BETWEEN 1 AND 120),
  status text NOT NULL DEFAULT 'checkout_pending',
  status_at bigint NOT NULL DEFAULT 0,
  cancel_scheduled boolean NOT NULL DEFAULT false,
  cancel_requested_at timestamptz,
  cancel_dispatch_state text CHECK (cancel_dispatch_state IN ('ready', 'leased', 'unknown', 'rejected')),
  cancel_dispatch_id uuid,
  cancel_dispatch_until timestamptz,
  cadence_period text NOT NULL CHECK (cadence_period IN ('daily', 'weekly', 'monthly', 'yearly')),
  cadence_interval integer NOT NULL CHECK (cadence_interval > 0),
  terms text NOT NULL CHECK (char_length(btrim(terms)) BETWEEN 1 AND 2000),
  expiry text NOT NULL CHECK (expiry = 'cycle_end'),
  rollover text NOT NULL CHECK (rollover = 'none'),
  grace_days integer NOT NULL CHECK (grace_days = 0),
  checkout_expires_at bigint NOT NULL CHECK (checkout_expires_at > 0),
  reconcile_after text,
  checkout_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (startup_id, id)
);
CREATE UNIQUE INDEX fundme_subscription_open_intent ON public.fundme_subscription_intents(startup_id)
  WHERE status NOT IN ('cancelled', 'completed', 'expired');

CREATE TABLE public.application_credit_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  startup_id uuid NOT NULL REFERENCES public.startup_profiles(id),
  subscription_id uuid,
  topup_id uuid UNIQUE,
  payment_id text UNIQUE,
  invoice_id text UNIQUE,
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  credits integer NOT NULL CHECK (credits BETWEEN 1 AND 1000),
  revoked_at timestamptz,
  UNIQUE (startup_id, id),
  UNIQUE (subscription_id, starts_at),
  FOREIGN KEY (startup_id, subscription_id) REFERENCES public.fundme_subscription_intents(startup_id, id),
  CHECK (ends_at IS NULL OR ends_at > starts_at)
);
ALTER TABLE public.application_credit_entitlements
  DROP CONSTRAINT application_credit_entitlements_pkey,
  ADD COLUMN grant_id uuid,
  ADD FOREIGN KEY (startup_id, grant_id) REFERENCES public.application_credit_grants(startup_id, id);
CREATE UNIQUE INDEX application_lifetime_free_credit ON public.application_credit_entitlements(startup_id) WHERE grant_id IS NULL;
CREATE INDEX application_grant_reservations ON public.application_credit_entitlements(grant_id) WHERE grant_id IS NOT NULL;

CREATE TABLE public.fundme_billing_events (
  account_id text NOT NULL,
  event_id text NOT NULL,
  event text NOT NULL,
  provider_id text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, event_id)
);
CREATE TABLE public.fundme_subscription_payments (
  payment_id text PRIMARY KEY,
  invoice_id text UNIQUE NOT NULL,
  subscription_id uuid NOT NULL REFERENCES public.fundme_subscription_intents(id)
);
ALTER TABLE public.fundme_subscription_payments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fundme_subscription_payments FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.fundme_billing_refunds (
  account_id text NOT NULL,
  refund_id text NOT NULL,
  payment_id text NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  PRIMARY KEY (account_id, refund_id)
);

CREATE TABLE public.application_destination_pauses (
  slug text PRIMARY KEY,
  paused boolean NOT NULL
);
CREATE TABLE public.application_operator_queue (
  application_id uuid PRIMARY KEY REFERENCES public.funding_applications(id),
  state text NOT NULL CHECK (state IN ('review', 'needs_action', 'failed', 'verified')),
  lease_id uuid,
  lease_actor text,
  lease_until timestamptz
);
CREATE TABLE public.application_operator_audit (
  request_id uuid PRIMARY KEY,
  actor text NOT NULL,
  operation text NOT NULL,
  details jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.funding_applications DROP CONSTRAINT funding_applications_status_check,
  ADD CHECK (status IN ('draft', 'founder_action_required', 'founder_reported', 'delivery_verified', 'delivery_failed'));
ALTER TABLE public.fundme_subscription_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_credit_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundme_billing_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundme_billing_refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_destination_pauses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_operator_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_operator_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fundme_subscription_intents, public.application_credit_grants, public.fundme_billing_events,
  public.fundme_billing_refunds, public.application_destination_pauses, public.application_operator_queue,
  public.application_operator_audit FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.reserve_application_credit(p_startup uuid, p_application uuid)
RETURNS boolean LANGUAGE plpgsql SET search_path = '' AS $$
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

CREATE FUNCTION public.assert_application_destination_active(p_slug text)
RETURNS void LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  PERFORM pg_advisory_xact_lock_shared(hashtextextended(p_slug, 815));
  IF EXISTS (SELECT 1 FROM public.application_destination_pauses WHERE slug = p_slug AND paused) THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'This filing destination is paused.';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.change_funding_application_internal(
  p_owner text, p_application_id uuid, p_opportunity text, p_destination text,
  p_version integer, p_action text, p_request_id uuid, p_content text
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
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

CREATE FUNCTION public.guard_new_application_destination()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  PERFORM public.assert_application_destination_active(NEW.opportunity_slug);
  RETURN NEW;
END;
$$;
CREATE TRIGGER enforce_new_application_destination BEFORE INSERT ON public.funding_applications
  FOR EACH ROW EXECUTE FUNCTION public.guard_new_application_destination();
REVOKE ALL ON FUNCTION public.guard_new_application_destination() FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.create_funding_application(
  p_owner text, p_opportunity text, p_name text, p_workflow text, p_destination text
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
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

CREATE OR REPLACE FUNCTION public.application_snapshot(p_application_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT to_jsonb(a) - 'startup_id' || jsonb_build_object(
    'packet_body', p.body, 'packet_destination_url', p.destination_url,
    'packet_profile_revision', p.profile_revision, 'packet_profile_confirmed_at', p.profile_snapshot->>'confirmedAt',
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

CREATE FUNCTION public.list_application_operator_queue(p_actor text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(work) ORDER BY work.updated_at), '[]'::jsonb) FROM (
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
    ORDER BY a.updated_at LIMIT 100
  ) work;
$$;

CREATE FUNCTION public.run_application_operator_action(p_actor text, p_request uuid, p_operation text, p_details jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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

-- Queue lease and audit are required for operator settlement.
REVOKE EXECUTE ON FUNCTION public.verify_funding_application_receipt(text, uuid, integer, text) FROM service_role;

CREATE FUNCTION public.application_credit_balance(p_owner text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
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

CREATE FUNCTION public.get_fundme_subscription(p_owner text, p_provider text DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT to_jsonb(i) FROM public.fundme_subscription_intents i
  JOIN public.startup_profiles s ON s.id = i.startup_id
  WHERE (p_owner IS NOT NULL AND s.clerk_user_id = p_owner AND (p_provider IS NULL OR i.provider_id = p_provider))
    OR (p_owner IS NULL AND i.provider_id = p_provider)
  ORDER BY i.created_at DESC LIMIT 1;
$$;

CREATE FUNCTION public.begin_fundme_subscription(
  p_owner text, p_account text, p_plan text, p_amount integer, p_currency text, p_allowance integer, p_cycles integer,
  p_period text, p_interval integer, p_terms text, p_expiry text, p_rollover text, p_grace_days integer, p_checkout_expires_at bigint
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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

CREATE FUNCTION public.bind_fundme_subscription(p_intent uuid, p_provider text, p_checkout text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE i public.fundme_subscription_intents%ROWTYPE;
BEGIN
  UPDATE public.fundme_subscription_intents SET provider_id = p_provider, checkout_url = p_checkout,
    status = CASE WHEN status = 'checkout_pending' THEN 'created' ELSE status END
  WHERE id = p_intent AND (provider_id IS NULL OR provider_id = p_provider)
  RETURNING * INTO i;
  IF NOT FOUND THEN RAISE SQLSTATE 'PT409' USING MESSAGE = 'Subscription cannot be bound to this checkout.'; END IF;
  RETURN to_jsonb(i);
END;
$$;

CREATE FUNCTION public.request_fundme_cancellation(p_owner text, p_intent uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.fundme_subscription_intents i SET cancel_requested_at = clock_timestamp(), cancel_dispatch_state = 'ready'
  FROM public.startup_profiles s WHERE i.id = p_intent AND s.id = i.startup_id AND s.clerk_user_id = p_owner
    AND i.provider_id IS NOT NULL AND i.cancel_requested_at IS NULL AND NOT i.cancel_scheduled
    AND i.status NOT IN ('cancelled', 'completed', 'expired');
  RETURN FOUND;
END;
$$;

CREATE FUNCTION public.lease_fundme_cancellation(p_intent uuid, p_attempt uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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

CREATE FUNCTION public.transition_fundme_cancellation_attempt(p_intent uuid, p_attempt uuid, p_next text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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

CREATE FUNCTION public.list_fundme_cancellation_exceptions()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(work) ORDER BY work.requested_at), '[]'::jsonb) FROM (
    SELECT id AS intent_id, provider_id, cancel_requested_at AS requested_at, cancel_dispatch_id AS attempt_id,
      cancel_dispatch_until AS review_after
    FROM public.fundme_subscription_intents
    WHERE cancel_dispatch_state = 'unknown' AND NOT cancel_scheduled AND status NOT IN ('cancelled', 'completed', 'expired')
    ORDER BY cancel_requested_at LIMIT 100
  ) work;
$$;

REVOKE ALL ON FUNCTION public.lease_fundme_cancellation(uuid, uuid),
  public.transition_fundme_cancellation_attempt(uuid, uuid, text), public.list_fundme_cancellation_exceptions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lease_fundme_cancellation(uuid, uuid),
  public.transition_fundme_cancellation_attempt(uuid, uuid, text), public.list_fundme_cancellation_exceptions() TO service_role;

CREATE FUNCTION public.advance_fundme_reconciliation(p_intent uuid, p_previous text, p_next text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.fundme_subscription_intents SET reconcile_after = p_next
  WHERE id = p_intent AND reconcile_after IS NOT DISTINCT FROM p_previous;
$$;

REVOKE ALL ON FUNCTION public.request_fundme_cancellation(text, uuid), public.advance_fundme_reconciliation(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.request_fundme_cancellation(text, uuid), public.advance_fundme_reconciliation(uuid, text, text) TO service_role;

CREATE FUNCTION public.track_fundme_subscription_payment(
  p_intent uuid, p_provider text, p_payment text, p_invoice text, p_plan text, p_amount integer, p_currency text
)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.fundme_subscription_payments(payment_id, invoice_id, subscription_id)
  SELECT p_payment, p_invoice, id FROM public.fundme_subscription_intents
  WHERE id = p_intent AND provider_id = p_provider AND plan_id = p_plan AND amount = p_amount AND currency = p_currency
  ON CONFLICT DO NOTHING;
  RETURN EXISTS (SELECT 1 FROM public.fundme_subscription_payments
    WHERE payment_id = p_payment AND invoice_id = p_invoice AND subscription_id = p_intent);
END;
$$;
REVOKE ALL ON FUNCTION public.track_fundme_subscription_payment(uuid, text, text, text, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.track_fundme_subscription_payment(uuid, text, text, text, text, integer, text) TO service_role;

CREATE FUNCTION public.process_fundme_subscription_event(
  p_intent uuid, p_account text, p_provider text, p_event_id text, p_event text, p_at bigint,
  p_status text DEFAULT NULL, p_cancel boolean DEFAULT NULL,
  p_charge jsonb DEFAULT NULL, p_refund jsonb DEFAULT NULL
)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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

CREATE FUNCTION public.fundme_refund_subscription(p_account text, p_payment text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT to_jsonb(i) FROM public.fundme_subscription_intents i WHERE i.account_id = p_account AND
    (i.id = (SELECT subscription_id FROM public.fundme_subscription_payments WHERE payment_id = p_payment)
    OR i.id = (SELECT subscription_id FROM public.application_credit_grants WHERE payment_id = p_payment));
$$;

REVOKE ALL ON FUNCTION public.reserve_application_credit(uuid, uuid), public.assert_application_destination_active(text)
FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.list_application_operator_queue(text),
  public.run_application_operator_action(text, uuid, text, jsonb), public.application_credit_balance(text),
  public.get_fundme_subscription(text, text), public.begin_fundme_subscription(text, text, text, integer, text, integer, integer, text, integer, text, text, text, integer, bigint),
  public.bind_fundme_subscription(uuid, text, text),
  public.process_fundme_subscription_event(uuid, text, text, text, text, bigint, text, boolean, jsonb, jsonb),
  public.fundme_refund_subscription(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_application_operator_queue(text),
  public.run_application_operator_action(text, uuid, text, jsonb), public.application_credit_balance(text),
  public.get_fundme_subscription(text, text), public.begin_fundme_subscription(text, text, text, integer, text, integer, integer, text, integer, text, text, text, integer, bigint),
  public.bind_fundme_subscription(uuid, text, text),
  public.process_fundme_subscription_event(uuid, text, text, text, text, bigint, text, boolean, jsonb, jsonb),
  public.fundme_refund_subscription(text, text) TO service_role;

CREATE TABLE public.fundme_topup_intents (
  id uuid PRIMARY KEY,
  startup_id uuid NOT NULL REFERENCES public.startup_profiles(id),
  account_id text NOT NULL,
  provider_id text UNIQUE,
  amount integer NOT NULL CHECK (amount > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  credits integer NOT NULL CHECK (credits BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (startup_id, id)
);
ALTER TABLE public.application_credit_grants ADD FOREIGN KEY (startup_id, topup_id)
  REFERENCES public.fundme_topup_intents(startup_id, id);
ALTER TABLE public.fundme_topup_intents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fundme_topup_intents FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.get_fundme_topup(p_owner text, p_intent uuid, p_order text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT to_jsonb(t) FROM public.fundme_topup_intents t JOIN public.startup_profiles s ON s.id = t.startup_id
  WHERE (p_owner IS NOT NULL AND s.clerk_user_id = p_owner AND t.id = p_intent)
    OR (p_owner IS NULL AND t.provider_id = p_order);
$$;

CREATE FUNCTION public.begin_fundme_topup(p_owner text, p_intent uuid, p_account text, p_amount integer, p_currency text, p_credits integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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

CREATE FUNCTION public.bind_fundme_topup(p_intent uuid, p_order text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.fundme_topup_intents SET provider_id = p_order WHERE id = p_intent AND provider_id IS NULL;
$$;

CREATE FUNCTION public.process_fundme_topup_event(
  p_intent uuid, p_account text, p_order text, p_event_id text, p_payment text, p_amount integer, p_currency text,
  p_refunds jsonb DEFAULT '[]'::jsonb, p_refund_id text DEFAULT NULL, p_refund_amount integer DEFAULT NULL
)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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
REVOKE ALL ON FUNCTION public.get_fundme_topup(text, uuid, text),
  public.begin_fundme_topup(text, uuid, text, integer, text, integer),
  public.bind_fundme_topup(uuid, text), public.process_fundme_topup_event(uuid, text, text, text, text, integer, text, jsonb, text, integer)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_fundme_topup(text, uuid, text),
  public.begin_fundme_topup(text, uuid, text, integer, text, integer),
  public.bind_fundme_topup(uuid, text), public.process_fundme_topup_event(uuid, text, text, text, text, integer, text, jsonb, text, integer)
TO service_role;
COMMIT;
