BEGIN;

ALTER TABLE public.fundme_subscription_intents
  ADD COLUMN checkout_rejection_status integer,
  ADD COLUMN checkout_rejected_at timestamptz,
  ADD CONSTRAINT fundme_checkout_rejection_evidence CHECK (
    (status = 'checkout_rejected' AND provider_id IS NULL AND checkout_rejected_at IS NOT NULL
      AND checkout_rejection_status IS NOT NULL AND checkout_rejection_status IN (400, 422))
    OR (status <> 'checkout_rejected' AND checkout_rejected_at IS NULL AND checkout_rejection_status IS NULL)
  );

DROP INDEX public.fundme_subscription_open_intent;
CREATE UNIQUE INDEX fundme_subscription_open_intent ON public.fundme_subscription_intents(startup_id)
  WHERE status NOT IN ('checkout_rejected', 'cancelled', 'completed', 'expired');

CREATE FUNCTION public.reject_fundme_subscription_checkout(p_owner text, p_intent uuid, p_http_status integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.fundme_subscription_intents i
  SET status = 'checkout_rejected', checkout_rejection_status = p_http_status, checkout_rejected_at = clock_timestamp()
  FROM public.startup_profiles s
  WHERE i.startup_id = s.id AND s.clerk_user_id = p_owner AND i.id = p_intent
    AND i.status = 'checkout_pending' AND i.provider_id IS NULL AND p_http_status IN (400, 422);
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.bind_fundme_subscription(p_intent uuid, p_provider text, p_checkout text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE i public.fundme_subscription_intents%ROWTYPE;
BEGIN
  UPDATE public.fundme_subscription_intents SET provider_id = p_provider, checkout_url = p_checkout,
    status = CASE WHEN status = 'checkout_pending' THEN 'created' ELSE status END
  WHERE id = p_intent AND status <> 'checkout_rejected' AND (provider_id IS NULL OR provider_id = p_provider)
  RETURNING * INTO i;
  IF NOT FOUND THEN RAISE SQLSTATE 'PT409' USING MESSAGE = 'Subscription cannot be bound to this checkout.'; END IF;
  RETURN to_jsonb(i);
END;
$$;

CREATE INDEX funding_applications_receipt_queue_order ON public.funding_applications(updated_at, id)
  WHERE status = 'founder_reported';

DROP FUNCTION public.list_application_operator_queue(text);
CREATE FUNCTION public.list_application_operator_queue(p_actor text, p_after_at timestamptz, p_after_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(work) ORDER BY work.updated_at, work.id), '[]'::jsonb) FROM (
    SELECT a.id, a.startup_id, a.opportunity_name, a.opportunity_slug, a.updated_at, a.packet_version, a.status,
      COALESCE(q.state, 'review') AS review_state, q.lease_until,
      CASE WHEN q.lease_until > now() AND q.lease_actor = p_actor THEN q.lease_id END AS lease_id,
      CASE WHEN q.lease_until > now() AND q.lease_actor = p_actor THEN r.reference END AS reported_reference,
      CASE WHEN q.lease_until > now() AND q.lease_actor = p_actor THEN p.destination_url END AS destination_url
    FROM public.funding_applications a
    LEFT JOIN public.application_operator_queue q ON q.application_id = a.id
    JOIN public.application_delivery_receipts r ON r.application_id = a.id AND r.kind = 'founder_reported'
    JOIN public.application_packets p ON p.application_id = a.id AND p.version = a.packet_version
    WHERE a.status = 'founder_reported'
      AND ((p_after_at IS NULL AND p_after_id IS NULL) OR (a.updated_at, a.id) > (p_after_at, p_after_id))
    ORDER BY a.updated_at, a.id LIMIT 101
  ) work;
$$;

REVOKE ALL ON FUNCTION public.reject_fundme_subscription_checkout(text, uuid, integer),
  public.list_application_operator_queue(text, timestamptz, uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reject_fundme_subscription_checkout(text, uuid, integer),
  public.list_application_operator_queue(text, timestamptz, uuid) TO service_role;

COMMIT;
