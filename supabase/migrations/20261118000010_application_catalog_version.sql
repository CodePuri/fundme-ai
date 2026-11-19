BEGIN;

ALTER TABLE public.application_packets ADD COLUMN catalog_version uuid
  REFERENCES public.fundme_opportunity_versions(id);

CREATE FUNCTION public.assert_current_fundme_opportunity(p_slug text, p_destination text, p_version uuid)
RETURNS void LANGUAGE plpgsql SET search_path = '' AS $$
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

CREATE FUNCTION public.create_catalog_funding_application(
  p_owner text, p_opportunity text, p_name text, p_workflow text, p_destination text, p_catalog_version uuid
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.assert_current_fundme_opportunity(p_opportunity, p_destination, p_catalog_version);
  RETURN public.create_funding_application(p_owner, p_opportunity, p_name, p_workflow, p_destination);
END;
$$;

CREATE FUNCTION public.approve_catalog_funding_application(
  p_owner text, p_application_id uuid, p_opportunity text, p_destination text,
  p_version integer, p_request_id uuid, p_content text, p_profile_revision uuid, p_catalog_version uuid
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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

CREATE FUNCTION public.rebind_catalog_funding_application(
  p_owner text, p_application_id uuid, p_opportunity text, p_destination text,
  p_version integer, p_request_id uuid, p_content text, p_catalog_version uuid
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.assert_current_fundme_opportunity(p_opportunity, p_destination, p_catalog_version);
  RETURN public.change_funding_application(
    p_owner, p_application_id, p_opportunity, p_destination, p_version, 'rebind', p_request_id, p_content
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.application_snapshot(p_application_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = '' AS $$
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

REVOKE ALL ON FUNCTION public.assert_current_fundme_opportunity(text, text, uuid),
  public.create_catalog_funding_application(text, text, text, text, text, uuid),
  public.approve_catalog_funding_application(text, uuid, text, text, integer, uuid, text, uuid, uuid),
  public.rebind_catalog_funding_application(text, uuid, text, text, integer, uuid, text, uuid)
FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_catalog_funding_application(text, text, text, text, text, uuid),
  public.approve_catalog_funding_application(text, uuid, text, text, integer, uuid, text, uuid, uuid),
  public.rebind_catalog_funding_application(text, uuid, text, text, integer, uuid, text, uuid)
TO service_role;

COMMIT;
