CREATE TABLE public.fundme_referral_sources (
  code uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('partner', 'calendar')),
  label text NOT NULL CHECK (length(btrim(label)) BETWEEN 1 AND 100),
  owner text NOT NULL CHECK (length(owner) BETWEEN 1 AND 150),
  issued_by text NOT NULL CHECK (length(issued_by) BETWEEN 1 AND 150),
  created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);
CREATE TABLE public.fundme_referral_attributions (
  founder text PRIMARY KEY CHECK (length(founder) BETWEEN 1 AND 150),
  code uuid NOT NULL REFERENCES public.fundme_referral_sources (code),
  opted_in_at timestamptz NOT NULL DEFAULT statement_timestamp()
);
ALTER TABLE public.fundme_referral_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundme_referral_attributions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.fundme_referral_sources, public.fundme_referral_attributions FROM PUBLIC;

CREATE FUNCTION public.issue_fundme_referral(p_actor text, p_kind text, p_label text, p_owner text) RETURNS uuid
LANGUAGE sql SECURITY DEFINER SET search_path TO '' AS $$
  INSERT INTO public.fundme_referral_sources (kind, label, owner, issued_by)
  VALUES (p_kind, btrim(p_label), p_owner, p_actor)
  RETURNING code
$$;

CREATE FUNCTION public.accept_fundme_referral(p_founder text, p_code uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
  v_existing uuid;
BEGIN
  IF p_founder IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.fundme_referral_sources
    WHERE code = p_code AND owner <> p_founder AND issued_by <> p_founder
  ) THEN
    RETURN 'ineligible';
  END IF;

  INSERT INTO public.fundme_referral_attributions (founder, code)
  VALUES (p_founder, p_code) ON CONFLICT (founder) DO NOTHING;

  SELECT code INTO v_existing FROM public.fundme_referral_attributions WHERE founder = p_founder;
  RETURN CASE WHEN v_existing = p_code THEN 'recorded' ELSE 'already_attributed' END;
END;
$$;

-- Historical Preview rows remain available to the owner for reconciliation.
-- Their loose associations are not a source of new conversions or priority.
REVOKE EXECUTE ON FUNCTION public.rpc_record_referral_signup(text,text,text) FROM fundme_runtime;
CREATE OR REPLACE FUNCTION public.rpc_get_referral_stats(p_clerk_user_id text, p_origin text DEFAULT 'https://tryfundme.in')
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT jsonb_build_object('referralCount', count(DISTINCT r.referred_clerk_user_id))
  FROM public.referrals r
  WHERE r.referrer_clerk_user_id = p_clerk_user_id 
    AND r.referred_clerk_user_id <> p_clerk_user_id AND r.status = 'signed_up'
$$;

