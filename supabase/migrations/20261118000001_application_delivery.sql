BEGIN;

CREATE TABLE public.funding_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  startup_id uuid NOT NULL REFERENCES public.startup_profiles(id),
  opportunity_slug text NOT NULL CHECK (opportunity_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  opportunity_name text NOT NULL,
  workflow_slug text NOT NULL,
  destination_url text NOT NULL CHECK (destination_url ~ '^https://[^/[:space:]]+(/[^[:space:]]*)?$'),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft', 'founder_action_required', 'founder_reported', 'delivery_verified'
  )),
  packet_version integer NOT NULL DEFAULT 0 CHECK (packet_version >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (startup_id, opportunity_slug),
  UNIQUE (startup_id, id)
);

CREATE TABLE public.application_packets (
  application_id uuid NOT NULL REFERENCES public.funding_applications(id),
  version integer NOT NULL CHECK (version > 0),
  request_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 20000),
  destination_url text NOT NULL,
  approved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (application_id, version),
  UNIQUE (application_id, request_id)
);

CREATE TABLE public.application_credit_entitlements (
  startup_id uuid PRIMARY KEY REFERENCES public.startup_profiles(id),
  application_id uuid NOT NULL UNIQUE,
  consumed_at timestamptz,
  reserved_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (startup_id, application_id) REFERENCES public.funding_applications(startup_id, id)
);

CREATE TABLE public.application_delivery_receipts (
  application_id uuid NOT NULL,
  packet_version integer NOT NULL,
  kind text NOT NULL CHECK (kind IN ('founder_reported', 'verified')),
  reference text NOT NULL CHECK (char_length(btrim(reference)) BETWEEN 1 AND 500),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (application_id, kind),
  FOREIGN KEY (application_id, packet_version) REFERENCES public.application_packets(application_id, version)
);

CREATE TABLE public.application_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.funding_applications(id),
  event text NOT NULL CHECK (event IN ('created', 'packet_approved', 'destination_rebound', 'credit_reserved', 'credit_released', 'founder_reported', 'delivery_verified', 'credit_consumed')),
  actor_id text NOT NULL,
  packet_version integer,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.funding_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_packets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_credit_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_delivery_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_audit_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.funding_applications, public.application_packets,
  public.application_credit_entitlements, public.application_delivery_receipts,
  public.application_audit_events FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.application_snapshot(p_application_id uuid)
RETURNS jsonb
LANGUAGE sql STABLE
SET search_path = ''
AS $$
  SELECT to_jsonb(a) - 'startup_id' || jsonb_build_object(
    'packet_body', p.body,
    'packet_destination_url', p.destination_url,
    'reported_reference', f.reference,
    'verified_reference', v.reference
  )
  FROM public.funding_applications a
  LEFT JOIN public.application_packets p ON p.application_id = a.id AND p.version = a.packet_version
  LEFT JOIN public.application_delivery_receipts f ON f.application_id = a.id AND f.kind = 'founder_reported'
  LEFT JOIN public.application_delivery_receipts v ON v.application_id = a.id AND v.kind = 'verified'
  WHERE a.id = p_application_id;
$$;

CREATE FUNCTION public.list_funding_applications(p_owner text)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'hasStartup', EXISTS (SELECT 1 FROM public.startup_profiles WHERE clerk_user_id = p_owner),
    'applications', COALESCE(jsonb_agg(public.application_snapshot(a.id) - 'packet_body' - 'packet_destination_url' - 'reported_reference' - 'verified_reference'
      ORDER BY a.updated_at DESC), '[]'::jsonb)
  )
  FROM public.funding_applications a
  JOIN public.startup_profiles s ON s.id = a.startup_id
  WHERE s.clerk_user_id = p_owner;
$$;

CREATE FUNCTION public.get_funding_application(p_owner text, p_opportunity text)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.application_snapshot(a.id)
  FROM public.funding_applications a
  JOIN public.startup_profiles s ON s.id = a.startup_id
  WHERE s.clerk_user_id = p_owner AND a.opportunity_slug = p_opportunity;
$$;

CREATE FUNCTION public.get_funding_application_by_id(p_owner text, p_application_id uuid)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.application_snapshot(a.id)
  FROM public.funding_applications a
  JOIN public.startup_profiles s ON s.id = a.startup_id
  WHERE s.clerk_user_id = p_owner AND a.id = p_application_id;
$$;

CREATE FUNCTION public.create_funding_application(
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

CREATE FUNCTION public.change_funding_application(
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

    -- Unique startup entitlement serializes concurrent filings. An existing
    -- reservation for this application remains valid across packet revisions.
    INSERT INTO public.application_credit_entitlements(startup_id, application_id)
    VALUES (a.startup_id, a.id) ON CONFLICT (startup_id) DO NOTHING;
    IF FOUND THEN
      INSERT INTO public.application_audit_events(application_id, event, actor_id, packet_version)
      VALUES (a.id, 'credit_reserved', p_owner, v_version);
    ELSIF NOT EXISTS (
      SELECT 1 FROM public.application_credit_entitlements
      WHERE startup_id = a.startup_id AND application_id = a.id AND consumed_at IS NULL
    ) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'This startup has already reserved or used its free tracked filing.';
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

-- Only a trusted server-side operator route can call this after evaluating
-- independent delivery evidence. The founder-facing API cannot invoke it.
CREATE FUNCTION public.verify_funding_application_receipt(
  p_operator text, p_application_id uuid, p_version integer, p_reference text
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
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

REVOKE ALL ON FUNCTION public.application_snapshot(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.list_funding_applications(text),
  public.get_funding_application(text, text),
  public.get_funding_application_by_id(text, uuid),
  public.create_funding_application(text, text, text, text, text),
  public.change_funding_application(text, uuid, text, text, integer, text, uuid, text),
  public.verify_funding_application_receipt(text, uuid, integer, text)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_funding_applications(text),
  public.get_funding_application(text, text),
  public.get_funding_application_by_id(text, uuid),
  public.create_funding_application(text, text, text, text, text),
  public.change_funding_application(text, uuid, text, text, integer, text, uuid, text),
  public.verify_funding_application_receipt(text, uuid, integer, text)
TO service_role;

COMMIT;
