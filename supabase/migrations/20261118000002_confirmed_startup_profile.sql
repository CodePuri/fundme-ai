-- Keep the founder-confirmed snapshot private and independent of assessment upserts.
ALTER TABLE public.startup_profiles
  ADD COLUMN confirmed_application_profile jsonb
    CHECK (confirmed_application_profile IS NULL OR jsonb_typeof(confirmed_application_profile) = 'object');

REVOKE ALL PRIVILEGES ON TABLE public.startup_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON TABLE public.startup_profiles TO service_role;
