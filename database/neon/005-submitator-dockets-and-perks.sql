-- Submitator batch fulfillment, verifiable public dockets, partner replies,
-- and billing/SLA helper RPCs. Follows 001-privileges.sql + 004-operating-proof.sql
-- least-privilege SECURITY DEFINER posture for fundme_runtime.

CREATE TABLE IF NOT EXISTS public.submission_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_clerk_id text NOT NULL CHECK (char_length(btrim(owner_clerk_id)) BETWEEN 1 AND 200),
  startup_profile_id uuid REFERENCES public.startup_profiles(id) ON DELETE SET NULL,
  request_id uuid UNIQUE,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload_json) = 'object'),
  directory_slugs text[] NOT NULL DEFAULT '{}'::text[],
  credits_used integer NOT NULL DEFAULT 0 CHECK (credits_used >= 0 AND credits_used <= 1000),
  free_credit_used boolean NOT NULL DEFAULT false,
  sla_deadline_at timestamptz NOT NULL DEFAULT (now() + interval '48 hours'),
  guarantee_status text NOT NULL DEFAULT 'active' CHECK (guarantee_status IN ('active', 'fulfilled', 'refund_eligible', 'refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.submission_dockets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  docket_code text NOT NULL UNIQUE CHECK (docket_code ~ '^FD-SUB-[A-Z0-9-]+$'),
  batch_id uuid NOT NULL REFERENCES public.submission_batches(id) ON DELETE CASCADE,
  owner_clerk_id text NOT NULL CHECK (char_length(btrim(owner_clerk_id)) BETWEEN 1 AND 200),
  target_slug text NOT NULL CHECK (target_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  target_name text NOT NULL CHECK (char_length(btrim(target_name)) BETWEEN 1 AND 160),
  target_kind text NOT NULL DEFAULT 'directory' CHECK (char_length(btrim(target_kind)) BETWEEN 1 AND 40),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'submitted', 'delivery_verified', 'action_needed', 'delivery_failed')),
  submission_url text CHECK (submission_url IS NULL OR submission_url ~ '^https://'),
  proof_url text,
  confirmation_ref text,
  tailored_pitch text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT submission_dockets_batch_target_key UNIQUE (batch_id, target_slug)
);

CREATE TABLE IF NOT EXISTS public.partner_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid REFERENCES public.funding_applications(id) ON DELETE SET NULL,
  docket_id uuid REFERENCES public.submission_dockets(id) ON DELETE SET NULL,
  owner_clerk_id text NOT NULL CHECK (char_length(btrim(owner_clerk_id)) BETWEEN 1 AND 200),
  sender_email text NOT NULL CHECK (char_length(btrim(sender_email)) BETWEEN 3 AND 320),
  subject text NOT NULL DEFAULT '',
  snippet text NOT NULL DEFAULT '',
  sentiment text NOT NULL DEFAULT 'receipt' CHECK (sentiment IN ('interested', 'info_requested', 'passed', 'receipt')),
  provider_message_id text,
  received_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes on foreign keys, owner queries, and partial SLA queues
