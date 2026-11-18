BEGIN;

ALTER TABLE public.startup_profiles ADD COLUMN confirmed_assessment_evidence jsonb;
ALTER TABLE public.application_packets
  ADD COLUMN profile_revision uuid,
  ADD COLUMN assessment_id uuid,
  ADD COLUMN profile_snapshot jsonb,
  ADD CONSTRAINT application_packet_lineage_complete CHECK (
    (profile_revision IS NULL AND profile_snapshot IS NULL AND assessment_id IS NULL)
    OR (profile_revision IS NOT NULL AND profile_snapshot IS NOT NULL AND jsonb_typeof(profile_snapshot) = 'object')
  );

CREATE OR REPLACE FUNCTION public.application_snapshot(p_application_id uuid)
RETURNS jsonb
LANGUAGE sql STABLE
SET search_path = ''
AS $$
  SELECT to_jsonb(a) - 'startup_id' || jsonb_build_object(
    'packet_body', p.body,
    'packet_destination_url', p.destination_url,
    'packet_profile_confirmed_at', p.profile_snapshot->>'confirmedAt',
    'packet_has_assessment', CASE WHEN p.profile_revision IS NOT NULL THEN p.assessment_id IS NOT NULL END,
    'reported_reference', f.reference,
    'verified_reference', v.reference
  )
  FROM public.funding_applications a
  LEFT JOIN public.application_packets p ON p.application_id = a.id AND p.version = a.packet_version
  LEFT JOIN public.application_delivery_receipts f ON f.application_id = a.id AND f.kind = 'founder_reported'
  LEFT JOIN public.application_delivery_receipts v ON v.application_id = a.id AND v.kind = 'verified'
  WHERE a.id = p_application_id;
$$;

CREATE OR REPLACE FUNCTION public.list_funding_applications(p_owner text)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'hasStartup', EXISTS (SELECT 1 FROM public.startup_profiles WHERE clerk_user_id = p_owner),
    'applications', COALESCE(jsonb_agg(public.application_snapshot(a.id) - 'packet_body' - 'packet_destination_url'
      - 'packet_profile_confirmed_at' - 'packet_has_assessment' - 'reported_reference' - 'verified_reference'
      ORDER BY a.updated_at DESC), '[]'::jsonb)
  )
  FROM public.funding_applications a
  JOIN public.startup_profiles s ON s.id = a.startup_id
  WHERE s.clerk_user_id = p_owner;
$$;

CREATE FUNCTION public.confirm_application_startup(
  p_owner text, p_profile jsonb, p_expected_revision uuid, p_assessment_id uuid, p_same_venture boolean
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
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

-- Retain the existing transition implementation privately so fresh approvals can only
-- enter through the revision check. Existing packet requests can still replay exactly.
ALTER FUNCTION public.change_funding_application(text, uuid, text, text, integer, text, uuid, text)
  RENAME TO change_funding_application_internal;
REVOKE ALL ON FUNCTION public.change_funding_application_internal(text, uuid, text, text, integer, text, uuid, text)
FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.approve_funding_application(
  p_owner text, p_application_id uuid, p_opportunity text, p_destination text,
  p_version integer, p_request_id uuid, p_content text, p_profile_revision uuid
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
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

CREATE FUNCTION public.change_funding_application(
  p_owner text, p_application_id uuid, p_opportunity text, p_destination text,
  p_version integer, p_action text, p_request_id uuid, p_content text
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_action = 'approve' THEN
    RETURN public.approve_funding_application(
      p_owner, p_application_id, p_opportunity, p_destination, p_version, p_request_id, p_content, NULL
    );
  END IF;

  RETURN public.change_funding_application_internal(
    p_owner, p_application_id, p_opportunity, p_destination, p_version, p_action, p_request_id, p_content
  );
END;
$$;

REVOKE ALL ON FUNCTION public.change_funding_application(text, uuid, text, text, integer, text, uuid, text),
  public.confirm_application_startup(text, jsonb, uuid, uuid, boolean),
  public.approve_funding_application(text, uuid, text, text, integer, uuid, text, uuid)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.change_funding_application(text, uuid, text, text, integer, text, uuid, text),
  public.confirm_application_startup(text, jsonb, uuid, uuid, boolean),
  public.approve_funding_application(text, uuid, text, text, integer, uuid, text, uuid)
TO service_role;

COMMIT;
