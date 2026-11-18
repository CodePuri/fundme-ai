BEGIN;

CREATE OR REPLACE FUNCTION public.application_snapshot(p_application_id uuid)
RETURNS jsonb
LANGUAGE sql STABLE
SET search_path = ''
AS $$
  SELECT to_jsonb(a) - 'startup_id' || jsonb_build_object(
    'packet_body', p.body,
    'packet_destination_url', p.destination_url,
    'packet_profile_revision', p.profile_revision,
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
      - 'packet_profile_revision' - 'packet_profile_confirmed_at' - 'packet_has_assessment' - 'reported_reference' - 'verified_reference'
      ORDER BY a.updated_at DESC), '[]'::jsonb)
  )
  FROM public.funding_applications a
  JOIN public.startup_profiles s ON s.id = a.startup_id
  WHERE s.clerk_user_id = p_owner;
$$;

COMMIT;
