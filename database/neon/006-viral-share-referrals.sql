-- 006: Viral Share Referral Conversions & Safe +1 Submission Credit Attribution

ALTER TABLE public.assessments
  ADD COLUMN IF NOT EXISTS share_referral_code text,
  ADD COLUMN IF NOT EXISTS referred_by_code text;

CREATE INDEX IF NOT EXISTS assessments_share_referral_code_idx
  ON public.assessments (share_referral_code)
  WHERE share_referral_code IS NOT NULL;

CREATE OR REPLACE FUNCTION public.preview_referral_code(p_identifier text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO ''
    AS $$
DECLARE
  v_norm text := lower(btrim(COALESCE(NULLIF(p_identifier, ''), 'fundme-founder')));
  v_hash bigint := 2166136261;
  v_len integer;
  v_i integer;
  v_char integer;
  v_rem bigint;
  v_out text := '';
  v_digits constant text := '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
BEGIN
  v_len := char_length(v_norm);
  IF v_len > 0 THEN
    FOR v_i IN 1..v_len LOOP
      v_char := ascii(substr(v_norm, v_i, 1));
      v_hash := ((v_hash # v_char) * 16777619::bigint) & 4294967295::bigint;
    END LOOP;
  END IF;
  v_rem := v_hash;
  IF v_rem = 0 THEN
    v_out := '0';
  ELSE
    WHILE v_rem > 0 LOOP
      v_out := substr(v_digits, (v_rem % 36)::integer + 1, 1) || v_out;
      v_rem := v_rem / 36;
    END LOOP;
  END IF;
  RETURN 'PREVIEW-' || right(lpad(v_out, 8, '0'), 8);
END;
$$;

-- Backfill existing shared assessments
UPDATE public.assessments
SET share_referral_code = public.preview_referral_code(share_token)
WHERE share_token IS NOT NULL
  AND share_referral_code IS NULL;

CREATE OR REPLACE FUNCTION public.sync_assessment_share_referral_code() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  IF NEW.share_token IS NOT NULL AND btrim(NEW.share_token) <> '' THEN
    NEW.share_referral_code := public.preview_referral_code(NEW.share_token);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS assessments_sync_share_referral_code ON public.assessments;
CREATE TRIGGER assessments_sync_share_referral_code
  BEFORE INSERT OR UPDATE OF share_token ON public.assessments
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_assessment_share_referral_code();

CREATE TABLE IF NOT EXISTS public.share_referral_conversions (
  referred_clerk_user_id text PRIMARY KEY,
  referrer_clerk_user_id text NOT NULL,
  referral_code text NOT NULL,
  claim_token text,
  grant_id uuid REFERENCES public.application_credit_grants(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS share_referral_conversions_referrer_idx
  ON public.share_referral_conversions (referrer_clerk_user_id);

ALTER TABLE public.share_referral_conversions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.share_referral_conversions FROM PUBLIC;

-- Materialize pending +1 credit once a referrer obtains a startup_profiles row
CREATE OR REPLACE FUNCTION public.materialize_pending_share_referral_credits() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_conv record;
  v_grant_id uuid;
BEGIN
  FOR v_conv IN
    SELECT referred_clerk_user_id
    FROM public.share_referral_conversions
    WHERE referrer_clerk_user_id = NEW.clerk_user_id
      AND grant_id IS NULL
    FOR UPDATE SKIP LOCKED
  LOOP
    INSERT INTO public.application_credit_grants (startup_id, credits)
    VALUES (NEW.id, 1)
    RETURNING id INTO v_grant_id;

    UPDATE public.share_referral_conversions
    SET grant_id = v_grant_id
    WHERE referred_clerk_user_id = v_conv.referred_clerk_user_id;
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS startup_profiles_materialize_referral_credits ON public.startup_profiles;
CREATE TRIGGER startup_profiles_materialize_referral_credits
  AFTER INSERT ON public.startup_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.materialize_pending_share_referral_credits();

CREATE OR REPLACE FUNCTION public.attach_assessment_referral_code(
  p_claim_token text,
  p_referral_code text
) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_clean_token text := NULLIF(btrim(COALESCE(p_claim_token, '')), '');
  v_clean_code text := NULLIF(left(btrim(COALESCE(p_referral_code, '')), 80), '');
BEGIN
  IF v_clean_token IS NULL OR v_clean_code IS NULL THEN
    RETURN jsonb_build_object('ok', false);
  END IF;

  UPDATE public.assessments
  SET referred_by_code = v_clean_code
  WHERE claim_token = v_clean_token
    AND referred_by_code IS NULL;

  RETURN jsonb_build_object('ok', FOUND);
END;
$$;

CREATE OR REPLACE FUNCTION public.record_share_referral_conversion(
  p_referral_code text,
  p_referred_user_id text,
  p_claim_token text DEFAULT NULL
) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_referred_id text := NULLIF(btrim(COALESCE(p_referred_user_id, '')), '');
  v_claim_token text := NULLIF(btrim(COALESCE(p_claim_token, '')), '');
  v_raw_code text := NULLIF(left(btrim(COALESCE(p_referral_code, '')), 80), '');
  v_code text;
  v_referrer_id text;
  v_referrer_startup_id uuid;
  v_grant_id uuid;
BEGIN
  IF v_referred_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 'missing_referred_user');
  END IF;

  IF v_raw_code IS NULL AND v_claim_token IS NOT NULL THEN
    SELECT NULLIF(btrim(referred_by_code), '')
    INTO v_raw_code
    FROM public.assessments
    WHERE claim_token = v_claim_token
      AND (clerk_user_id IS NULL OR clerk_user_id = v_referred_id)
    LIMIT 1;
  END IF;

  IF v_raw_code IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 'missing_referral_code');
  END IF;

  v_code := upper(v_raw_code);

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_referred_id, 491230184123));

  IF EXISTS (
    SELECT 1
    FROM public.share_referral_conversions
    WHERE referred_clerk_user_id = v_referred_id
  ) THEN
    RETURN jsonb_build_object('ok', true, 'status', 'already_converted', 'credited', false);
  END IF;

  -- Map referral code from claimed assessments (share_referral_code, share_token, or clerk_user_id)
  SELECT a.clerk_user_id INTO v_referrer_id
  FROM public.assessments a
  WHERE a.clerk_user_id IS NOT NULL
    AND (
      upper(a.share_referral_code) = v_code
      OR a.share_token = v_raw_code
      OR (a.share_token IS NOT NULL AND public.preview_referral_code(a.share_token) = v_code)
      OR public.preview_referral_code(a.clerk_user_id) = v_code
      OR a.clerk_user_id = v_raw_code
    )
  ORDER BY a.shared_at DESC NULLS LAST, a.created_at DESC
  LIMIT 1;

  IF v_referrer_id IS NULL THEN
    SELECT s.clerk_user_id INTO v_referrer_id
    FROM public.startup_profiles s
    WHERE s.clerk_user_id = v_raw_code
       OR public.preview_referral_code(s.clerk_user_id) = v_code
    LIMIT 1;
  END IF;

  IF v_referrer_id IS NULL THEN
    SELECT f.clerk_user_id INTO v_referrer_id
    FROM public.founder_profiles f
    WHERE f.clerk_user_id = v_raw_code
       OR public.preview_referral_code(f.clerk_user_id) = v_code
    LIMIT 1;
  END IF;

  IF v_referrer_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 'invalid_referral_code');
  END IF;

  IF v_referrer_id = v_referred_id THEN
    RETURN jsonb_build_object('ok', false, 'status', 'self_referral_blocked');
  END IF;

  SELECT id INTO v_referrer_startup_id
  FROM public.startup_profiles
  WHERE clerk_user_id = v_referrer_id;

  IF v_referrer_startup_id IS NOT NULL THEN
    INSERT INTO public.application_credit_grants (startup_id, credits)
    VALUES (v_referrer_startup_id, 1)
    RETURNING id INTO v_grant_id;
  END IF;

  INSERT INTO public.share_referral_conversions (
    referred_clerk_user_id,
    referrer_clerk_user_id,
    referral_code,
    claim_token,
    grant_id
  ) VALUES (
    v_referred_id,
    v_referrer_id,
    v_code,
    v_claim_token,
    v_grant_id
  );

  RETURN jsonb_build_object(
    'ok', true,
    'status', CASE WHEN v_grant_id IS NOT NULL THEN 'credited' ELSE 'pending_profile_credit' END,
    'credited', v_grant_id IS NOT NULL,
    'grantId', v_grant_id,
    'referrerClerkUserId', v_referrer_id
  );
