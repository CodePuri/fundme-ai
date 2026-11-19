-- Keep an assessment token's save and claim operations in one transaction
-- sequence. A row lock alone cannot protect a token that has no row yet.
-- Both routines take the same advisory lock before reading the owner.


CREATE OR REPLACE FUNCTION public.rpc_claim_assessment(p_clerk_user_id text, p_claim_token text, p_user_email text DEFAULT NULL::text, p_user_name text DEFAULT NULL::text) RETURNS jsonb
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

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_claim_token, 6085920703241126122));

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

CREATE OR REPLACE FUNCTION public.rpc_save_assessment(p_claim_token text, p_clerk_user_id text, p_founder_name text, p_startup_name text, p_website_url text, p_report jsonb, p_raw_session jsonb DEFAULT NULL::jsonb) RETURNS jsonb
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

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_claim_token, 6085920703241126122));

  SELECT id, clerk_user_id, claim_status INTO v_existing
  FROM public.assessments
  WHERE claim_token = p_claim_token;

  IF FOUND AND v_existing.clerk_user_id IS NOT NULL AND v_existing.clerk_user_id IS DISTINCT FROM p_clerk_user_id THEN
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