CREATE INDEX IF NOT EXISTS idx_submission_batches_owner_created
  ON public.submission_batches (owner_clerk_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submission_batches_startup_id
  ON public.submission_batches (startup_profile_id);
CREATE INDEX IF NOT EXISTS idx_submission_batches_active_sla
  ON public.submission_batches (sla_deadline_at)
  WHERE guarantee_status = 'active';

CREATE INDEX IF NOT EXISTS idx_submission_dockets_batch_id
  ON public.submission_dockets (batch_id);
CREATE INDEX IF NOT EXISTS idx_submission_dockets_owner_created
  ON public.submission_dockets (owner_clerk_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submission_dockets_batch_status
  ON public.submission_dockets (batch_id, status);

CREATE INDEX IF NOT EXISTS idx_partner_replies_owner_received
  ON public.partner_replies (owner_clerk_id, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_replies_application_id
  ON public.partner_replies (application_id);
CREATE INDEX IF NOT EXISTS idx_partner_replies_docket_id
  ON public.partner_replies (docket_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_partner_replies_provider_msg
  ON public.partner_replies (provider_message_id)
  WHERE provider_message_id IS NOT NULL;

-- Fail-closed Row Level Security: all reads/writes route through SECURITY DEFINER RPCs
ALTER TABLE public.submission_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_dockets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_replies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.submission_batches, public.submission_dockets, public.partner_replies FROM PUBLIC;

-- Keep aggregate credit balance unified across single-application filings and Submitator batches
CREATE OR REPLACE FUNCTION public.application_credit_balance(p_owner text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT jsonb_build_object(
    'free', CASE
      WHEN EXISTS (SELECT 1 FROM public.application_credit_entitlements WHERE startup_id = s.id AND grant_id IS NULL)
        THEN (SELECT CASE WHEN consumed_at IS NULL THEN 'reserved' ELSE 'used' END
              FROM public.application_credit_entitlements WHERE startup_id = s.id AND grant_id IS NULL)
      WHEN EXISTS (SELECT 1 FROM public.submission_batches b WHERE b.startup_profile_id = s.id AND b.free_credit_used = true AND b.guarantee_status <> 'refunded')
        THEN CASE
          WHEN EXISTS (SELECT 1 FROM public.submission_batches b WHERE b.startup_profile_id = s.id AND b.free_credit_used = true AND b.guarantee_status = 'fulfilled')
            THEN 'used'
          ELSE 'reserved'
        END
      ELSE 'available'
    END,
    'reserved', (
      (SELECT count(*) FROM public.application_credit_entitlements WHERE startup_id = s.id AND consumed_at IS NULL)
      + (SELECT count(*) FROM public.submission_dockets d JOIN public.submission_batches b ON b.id = d.batch_id
         WHERE b.startup_profile_id = s.id AND b.guarantee_status <> 'refunded' AND d.status IN ('queued', 'processing', 'submitted', 'action_needed'))
    ),
    'used', (
      (SELECT count(*) FROM public.application_credit_entitlements WHERE startup_id = s.id AND consumed_at IS NOT NULL)
      + (SELECT count(*) FROM public.submission_dockets d JOIN public.submission_batches b ON b.id = d.batch_id
         WHERE b.startup_profile_id = s.id AND b.guarantee_status <> 'refunded' AND d.status = 'delivery_verified')
    ),
    'credits', GREATEST(0,
      COALESCE((SELECT sum(g.credits - (SELECT count(*) FROM public.application_credit_entitlements WHERE grant_id = g.id))
        FROM public.application_credit_grants g WHERE g.startup_id = s.id AND g.revoked_at IS NULL AND g.starts_at <= now()
          AND (g.ends_at IS NULL OR g.ends_at > now())), 0)
      - COALESCE((SELECT sum(b.credits_used) FROM public.submission_batches b
        WHERE b.startup_profile_id = s.id AND b.guarantee_status <> 'refunded'), 0)
    ),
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

-- Prevent double-spending credits between single-application approvals and Submitator batches
CREATE OR REPLACE FUNCTION public.reserve_application_credit(p_startup uuid, p_application uuid) RETURNS boolean
LANGUAGE plpgsql
SET search_path TO ''
AS $$
DECLARE
  v_grant uuid;
  v_free_used boolean;
  v_paid_remaining bigint;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_startup::text, 814));
  IF EXISTS (SELECT 1 FROM public.application_credit_entitlements
    WHERE application_id = p_application AND consumed_at IS NULL) THEN
    RETURN false;
  END IF;

  v_free_used :=
    EXISTS (SELECT 1 FROM public.application_credit_entitlements WHERE startup_id = p_startup AND grant_id IS NULL)
    OR EXISTS (SELECT 1 FROM public.submission_batches WHERE startup_profile_id = p_startup AND free_credit_used = true AND guarantee_status <> 'refunded');

  IF v_free_used THEN
    SELECT GREATEST(0,
      COALESCE((
        SELECT sum(g.credits - (SELECT count(*) FROM public.application_credit_entitlements r WHERE r.grant_id = g.id))
        FROM public.application_credit_grants g
        WHERE g.startup_id = p_startup AND g.revoked_at IS NULL AND g.starts_at <= now()
          AND (g.ends_at IS NULL OR g.ends_at > now())
      ), 0)
      - COALESCE((
        SELECT sum(b.credits_used) FROM public.submission_batches b
        WHERE b.startup_profile_id = p_startup AND b.guarantee_status <> 'refunded'
      ), 0)
    ) INTO v_paid_remaining;

    IF v_paid_remaining < 1 THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'No tracked filing credit is available for this startup.';
    END IF;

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

CREATE OR REPLACE FUNCTION public.create_submitator_batch(
  p_owner text,
  p_payload jsonb,
  p_targets jsonb,
  p_request_id uuid DEFAULT NULL::uuid
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_startup uuid;
  v_existing public.submission_batches%ROWTYPE;
  v_batch public.submission_batches%ROWTYPE;
  v_free_available boolean;
  v_paid_available bigint;
  v_use_free boolean;
  v_credits_needed integer;
  v_target_count integer;
  v_slugs text[] := '{}'::text[];
  v_item jsonb;
  v_slug text;
  v_name text;
  v_kind text;
  v_url text;
  v_pitch text;
  v_code text;
  v_dockets jsonb := '[]'::jsonb;
  v_inserted public.submission_dockets%ROWTYPE;
BEGIN
  IF p_owner IS NULL OR btrim(p_owner) = '' THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'Authenticated founder identity is required.';
  END IF;

  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'Submission payload must be a JSON object.';
  END IF;

  IF p_targets IS NULL OR jsonb_typeof(p_targets) <> 'array' THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'Select at least one verified target for batch submission.';
  END IF;

  IF p_request_id IS NOT NULL THEN
    SELECT * INTO v_existing FROM public.submission_batches WHERE request_id = p_request_id;
    IF FOUND THEN
      IF v_existing.owner_clerk_id <> p_owner THEN
        RAISE SQLSTATE 'PT409' USING MESSAGE = 'This batch submission request has already been used.';
      END IF;
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', d.id,
        'docketCode', d.docket_code,
        'targetSlug', d.target_slug,
        'targetName', d.target_name,
        'targetKind', d.target_kind,
        'status', d.status,
        'submissionUrl', d.submission_url,
        'proofUrl', d.proof_url,
        'createdAt', d.created_at,
        'updatedAt', d.updated_at
      ) ORDER BY d.created_at ASC, d.docket_code ASC), '[]'::jsonb)
      INTO v_dockets
      FROM public.submission_dockets d
      WHERE d.batch_id = v_existing.id;

      RETURN jsonb_build_object(
        'ok', true,
        'idempotent', true,
        'batchId', v_existing.id,
        'slaDeadlineAt', v_existing.sla_deadline_at,
        'guaranteeStatus', v_existing.guarantee_status,
        'creditsUsed', v_existing.credits_used,
        'freeCreditUsed', v_existing.free_credit_used,
        'dockets', v_dockets
      );
    END IF;
  END IF;

  IF jsonb_array_length(p_targets) < 1 OR jsonb_array_length(p_targets) > 50 THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'Select between 1 and 50 targets per batch.';
  END IF;

  -- Ensure a startup_profiles row exists to lock and charge credits atomically
  SELECT id INTO v_startup FROM public.startup_profiles WHERE clerk_user_id = p_owner FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.startup_profiles (clerk_user_id, startup_name, website_url, description, stage)
    VALUES (
      p_owner,
      NULLIF(btrim(p_payload->>'companyName'), ''),
      NULLIF(btrim(p_payload->>'websiteUrl'), ''),
      NULLIF(btrim(p_payload->>'description'), ''),
      NULLIF(btrim(p_payload->>'stage'), '')
    )
    ON CONFLICT (clerk_user_id) DO NOTHING;

    SELECT id INTO v_startup FROM public.startup_profiles WHERE clerk_user_id = p_owner FOR NO KEY UPDATE;
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_startup::text, 814));

  -- Deduplicate and validate target slugs
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_targets)
  LOOP
    v_slug := lower(btrim(COALESCE(v_item->>'slug', '')));
    v_name := btrim(COALESCE(v_item->>'name', ''));
    IF v_slug = '' OR v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR v_name = '' THEN
      RAISE SQLSTATE 'PT400' USING MESSAGE = 'Each target must include a valid slug and name.';
    END IF;
    IF NOT (v_slug = ANY(v_slugs)) THEN
      v_slugs := array_append(v_slugs, v_slug);
    END IF;
  END LOOP;

  v_target_count := COALESCE(array_length(v_slugs, 1), 0);
  IF v_target_count < 1 OR v_target_count > 50 THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'Select between 1 and 50 unique targets per batch.';
  END IF;

  v_free_available :=
    NOT EXISTS (SELECT 1 FROM public.application_credit_entitlements WHERE startup_id = v_startup AND grant_id IS NULL)
    AND NOT EXISTS (SELECT 1 FROM public.submission_batches WHERE startup_profile_id = v_startup AND free_credit_used = true AND guarantee_status <> 'refunded');

  SELECT GREATEST(0,
    COALESCE((
      SELECT sum(g.credits - (SELECT count(*) FROM public.application_credit_entitlements e WHERE e.grant_id = g.id))
      FROM public.application_credit_grants g
      WHERE g.startup_id = v_startup
        AND g.revoked_at IS NULL
        AND g.starts_at <= now()
        AND (g.ends_at IS NULL OR g.ends_at > now())
    ), 0)
    - COALESCE((
      SELECT sum(b.credits_used)
      FROM public.submission_batches b
      WHERE b.startup_profile_id = v_startup AND b.guarantee_status <> 'refunded'
    ), 0)
  ) INTO v_paid_available;

  IF v_free_available THEN
    v_use_free := true;
    v_credits_needed := GREATEST(0, v_target_count - 1);
  ELSE
    v_use_free := false;
    v_credits_needed := v_target_count;
  END IF;

  IF v_paid_available < v_credits_needed THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Insufficient submission credits. Unlock the 15-Submission Launch Pack to queue this batch.';
  END IF;

  INSERT INTO public.submission_batches (
    owner_clerk_id,
    startup_profile_id,
    request_id,
    payload_json,
    directory_slugs,
    credits_used,
    free_credit_used,
    sla_deadline_at,
    guarantee_status
  ) VALUES (
    p_owner,
    v_startup,
    p_request_id,
    p_payload,
    v_slugs,
    v_credits_needed,
    v_use_free,
    now() + interval '48 hours',
    'active'
  )
  RETURNING * INTO v_batch;

  v_slugs := '{}'::text[];
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_targets)
  LOOP
    v_slug := lower(btrim(COALESCE(v_item->>'slug', '')));
    IF v_slug = ANY(v_slugs) THEN
      CONTINUE;
    END IF;
    v_slugs := array_append(v_slugs, v_slug);

    v_name := left(btrim(COALESCE(v_item->>'name', v_slug)), 160);
    v_kind := left(btrim(COALESCE(v_item->>'kind', 'directory')), 40);
    v_url := NULLIF(btrim(COALESCE(v_item->>'submissionUrl', '')), '');
    IF v_url IS NOT NULL AND v_url !~ '^https://' THEN
      v_url := NULL;
    END IF;
    v_pitch := NULLIF(btrim(COALESCE(v_item->>'tailoredPitch', '')), '');
    v_code := 'FD-SUB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

    INSERT INTO public.submission_dockets (
      docket_code,
      batch_id,
      owner_clerk_id,
      target_slug,
      target_name,
      target_kind,
      status,
      submission_url,
      proof_url,
      tailored_pitch
    ) VALUES (
      v_code,
      v_batch.id,
      p_owner,
      v_slug,
      v_name,
      v_kind,
      'queued',
      v_url,
      '/proof/' || v_code,
      v_pitch
    )
    RETURNING * INTO v_inserted;

    v_dockets := v_dockets || jsonb_build_array(jsonb_build_object(
      'id', v_inserted.id,
      'docketCode', v_inserted.docket_code,
      'targetSlug', v_inserted.target_slug,
      'targetName', v_inserted.target_name,
      'targetKind', v_inserted.target_kind,
      'status', v_inserted.status,
      'submissionUrl', v_inserted.submission_url,
      'proofUrl', v_inserted.proof_url,
      'createdAt', v_inserted.created_at,
      'updatedAt', v_inserted.updated_at
    ));
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'batchId', v_batch.id,
    'slaDeadlineAt', v_batch.sla_deadline_at,
    'guaranteeStatus', v_batch.guarantee_status,
    'creditsUsed', v_batch.credits_used,
    'freeCreditUsed', v_batch.free_credit_used,
    'remainingCredits', GREATEST(0, v_paid_available - v_credits_needed),
    'dockets', v_dockets
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_public_docket_proof(p_docket_code text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT jsonb_build_object(
    'docketCode', d.docket_code,
    'targetSlug', d.target_slug,
    'targetName', d.target_name,
    'targetKind', d.target_kind,
    'status', d.status,
    'submissionUrl', d.submission_url,
    'proofUrl', COALESCE(NULLIF(btrim(d.proof_url), ''), '/proof/' || d.docket_code),
    'hasConfirmationReceipt', d.confirmation_ref IS NOT NULL,
    'receiptFingerprint', CASE
      WHEN d.confirmation_ref IS NOT NULL THEN 'SHA256-' || upper(substr(encode(pg_catalog.sha256((d.id::text || ':' || d.confirmation_ref)::bytea), 'hex'), 1, 12))
      ELSE 'SHA256-' || upper(substr(encode(pg_catalog.sha256((d.id::text || ':' || d.docket_code)::bytea), 'hex'), 1, 12))
    END,
    'startupLabel', COALESCE(NULLIF(btrim(b.payload_json->>'companyName'), ''), 'Verified Startup'),
    'category', NULLIF(btrim(b.payload_json->>'category'), ''),
    'batchTargetCount', COALESCE(array_length(b.directory_slugs, 1), 1),
    'slaDeadlineAt', b.sla_deadline_at,
    'guaranteeStatus', b.guarantee_status,
    'createdAt', d.created_at,
    'updatedAt', d.updated_at
  )
  FROM public.submission_dockets d
  JOIN public.submission_batches b ON b.id = d.batch_id
  WHERE p_docket_code IS NOT NULL
    AND char_length(btrim(p_docket_code)) BETWEEN 4 AND 64
    AND d.docket_code = upper(regexp_replace(btrim(p_docket_code), '^#', ''))
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.list_tracker_dockets(p_owner text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT CASE
    WHEN p_owner IS NULL OR btrim(p_owner) = '' THEN
      jsonb_build_object('batches', '[]'::jsonb, 'dockets', '[]'::jsonb, 'replies', '[]'::jsonb)
    ELSE
      jsonb_build_object(
        'batches', COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'id', b.id,
            'companyName', COALESCE(NULLIF(btrim(b.payload_json->>'companyName'), ''), 'Startup'),
            'directorySlugs', to_jsonb(b.directory_slugs),
            'creditsUsed', b.credits_used,
            'freeCreditUsed', b.free_credit_used,
            'slaDeadlineAt', b.sla_deadline_at,
            'guaranteeStatus', b.guarantee_status,
            'createdAt', b.created_at,
            'updatedAt', b.updated_at
          ) ORDER BY b.created_at DESC)
          FROM (
            SELECT * FROM public.submission_batches
            WHERE owner_clerk_id = p_owner
            ORDER BY created_at DESC
            LIMIT 25
          ) b
        ), '[]'::jsonb),
        'dockets', COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'id', d.id,
            'docketCode', d.docket_code,
            'batchId', d.batch_id,
            'targetSlug', d.target_slug,
            'targetName', d.target_name,
            'targetKind', d.target_kind,
            'status', d.status,
            'submissionUrl', d.submission_url,
            'proofUrl', d.proof_url,
            'confirmationRef', d.confirmation_ref,
            'slaDeadlineAt', d.sla_deadline_at,
            'guaranteeStatus', d.guarantee_status,
            'createdAt', d.created_at,
            'updatedAt', d.updated_at
          ) ORDER BY d.updated_at DESC, d.created_at DESC)
          FROM (
            SELECT sd.*, sb.sla_deadline_at, sb.guarantee_status
            FROM public.submission_dockets sd
            JOIN public.submission_batches sb ON sb.id = sd.batch_id
            WHERE sd.owner_clerk_id = p_owner
            ORDER BY sd.updated_at DESC, sd.created_at DESC
            LIMIT 100
          ) d
        ), '[]'::jsonb),
        'replies', COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'id', r.id,
            'applicationId', r.application_id,
            'docketId', r.docket_id,
            'docketCode', r.docket_code,
            'targetName', r.target_name,
            'senderEmail', r.sender_email,
            'subject', r.subject,
            'snippet', r.snippet,
            'sentiment', r.sentiment,
            'receivedAt', r.received_at
          ) ORDER BY r.received_at DESC)
          FROM (
            SELECT pr.*,
              sd.docket_code,
              COALESCE(sd.target_name, fa.opportunity_name, 'Funding Partner') AS target_name
            FROM public.partner_replies pr
            LEFT JOIN public.submission_dockets sd ON sd.id = pr.docket_id
            LEFT JOIN public.funding_applications fa ON fa.id = pr.application_id
            WHERE pr.owner_clerk_id = p_owner
            ORDER BY pr.received_at DESC
            LIMIT 100
          ) r
        ), '[]'::jsonb)
      )
  END;