END;
$$;

-- Include verified share referral conversions inside rpc_get_referral_stats while keeping exact return key contract
CREATE OR REPLACE FUNCTION public.rpc_get_referral_stats(p_clerk_user_id text, p_origin text DEFAULT 'https://tryfundme.in')
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT jsonb_build_object(
    'referralCount', (
      SELECT count(DISTINCT referred_id) FROM (
        SELECT r.referred_clerk_user_id AS referred_id
        FROM public.referrals r
        WHERE r.referrer_clerk_user_id = p_clerk_user_id
          AND r.referred_clerk_user_id <> p_clerk_user_id
          AND r.status = 'signed_up'
        UNION ALL
        SELECT c.referred_clerk_user_id AS referred_id
        FROM public.share_referral_conversions c
        WHERE c.referrer_clerk_user_id = p_clerk_user_id
          AND c.referred_clerk_user_id <> p_clerk_user_id
      ) combined
    )
  )
$$;

REVOKE ALL ON FUNCTION
  public.preview_referral_code(text),
  public.sync_assessment_share_referral_code(),
  public.materialize_pending_share_referral_credits(),
  public.attach_assessment_referral_code(text, text),
  public.record_share_referral_conversion(text, text, text),
  public.rpc_get_referral_stats(text, text)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.preview_referral_code(text) TO fundme_runtime;
GRANT EXECUTE ON FUNCTION public.attach_assessment_referral_code(text, text) TO fundme_runtime;
GRANT EXECUTE ON FUNCTION public.record_share_referral_conversion(text, text, text) TO fundme_runtime;
GRANT EXECUTE ON FUNCTION public.rpc_get_referral_stats(text, text) TO fundme_runtime;