CREATE FUNCTION public.get_fundme_operations_metrics(p_fixture_owners text[], p_fixture_billing_accounts text[], p_fixture_environment boolean)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
WITH
  -- Every customer-side result is scoped through this owner gate.
  startups AS MATERIALIZED (
    SELECT id, clerk_user_id, confirmed_application_profile IS NOT NULL AS confirmed
    FROM public.startup_profiles
    WHERE p_fixture_environment IS FALSE AND NOT clerk_user_id = ANY(p_fixture_owners)
  ),
  applications AS MATERIALIZED (
    SELECT a.id, a.startup_id, a.status, f.recorded_at AS reported_at,
      CASE WHEN a.status = 'delivery_verified' AND v.packet_version = a.packet_version THEN v.recorded_at END AS verified_at
    FROM public.funding_applications a JOIN startups s ON s.id = a.startup_id
    LEFT JOIN public.application_delivery_receipts f ON f.application_id = a.id AND f.kind = 'founder_reported'
    LEFT JOIN public.application_delivery_receipts v ON v.application_id = a.id AND v.kind = 'verified'
  ),
  application_stages AS (
    SELECT
      count(DISTINCT e.application_id) FILTER (WHERE e.event = 'packet_approved') AS approved,
      count(*) FILTER (WHERE e.event = 'credit_reserved') AS reservations,
      count(*) FILTER (WHERE e.event = 'credit_released') AS releases,
      count(*) FILTER (WHERE e.event = 'credit_consumed') AS consumptions
    FROM public.application_audit_events e JOIN applications a ON a.id = e.application_id
  ),
  credit_balance AS (
    SELECT count(*) FILTER (WHERE e.consumed_at IS NULL) AS reserved,
      count(*) FILTER (WHERE e.consumed_at IS NOT NULL AND e.grant_id IS NULL) AS free_consumed,
      count(*) FILTER (WHERE e.consumed_at IS NOT NULL AND e.grant_id IS NOT NULL) AS grant_consumed
    FROM public.application_credit_entitlements e JOIN startups s ON s.id = e.startup_id
  ),
  subscriptions AS MATERIALIZED (
    SELECT i.* FROM public.fundme_subscription_intents i JOIN startups s ON s.id = i.startup_id
    WHERE NOT i.account_id = ANY(p_fixture_billing_accounts)
  ),
  topups AS MATERIALIZED (
    SELECT t.* FROM public.fundme_topup_intents t JOIN startups s ON s.id = t.startup_id
    WHERE NOT t.account_id = ANY(p_fixture_billing_accounts)
  ),
  paid_cycles AS MATERIALIZED (
    SELECT i.id, i.startup_id, i.account_id, i.currency, i.amount, g.payment_id, g.starts_at, g.revoked_at,
      dense_rank() OVER (PARTITION BY i.id ORDER BY g.starts_at) AS cycle
    FROM subscriptions i JOIN public.application_credit_grants g ON g.subscription_id = i.id
    JOIN public.fundme_subscription_payments p ON p.subscription_id = i.id
      AND p.payment_id = g.payment_id AND p.invoice_id = g.invoice_id
  ),
  paid_amounts AS (
    SELECT account_id, currency, amount, payment_id FROM paid_cycles
    UNION ALL
    SELECT t.account_id, t.currency, t.amount, g.payment_id
    FROM topups t JOIN public.application_credit_grants g ON g.topup_id = t.id AND g.payment_id IS NOT NULL
  ),
  refunds AS MATERIALIZED (
    -- Refunds can arrive after binding a subscription payment but before its grant commits.
    SELECT i.currency, r.refund_id, r.account_id, r.amount
    FROM public.fundme_billing_refunds r
    JOIN public.fundme_subscription_payments p ON p.payment_id = r.payment_id
    JOIN subscriptions i ON i.id = p.subscription_id AND i.account_id = r.account_id
    UNION
    SELECT p.currency, r.refund_id, r.account_id, r.amount
    FROM public.fundme_billing_refunds r JOIN paid_amounts p ON p.payment_id = r.payment_id AND p.account_id = r.account_id
  ),
  currency_amounts AS (
    SELECT currency, sum(gross)::text AS gross, sum(refunded)::text AS refunded
    FROM (
      SELECT currency, amount AS gross, 0 AS refunded FROM paid_amounts
      UNION ALL
      SELECT currency, 0, amount FROM refunds
    ) amounts GROUP BY currency
  ),
  referral_outcomes AS MATERIALIZED (
    SELECT src.kind, src.code, src.label,
      count(a.founder) AS opted_in,
      count(verified.filed_at) AS verified_filing,
      count(*) FILTER (WHERE verified.filed_at IS NOT NULL AND EXISTS (
        SELECT 1 FROM paid_cycles pc WHERE pc.startup_id = s.id AND pc.cycle > 1 AND pc.revoked_at IS NULL
          AND pc.starts_at >= verified.filed_at
          AND EXISTS (
            SELECT 1 FROM paid_cycles preceding
            WHERE preceding.id = pc.id AND preceding.cycle < pc.cycle
              AND preceding.revoked_at IS NULL
          )
      )) AS paid_renewal
    FROM public.fundme_referral_sources src
    LEFT JOIN public.fundme_referral_attributions a ON a.code = src.code AND p_fixture_environment IS FALSE
      AND NOT a.founder = ANY(p_fixture_owners)
    LEFT JOIN startups s ON s.clerk_user_id = a.founder
    LEFT JOIN LATERAL (
      SELECT min(app.verified_at) AS filed_at FROM applications app
      WHERE app.startup_id = s.id AND app.verified_at >= a.opted_in_at
    ) verified ON true
    WHERE p_fixture_environment IS FALSE AND NOT src.owner = ANY(p_fixture_owners)
      AND NOT src.issued_by = ANY(p_fixture_owners)
    GROUP BY src.kind, src.code, src.label
  ),
  referral_totals AS (
    SELECT kinds.kind, jsonb_build_object(
      'optedIn', COALESCE(sum(o.opted_in), 0),
      'verifiedFiling', COALESCE(sum(o.verified_filing), 0),
      'paidRenewal', COALESCE(sum(o.paid_renewal), 0)
    ) AS totals
    FROM (VALUES ('partner'), ('calendar')) kinds(kind)
    LEFT JOIN referral_outcomes o ON o.kind = kinds.kind GROUP BY kinds.kind
  ),
  inventory AS (
    SELECT c.first_published_at, c.stale, v.record->'intake'->>'status' AS source_status,
      NULLIF(v.record->>'checkedAt', '')::timestamptz AS checked_at,
      NULLIF(v.record->'intake'->>'recheckBy', '')::timestamptz AS recheck_by,
      (NULLIF(v.record->'intake'->>'deadlineDate', '')::date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata' AS closes_at,
      COALESCE(v.record->'intake'->>'url' LIKE 'https://%', false) AS has_destination,
      COALESCE(p.paused, false) AS paused
    FROM public.fundme_opportunity_cycles c
    JOIN public.fundme_opportunity_versions v ON v.id = c.active_version
    LEFT JOIN public.application_destination_pauses p ON p.slug = c.slug
  ),
  inventory_freshness AS (
    SELECT inventory.*, COALESCE(
      NOT stale AND checked_at <= statement_timestamp()
      AND checked_at > statement_timestamp() - interval '720 hours'
      AND (recheck_by IS NULL OR recheck_by > statement_timestamp()), false
    ) AS fresh FROM inventory
  ),
  inventory_qualification AS (
    SELECT *, fresh AND source_status = 'open' AND has_destination AND NOT paused
      AND (closes_at IS NULL OR closes_at > statement_timestamp()) AS qualified
    FROM inventory_freshness
  ),
  email_states AS (
    SELECT state, count(*) AS count FROM public.fundme_email_jobs
    WHERE p_fixture_environment IS FALSE AND NOT owner = ANY(p_fixture_owners) GROUP BY state
  ),
  email_delivery_failures AS (
    SELECT failure, count(*) AS count FROM public.fundme_email_jobs
    WHERE p_fixture_environment IS FALSE AND NOT owner = ANY(p_fixture_owners)
      AND failure IN ('hard_bounce', 'spam') GROUP BY failure
  ),
  assessment_email_states AS (
    SELECT COALESCE(d.outcome, 'awaiting_provider') AS state, count(*) AS count
    FROM public.fundme_assessment_email_dispatches d JOIN public.assessments a ON a.id = d.assessment_id
    WHERE p_fixture_environment IS FALSE AND a.clerk_user_id IS NOT NULL
      AND NOT a.clerk_user_id = ANY(p_fixture_owners) GROUP BY d.outcome
  )
SELECT jsonb_build_object(
  'fixtureEnvironment', p_fixture_environment,
  'inventory', (SELECT jsonb_build_object(
    'published', count(*), 'qualified', count(*) FILTER (WHERE qualified),
    'qualifiedFirstPublishedLast30Days', count(*) FILTER (WHERE qualified AND first_published_at >= statement_timestamp() - interval '720 hours'),
    'needsRecheck', count(*) FILTER (WHERE NOT fresh), 'paused', count(*) FILTER (WHERE paused),
    'oldestSourceCheck', min(checked_at), 'latestSourceCheck', max(checked_at)
  ) FROM inventory_qualification),
  'applications', (SELECT jsonb_build_object(
    'confirmedProfiles', (SELECT count(*) FROM startups WHERE confirmed),
    'created', count(*), 'approved', (SELECT approved FROM application_stages),
    'founderReported', count(reported_at), 'verified', count(verified_at),
    'failed', count(*) FILTER (WHERE status = 'delivery_failed'),
    'queued', count(*) FILTER (WHERE status = 'founder_reported' AND reported_at IS NOT NULL),
    'oldestQueueSeconds', floor(extract(epoch FROM statement_timestamp() -
      min(reported_at) FILTER (WHERE status = 'founder_reported'))),
    'averageVerificationElapsedSeconds', floor(extract(epoch FROM avg(verified_at - reported_at))),
    'activeLaborMinutes', NULL::numeric
  ) FROM applications),
  'credits', (SELECT jsonb_build_object(
    'reserved', b.reserved, 'freeConsumed', b.free_consumed, 'grantConsumed', b.grant_consumed,
    'reservationEvents', s.reservations, 'releaseEvents', s.releases, 'consumptionEvents', s.consumptions
  ) FROM credit_balance b CROSS JOIN application_stages s),
  'billing', jsonb_build_object(
    'intents', (SELECT count(*) FROM subscriptions),
    'paidSubscriptions', (SELECT count(DISTINCT id) FROM paid_cycles),
    'paidRenewals', (SELECT count(*) FROM paid_cycles WHERE cycle > 1 AND revoked_at IS NULL),
    'paidTopups', (SELECT count(*) FROM topups t
      WHERE EXISTS (SELECT 1 FROM public.application_credit_grants g WHERE g.topup_id = t.id AND g.payment_id IS NOT NULL)),
    'refunds', (SELECT count(*) FROM refunds),
    'cancellationsRequested', (SELECT count(*) FROM subscriptions WHERE cancel_requested_at IS NOT NULL),
    'cancellationsScheduled', (SELECT count(*) FROM subscriptions WHERE cancel_scheduled),
    'cancelled', (SELECT count(*) FROM subscriptions WHERE status = 'cancelled'),
    'cancellationUnknown', (SELECT count(*) FROM subscriptions WHERE cancel_dispatch_state = 'unknown'
      AND NOT cancel_scheduled AND status NOT IN ('cancelled', 'completed', 'expired')),
    'currencies', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'currency', currency, 'grossMinor', gross, 'refundedMinor', refunded
    ) ORDER BY currency), '[]'::jsonb) FROM currency_amounts),
    'renewalRate', NULL::numeric, 'churnRate', NULL::numeric
  ),
  'email', jsonb_build_object(
    'outbox', (SELECT COALESCE(jsonb_object_agg(state, count), '{}'::jsonb) FROM email_states),
    'deliveryFailures', (SELECT COALESCE(jsonb_object_agg(failure, count), '{}'::jsonb) FROM email_delivery_failures),
    'assessmentDispatches', (SELECT COALESCE(jsonb_object_agg(state, count), '{}'::jsonb) FROM assessment_email_states),
    'providerCost', NULL::numeric
  ),
  'referrals', (SELECT jsonb_object_agg(kind, totals) FROM referral_totals),
  'referralSources', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'kind', kind, 'label', label, 'optedIn', opted_in, 'verifiedFiling', verified_filing, 'paidRenewal', paid_renewal
  ) ORDER BY kind, label, code), '[]'::jsonb) FROM referral_outcomes)
)
$$;

REVOKE ALL ON FUNCTION public.issue_fundme_referral(text,text,text,text), public.accept_fundme_referral(text,uuid),
  public.get_fundme_operations_metrics(text[],text[],boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.issue_fundme_referral(text,text,text,text), public.accept_fundme_referral(text,uuid),
  public.get_fundme_operations_metrics(text[],text[],boolean) TO fundme_runtime;