$$;

CREATE OR REPLACE FUNCTION public.record_partner_reply(
  p_application_id uuid DEFAULT NULL::uuid,
  p_docket_code text DEFAULT NULL::text,
  p_sender_email text DEFAULT ''::text,
  p_subject text DEFAULT ''::text,
  p_snippet text DEFAULT ''::text,
  p_sentiment text DEFAULT 'receipt'::text,
  p_provider_message_id text DEFAULT NULL::text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_sender text;
  v_sentiment text;
  v_provider_id text;
  v_existing_id uuid;
  v_docket_id uuid := NULL;
  v_docket_owner text := NULL;
  v_docket_status text := NULL;
  v_app_id uuid := NULL;
  v_app_owner text := NULL;
  v_owner text;
  v_reply_id uuid;
BEGIN
  v_sender := lower(btrim(COALESCE(p_sender_email, '')));
  IF v_sender = '' OR char_length(v_sender) > 320 OR v_sender !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'Valid sender_email is required.';
  END IF;

  v_sentiment := CASE
    WHEN p_sentiment IN ('interested', 'info_requested', 'passed', 'receipt') THEN p_sentiment
    ELSE 'receipt'
  END;

  v_provider_id := NULLIF(left(btrim(COALESCE(p_provider_message_id, '')), 250), '');
  IF v_provider_id IS NOT NULL THEN
    SELECT id INTO v_existing_id FROM public.partner_replies WHERE provider_message_id = v_provider_id;
    IF FOUND THEN
      RETURN jsonb_build_object('ok', true, 'matched', true, 'duplicate', true, 'replyId', v_existing_id);
    END IF;
  END IF;

  IF p_docket_code IS NOT NULL AND btrim(p_docket_code) <> '' THEN
    SELECT id, owner_clerk_id, status
    INTO v_docket_id, v_docket_owner, v_docket_status
    FROM public.submission_dockets
    WHERE docket_code = upper(regexp_replace(btrim(p_docket_code), '^#', ''));
  END IF;

  IF p_application_id IS NOT NULL THEN
    SELECT f.id, s.clerk_user_id
    INTO v_app_id, v_app_owner
    FROM public.funding_applications f
    JOIN public.startup_profiles s ON s.id = f.startup_id
    WHERE f.id = p_application_id;
  END IF;

  v_owner := COALESCE(v_docket_owner, v_app_owner);
  IF v_owner IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'matched', false, 'reason', 'No matching docket or application found.');
  END IF;

  INSERT INTO public.partner_replies (
    application_id,
    docket_id,
    owner_clerk_id,
    sender_email,
    subject,
    snippet,
    sentiment,
    provider_message_id
  ) VALUES (
    v_app_id,
    v_docket_id,
    v_owner,
    v_sender,
    left(btrim(COALESCE(p_subject, '')), 300),
    left(btrim(COALESCE(p_snippet, '')), 1200),
    v_sentiment,
    v_provider_id
  )
  RETURNING id INTO v_reply_id;

  IF v_docket_id IS NOT NULL THEN
    IF v_sentiment = 'info_requested' AND v_docket_status IN ('queued', 'processing', 'submitted') THEN
      UPDATE public.submission_dockets SET status = 'action_needed', updated_at = now() WHERE id = v_docket_id;
    ELSIF v_sentiment IN ('receipt', 'interested') AND v_docket_status = 'submitted' THEN
      UPDATE public.submission_dockets SET status = 'delivery_verified', updated_at = now() WHERE id = v_docket_id;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'matched', true,
    'duplicate', false,
    'replyId', v_reply_id,
    'docketId', v_docket_id,
    'applicationId', v_app_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.list_due_fundme_subscription_intents(p_limit integer DEFAULT 50)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(intent_row)), '[]'::jsonb)
  FROM (
    SELECT id, startup_id, provider_id, account_id, plan_id, amount, currency,
           allowance, total_cycles, status, status_at, cancel_scheduled,
           cancel_requested_at, cancel_dispatch_state, cancel_dispatch_id,
           cancel_dispatch_until, cadence_period, cadence_interval, terms,
           expiry, rollover, grace_days, checkout_expires_at, reconcile_after,
           checkout_url, created_at, checkout_rejection_status, checkout_rejected_at
    FROM public.fundme_subscription_intents
    WHERE status NOT IN ('checkout_rejected', 'cancelled', 'completed', 'expired')
    ORDER BY reconcile_after IS NOT NULL DESC, created_at ASC
    LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 50), 200))
  ) AS intent_row;
