BEGIN;

ALTER TABLE public.fundme_subscription_intents
  DROP CONSTRAINT fundme_checkout_rejection_evidence,
  ADD CONSTRAINT fundme_checkout_rejection_evidence CHECK (
    (status = 'checkout_rejected' AND provider_id IS NULL AND checkout_rejected_at IS NOT NULL
      AND checkout_rejection_status IS NOT NULL AND checkout_rejection_status IN (400, 401, 403, 422))
    OR (status <> 'checkout_rejected' AND checkout_rejected_at IS NULL AND checkout_rejection_status IS NULL)
  );

CREATE OR REPLACE FUNCTION public.reject_fundme_subscription_checkout(p_owner text, p_intent uuid, p_http_status integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.fundme_subscription_intents i
  SET status = 'checkout_rejected', checkout_rejection_status = p_http_status, checkout_rejected_at = clock_timestamp()
  FROM public.startup_profiles s
  WHERE i.startup_id = s.id AND s.clerk_user_id = p_owner AND i.id = p_intent
    AND i.status = 'checkout_pending' AND i.provider_id IS NULL AND p_http_status IN (400, 401, 403, 422);
  RETURN FOUND;
END;
$$;

COMMIT;
