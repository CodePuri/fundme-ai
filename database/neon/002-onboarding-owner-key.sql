-- The server upserts on clerk_user_id and expects one row per owner. The
-- historical replay has a lookup index but lacks the required conflict key.
LOCK TABLE public.onboarding_submissions IN ACCESS EXCLUSIVE MODE;
DO $preflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.onboarding_submissions
    WHERE clerk_user_id IS NOT NULL
    GROUP BY clerk_user_id HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate onboarding owners require reconciliation before migration 002'
      USING ERRCODE = '23505';
  END IF;
END
$preflight$;

ALTER TABLE public.onboarding_submissions
  ADD CONSTRAINT onboarding_submissions_clerk_user_id_key UNIQUE (clerk_user_id);