$$;

CREATE OR REPLACE FUNCTION public.flag_due_submission_batch_sla()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_fulfilled_count integer := 0;
  v_flagged_ids uuid[];
BEGIN
  WITH fulfilled AS (
    UPDATE public.submission_batches b
    SET guarantee_status = 'fulfilled',
        updated_at = now()
    WHERE b.guarantee_status = 'active'
      AND EXISTS (SELECT 1 FROM public.submission_dockets d WHERE d.batch_id = b.id)
      AND NOT EXISTS (
        SELECT 1 FROM public.submission_dockets d
        WHERE d.batch_id = b.id AND d.status <> 'delivery_verified'
      )
    RETURNING b.id
  )
  SELECT count(*) INTO v_fulfilled_count FROM fulfilled;

  WITH flagged AS (
    UPDATE public.submission_batches b
    SET guarantee_status = 'refund_eligible',
        updated_at = now()
    WHERE b.guarantee_status = 'active'
      AND b.sla_deadline_at <= now()
      AND EXISTS (
        SELECT 1 FROM public.submission_dockets d
        WHERE d.batch_id = b.id AND d.status <> 'delivery_verified'
      )
    RETURNING b.id
  )
  SELECT array_agg(id) INTO v_flagged_ids FROM flagged;

  RETURN jsonb_build_object(
    'fulfilledCount', v_fulfilled_count,
    'flaggedCount', COALESCE(array_length(v_flagged_ids, 1), 0),
    'flaggedBatchIds', COALESCE(to_jsonb(v_flagged_ids), '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION
  public.reserve_application_credit(uuid, uuid),
  public.create_submitator_batch(text, jsonb, jsonb, uuid),
  public.get_public_docket_proof(text),
  public.list_tracker_dockets(text),
  public.record_partner_reply(uuid, text, text, text, text, text, text),
  public.list_due_fundme_subscription_intents(integer),
  public.flag_due_submission_batch_sla()
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  public.create_submitator_batch(text, jsonb, jsonb, uuid),
  public.get_public_docket_proof(text),
  public.list_tracker_dockets(text),
  public.record_partner_reply(uuid, text, text, text, text, text, text),
  public.list_due_fundme_subscription_intents(integer),
  public.flag_due_submission_batch_sla()
TO fundme_runtime;
