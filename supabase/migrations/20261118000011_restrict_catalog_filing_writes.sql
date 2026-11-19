BEGIN;

REVOKE EXECUTE ON FUNCTION public.create_funding_application(text, text, text, text, text),
  public.approve_funding_application(text, uuid, text, text, integer, uuid, text, uuid)
FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.change_funding_application(
  p_owner text, p_application_id uuid, p_opportunity text, p_destination text,
  p_version integer, p_action text, p_request_id uuid, p_content text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_action IS NULL OR p_action NOT IN ('report', 'release') THEN
    RAISE insufficient_privilege USING MESSAGE = 'Use a published catalog version for this filing action.';
  END IF;
  RETURN public.change_funding_application_internal(
    p_owner, p_application_id, p_opportunity, p_destination, p_version, p_action, p_request_id, p_content
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.rebind_catalog_funding_application(
  p_owner text, p_application_id uuid, p_opportunity text, p_destination text,
  p_version integer, p_request_id uuid, p_content text, p_catalog_version uuid
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.assert_current_fundme_opportunity(p_opportunity, p_destination, p_catalog_version);
  RETURN public.change_funding_application_internal(
    p_owner, p_application_id, p_opportunity, p_destination, p_version, 'rebind', p_request_id, p_content
  );
END;
$$;

COMMIT;
