BEGIN;

CREATE TABLE public.fundme_opportunity_cycles (
  slug text PRIMARY KEY CHECK (length(slug) <= 120 AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  program_key text NOT NULL,
  cycle_key text NOT NULL,
  first_published_at timestamptz NOT NULL,
  active_version uuid,
  stale boolean NOT NULL DEFAULT false,
  UNIQUE (program_key, cycle_key)
);

CREATE TABLE public.fundme_opportunity_aliases (
  alias text PRIMARY KEY,
  slug text NOT NULL REFERENCES public.fundme_opportunity_cycles(slug)
);

CREATE TABLE public.fundme_opportunity_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL REFERENCES public.fundme_opportunity_cycles(slug),
  prior_version uuid REFERENCES public.fundme_opportunity_versions(id),
  record jsonb NOT NULL,
  evidence jsonb NOT NULL,
  published_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (slug, id)
);

ALTER TABLE public.fundme_opportunity_cycles ADD CONSTRAINT fundme_opportunity_active_version
  FOREIGN KEY (slug, active_version) REFERENCES public.fundme_opportunity_versions(slug, id);

CREATE TABLE public.fundme_opportunity_audit (
  request_id uuid PRIMARY KEY,
  actor text NOT NULL,
  slug text NOT NULL REFERENCES public.fundme_opportunity_cycles(slug),
  action text NOT NULL CHECK (action IN ('publish', 'recheck')),
  version uuid NOT NULL REFERENCES public.fundme_opportunity_versions(id),
  details jsonb NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX fundme_opportunity_version_history ON public.fundme_opportunity_versions(slug, published_at DESC);
CREATE INDEX fundme_opportunity_audit_history ON public.fundme_opportunity_audit(slug, recorded_at DESC);

ALTER TABLE public.fundme_opportunity_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundme_opportunity_aliases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundme_opportunity_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fundme_opportunity_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fundme_opportunity_cycles, public.fundme_opportunity_aliases,
  public.fundme_opportunity_versions, public.fundme_opportunity_audit FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.read_fundme_opportunity_catalog()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT COALESCE(jsonb_agg(v.record || jsonb_build_object(
     'catalogVersion', v.id, 'catalogProgramKey', c.program_key,
    'catalogSeed', COALESCE(v.evidence->>'origin' = 'reviewed-inventory', false),
    'stale', c.stale, 'firstPublishedAt', c.first_published_at
  ) ORDER BY c.first_published_at, c.slug), '[]'::jsonb)
  FROM public.fundme_opportunity_cycles c
  JOIN public.fundme_opportunity_versions v ON v.id = c.active_version;
$$;

CREATE FUNCTION public.read_fundme_opportunity_history(p_slug text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'programKey', c.program_key, 'cycleKey', c.cycle_key, 'version', c.active_version, 'stale', c.stale,
    'versions', (SELECT COALESCE(jsonb_agg(to_jsonb(v) ORDER BY published_at DESC, id), '[]'::jsonb)
      FROM (SELECT * FROM public.fundme_opportunity_versions WHERE slug = p_slug ORDER BY published_at DESC, id LIMIT 20) v),
    'audit', (SELECT COALESCE(jsonb_agg(to_jsonb(a) ORDER BY recorded_at DESC, request_id), '[]'::jsonb)
      FROM (SELECT * FROM public.fundme_opportunity_audit WHERE slug = p_slug ORDER BY recorded_at DESC, request_id LIMIT 20) a)
  ) FROM public.fundme_opportunity_cycles c WHERE c.slug = p_slug;
$$;

CREATE FUNCTION public.publish_fundme_opportunity(
  p_actor text, p_request uuid, p_slug text, p_expected uuid, p_record jsonb, p_evidence jsonb
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  c public.fundme_opportunity_cycles%ROWTYPE;
  a public.fundme_opportunity_audit%ROWTYPE;
  v_version uuid;
  v_now timestamptz := clock_timestamp();
  v_details jsonb := jsonb_build_object('expected', p_expected, 'record', p_record, 'evidence', p_evidence);
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_slug, 819));
  SELECT * INTO a FROM public.fundme_opportunity_audit WHERE request_id = p_request;
  IF FOUND THEN
    IF a.actor = p_actor AND a.slug = p_slug AND a.action = 'publish' AND a.details = v_details THEN
      RETURN jsonb_build_object('version', a.version);
    END IF;
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'This catalog request has already been used.';
  END IF;

  IF ((p_record->>'slug') IS DISTINCT FROM p_slug AND NOT EXISTS (
      SELECT 1 FROM public.fundme_opportunity_aliases WHERE alias = p_record->>'slug' AND slug = p_slug
    )) OR p_evidence->>'sourceUrl' IS DISTINCT FROM p_record->>'sourceUrl'
    OR (p_evidence->>'reviewedAt') IS DISTINCT FROM (p_record->>'checkedAt')
    OR NOT COALESCE((p_record->>'checkedAt')::timestamptz BETWEEN v_now - interval '30 days' AND v_now, false)
    OR NOT COALESCE(length(p_evidence->>'excerpt') BETWEEN 20 AND 4000, false)
    OR NOT COALESCE(length(p_evidence->>'programKey') BETWEEN 1 AND 120 AND p_evidence->>'programKey' ~ '^[a-z0-9]+(-[a-z0-9]+)*$', false)
    OR NOT COALESCE(length(p_evidence->>'cycleKey') BETWEEN 1 AND 120 AND p_evidence->>'cycleKey' ~ '^[a-z0-9]+(-[a-z0-9]+)*$', false)
    OR NOT COALESCE(p_record->>'sourceUrl' LIKE 'https://%', false)
    OR NOT COALESCE(p_record->'intake'->>'status' IN ('open', 'closed', 'unknown'), false)
    OR (p_record->'intake'->>'status' = 'open' AND NOT COALESCE(p_record->'intake'->>'url' LIKE 'https://%', false))
  THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'Publish requires dated official program and cycle evidence.';
  END IF;

  SELECT * INTO c FROM public.fundme_opportunity_cycles WHERE slug = p_slug;
  IF FOUND THEN
    IF c.program_key IS DISTINCT FROM p_evidence->>'programKey' OR c.cycle_key IS DISTINCT FROM p_evidence->>'cycleKey'
      OR c.active_version IS DISTINCT FROM p_expected OR p_record->>'slug' IS DISTINCT FROM (
        SELECT record->>'slug' FROM public.fundme_opportunity_versions WHERE id = c.active_version
      ) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'The catalog cycle changed. Reload it before publishing.';
    END IF;
    IF (p_record->>'checkedAt')::timestamptz < (
      SELECT (record->>'checkedAt')::timestamptz
      FROM public.fundme_opportunity_versions WHERE id = c.active_version
    ) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'Use evidence reviewed at or after the previous version.';
    END IF;
    IF c.stale AND EXISTS (
      SELECT 1 FROM public.fundme_opportunity_audit
      WHERE slug = p_slug AND version = c.active_version AND action = 'recheck' AND details->>'ok' = 'false'
        AND recorded_at > (p_record->>'checkedAt')::timestamptz
    ) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'Review the official evidence again after the failed source check.';
    END IF;
  ELSE
    PERFORM pg_advisory_xact_lock(hashtextextended(p_evidence->>'programKey', 820));
    IF p_expected IS NOT NULL OR EXISTS (SELECT 1 FROM public.fundme_opportunity_aliases WHERE alias = p_slug)
      OR EXISTS (SELECT 1 FROM public.fundme_opportunity_aliases WHERE alias = p_evidence->>'programKey')
    THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'Use the existing canonical program or cycle identifier.';
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.fundme_opportunity_cycles prior
      JOIN public.fundme_opportunity_versions v ON v.id = prior.active_version
      WHERE prior.program_key = p_evidence->>'programKey'
        AND lower(btrim(v.evidence->>'excerpt')) = lower(btrim(p_evidence->>'excerpt'))
    ) THEN
      RAISE SQLSTATE 'PT409' USING MESSAGE = 'Use official evidence that identifies this separate application cycle.';
    END IF;
    INSERT INTO public.fundme_opportunity_cycles(slug, program_key, cycle_key, first_published_at)
    VALUES (p_slug, p_evidence->>'programKey', p_evidence->>'cycleKey', v_now);
  END IF;

  INSERT INTO public.fundme_opportunity_versions(slug, prior_version, record, evidence)
  VALUES (p_slug, p_expected, p_record, p_evidence) RETURNING id INTO v_version;
  UPDATE public.fundme_opportunity_cycles SET active_version = v_version, stale = false WHERE slug = p_slug;
  INSERT INTO public.fundme_opportunity_audit(request_id, actor, slug, action, version, details)
  VALUES (p_request, p_actor, p_slug, 'publish', v_version, v_details);
  RETURN jsonb_build_object('version', v_version);
EXCEPTION WHEN unique_violation THEN
  RAISE SQLSTATE 'PT409' USING MESSAGE = 'This program cycle or catalog request already exists.';
END;
$$;

CREATE FUNCTION public.recheck_fundme_opportunity(
  p_actor text, p_request uuid, p_slug text, p_expected uuid, p_observation jsonb
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  a public.fundme_opportunity_audit%ROWTYPE;
  v_source text;
  v_ok boolean := COALESCE((p_observation->>'ok')::boolean, false);
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_slug, 819));
  SELECT * INTO a FROM public.fundme_opportunity_audit WHERE request_id = p_request;
  IF FOUND THEN
    IF a.actor = p_actor AND a.slug = p_slug AND a.action = 'recheck' AND a.version = p_expected THEN
      RETURN a.details;
    END IF;
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'This catalog request has already been used.';
  END IF;

  SELECT v.record->>'sourceUrl' INTO v_source
  FROM public.fundme_opportunity_cycles c JOIN public.fundme_opportunity_versions v ON v.id = c.active_version
  WHERE c.slug = p_slug AND c.active_version = p_expected;
  IF NOT FOUND OR v_source IS DISTINCT FROM p_observation->>'sourceUrl' THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'The catalog version changed during recheck. Reload it to continue.';
  END IF;

  -- Observations have no authority to change a published source, availability, or verification time.
  IF NOT v_ok THEN
    UPDATE public.fundme_opportunity_cycles SET stale = true WHERE slug = p_slug;
  END IF;
  INSERT INTO public.fundme_opportunity_audit(request_id, actor, slug, action, version, details)
  VALUES (p_request, p_actor, p_slug, 'recheck', p_expected, p_observation);
  RETURN p_observation;
EXCEPTION WHEN unique_violation THEN
  RAISE SQLSTATE 'PT409' USING MESSAGE = 'This catalog request has already been used.';
END;
$$;

REVOKE ALL ON FUNCTION public.read_fundme_opportunity_catalog(), public.read_fundme_opportunity_history(text),
  public.publish_fundme_opportunity(text, uuid, text, uuid, jsonb, jsonb),
  public.recheck_fundme_opportunity(text, uuid, text, uuid, jsonb)
FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.read_fundme_opportunity_catalog(), public.read_fundme_opportunity_history(text),
  public.publish_fundme_opportunity(text, uuid, text, uuid, jsonb, jsonb),
  public.recheck_fundme_opportunity(text, uuid, text, uuid, jsonb)
TO service_role;

-- Seed from lib/opportunities/official-inventory.json. The original audit remains immutable.
DO $seed$
DECLARE
  r jsonb;
  v_slug text;
  v_version uuid;
  v_first_published timestamptz := '2026-11-19T00:00:00+05:30';
BEGIN
  FOR r IN SELECT value FROM jsonb_array_elements(
    $inventory$[
      {"slug":"y-combinator","name":"Y Combinator","kind":"accelerator","location":"Global applicants; San Francisco, California, United States in person","stage":"Idea through early growth","eligibility":"Any startup worldwide can apply. Solo founders and unincorporated teams can apply. Full-time commitment and qualifying parent jurisdiction apply upon participation.","sourceUrl":"https://www.ycombinator.com/apply","additionalSourceUrls":["https://www.ycombinator.com/faq"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"web_portal","url":"https://apply.ycombinator.com/","status":"open","window":"Winter 2027 regular deadline passed November 2, 2026 at 8 p.m. Pacific. YC explicitly continues to accept late applications."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"y-combinator","workflow":"yc-w26"},
      {"slug":"antler-india","name":"Antler India","kind":"accelerator","location":"India; Bengaluru office; program location varies","stage":"Idea, prototype, early users","eligibility":"India team works with founders at the earliest stages. Confirm route-specific requirements for residency or direct investment.","sourceUrl":"https://www.antler.co/location/india","additionalSourceUrls":["https://www.antler.co/cohort-start-dates"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"program_page","url":"https://www.antler.co/location/india","status":"unknown","window":"Official site lists application paths but a current India residency deadline was not verified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"antler-india","workflow":"antler-india"},
      {"slug":"techstars","name":"Techstars Anywhere Accelerator","kind":"accelerator","location":"Remote-first in North American time zones with three in-person offsites; international applications generally allowed","stage":"Early stage","eligibility":"Domain-expert founders building technology. Anywhere is structured for companies in North American time zones, so confirm schedule fit for India-based teams.","sourceUrl":"https://www.techstars.com/accelerators/anywhere","additionalSourceUrls":["https://help.techstars.com/support/solutions/articles/4000207088-can-i-apply-to-techstars-programs-not-in-my-country-can-you-help-with-visa-or-immigration-issues-"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"web_portal","url":"https://apply.techstars.com/","status":"unknown","window":"August 24 to November 18, 2026. At time checked it was November 19 IST and still November 18 in North America. Final cutoff hour and time zone are unpublished."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"techstars","workflow":"techstars-mumbai"},
      {"slug":"startup-india-seed-fund","name":"Startup India Seed Fund Scheme","kind":"grant","location":"India; funding through selected incubators","stage":"Proof of concept, prototype, trials, market entry, commercialization","eligibility":"DPIIT recognition, incorporated at most two years at application, technology use, at least 51% Indian promoter shareholding and generally at most ₹10 lakh prior monetary support from other government schemes. Review exclusions in scheme guidelines.","sourceUrl":"https://seedfund.startupindia.gov.in/startup","additionalSourceUrls":["https://seedfund.startupindia.gov.in/faq","https://www.startupindia.gov.in/content/dam/invest-india/Templates/public/Guidelines%20for%20Startup%20India%20Seed%20Fund%20Scheme.pdf"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"account_portal","url":"https://seedfund.startupindia.gov.in/startup","status":"closed","window":"Official indexed startup page gives May 31, 2026 as the last date for startup submissions. Route uses Startup India credentials."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Official FAQ documents the startup account flow."},"canonical":"startup-india-seed-fund","workflow":"startup-india-seed-fund"},
      {"slug":"birac-big","name":"BIRAC Biotechnology Ignition Grant","kind":"grant","location":"India; nationwide BIRAC partners","stage":"Biotech ideation to proof of concept","eligibility":"Eligible company or LLP registered in India within five years of the call, at least 51% beneficial resident Indian ownership, fit with biotech commercialization, and adequate lab access or incubation. A qualified shareholder Project Leader represents the applicant.","sourceUrl":"https://www.birac.nic.in/big.php","additionalSourceUrls":["https://www.birac.nic.in/cfp.php","https://www.birac.nic.in/webcontent/1761936564_big_new_guidelines_nov_2025.pdf"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"account_portal","url":"https://www.birac.nic.in/cfp.php","status":"unknown","window":"Official archive confirms 25th call closed November 30, 2025. A newer BIG deadline was not verified. Generic timing is indicative and differs between the landing page and guidelines."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"award_agreement_required","evidence":"Guidelines sections 6.1.3 and 7.1 require the Project Leader to represent the company and sign the project agreement if selected."},"canonical":"birac-big","workflow":"birac-big","nicheTags":["life_sciences"]},
      {"slug":"blume-ventures","name":"Blume Ventures","kind":"venture_fund","location":"India-focused fund; offices in India and San Francisco","stage":"Early stage; fund mandate varies","eligibility":"Early-stage investors with program and thesis fit evaluated individually. Formal eligibility checklist unknown.","sourceUrl":"https://blume.vc/contact-us","additionalSourceUrls":["https://blume.vc/"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"direct_outreach_or_referral","url":"https://blume.vc/contact-us","status":"unknown","window":"Official pitch instructions direct founders to homepage FAQs and reference cold or mutual-introduction outreach. No dated intake window."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"blume-ventures","workflow":"blume-ventures"},
      {"slug":"100x-vc","name":"100X.VC","kind":"venture_fund","location":"India","stage":"Early stage","eligibility":"Official site documents early-stage iSAFE investing. Formal screening criteria and current founder intake route unknown.","sourceUrl":"https://www.100x.vc/","additionalSourceUrls":[],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"unverified","url":null,"status":"unknown","window":"No current official intake window or application route verified. Historic listings were excluded."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"100x-vc","workflow":"100x-vc"},
      {"slug":"meity-tide-iiith","name":"MeitY TIDE 2.0 at CIE IIIT Hyderabad","kind":"grant","location":"Hyderabad, India; CIE IIIT Hyderabad","stage":"Idea through prototype, MVP and pilot depending on track","eligibility":"EIR track describes entrepreneurs without an established company and graduate founders. Startup track describes research-rooted deep tech seeking IIITH lab support with emerging technologies and a prototype-to-pilot solution.","sourceUrl":"https://cie.iiit.ac.in/tide-2-0/","additionalSourceUrls":["https://msh.meity.gov.in/schemes/tide"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"linked_form","url":"https://cie.iiit.ac.in/tide-2-0/","status":"unknown","window":"Host links to an intake form without a current dated window."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"meity-tide-iiith","workflow":"meity-tide-iiith"},
      {"slug":"nidhi-prayas","name":"DST NIDHI PRAYAS 2.0","kind":"grant","location":"India; participating incubators","stage":"Idea to functional prototype","eligibility":"Innovators or startups building technology products can seek prototype support through participating PRAYAS centres. Centre and track eligibility applies.","sourceUrl":"https://nidhi.dst.gov.in/prayas2-0/","additionalSourceUrls":["https://nidhi.dst.gov.in/document/nidhi-prayas-2-0-program-guidelines/"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"partner_intake","url":"https://nidhi.dst.gov.in/nidhiprayas/","status":"unknown","window":"Founder calls are centre-specific. Do not confuse centre implementation applications with startup intake."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"nidhi-prayas","workflow":"nidhi-prayas"},
      {"slug":"nidhi-eir","name":"DST NIDHI Entrepreneur-in-Residence","kind":"fellowship","location":"India; selected technology business incubators","stage":"Pre-startup, ideation","eligibility":"Sector-agnostic support for graduate entrepreneurs and innovators, with provider-specific eligibility under programme guidelines.","sourceUrl":"https://nidhi.dst.gov.in/nidhieir/","additionalSourceUrls":["https://www.nidhi-eir.in/currentcalls.php"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"partner_intake","url":"https://www.nidhi-eir.in/currentcalls.php","status":"unknown","window":"Current-calls directory links to participating centres. Dates vary by provider."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"nidhi-eir","workflow":"nidhi-eir"},
      {"slug":"idex-open-challenge","name":"iDEX Open Challenge","kind":"grant","location":"India; Defence Innovation Organisation","stage":"Innovation to prototype; no mandated minimum TRL to apply","eligibility":"Indian defence or aerospace problem fit. DPIIT-recognized startups, qualifying Indian MSMEs or individual innovators; startup must have majority Indian stake. Joint ventures and consortia are excluded.","sourceUrl":"https://idex.gov.in/faq","additionalSourceUrls":["https://idex.gov.in/open-challenge"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"account_portal","url":"https://idex.gov.in/open-challenge","status":"open","window":"Official FAQ says the Open Challenge runs year-round. DISC and ADITI have distinct call windows."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Official FAQ requires portal login and applicant submission. Funding agreement role remains unverified."},"canonical":"idex-open-challenge","workflow":"idex-open-challenge"},
      {"slug":"aim-anic","name":"Atal New India Challenge","kind":"grant","location":"India","stage":"Prototype and commercialization; call specific","eligibility":"Indian innovators and startup applicants subject to challenge-specific eligibility. Consult the relevant round and application guidelines.","sourceUrl":"https://aim.gov.in/atal-new-india-challenge.php","additionalSourceUrls":["https://aim.gov.in/anic-who-can-apply.php","https://aim.gov.in/anic-application-guidelines.php"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"call_guidelines","url":"https://aim.gov.in/anic-application-guidelines.php","status":"unknown","window":"No current dated ANIC startup call verified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"aim-anic","workflow":"aim-anic"},
      {"slug":"iitm-bioincubator","name":"IIT Madras Bioincubator","kind":"incubator","location":"IIT Madras Research Park, Chennai, India","stage":"Biotech and life-science R&D, early venture","eligibility":"Bioincubation for startup research and development. Exact founder geography and entity requirements unknown.","sourceUrl":"https://bioincubator.iitm.ac.in/application.php","additionalSourceUrls":["https://www.iitm.ac.in/research-park/incubation-cell"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"program_page","url":"https://bioincubator.iitm.ac.in/application.php","status":"unknown","window":"Official application page exposes Apply Here. No current dated intake statement verified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"iitm-bioincubator","workflow":"iitm-bioincubator"},
      {"slug":"iima-ventures","name":"IIMA Ventures Ahmedabad Incubation","kind":"incubator","location":"Ahmedabad, Gujarat, India","stage":"Early-stage venture building","eligibility":"Host describes incubation space for entrepreneurs and startups. Detailed sector and founder criteria depend on specific program and were not confirmed for general intake.","sourceUrl":"https://ahmedabad.iimaventures.com/","additionalSourceUrls":["https://iimaventures.com/incubation/"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"web_form","url":"https://iimaventures.com/apply-form/","status":"unknown","window":"The official apply-form page exists but rendered intake status is unverified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"iima-ventures","workflow":"iima-ventures"},
      {"slug":"nsrcel-women-startup","name":"NSRCEL Women Startup Program Incubation","kind":"incubator","location":"IIM Bangalore, Bengaluru, India; India-wide founder intake","stage":"Pre-revenue through early revenue; tracks vary","eligibility":"Program supports women founders. Published criteria differ by track, with technology, social or environmental impact, and revenue/growth requirements stated for particular tracks.","sourceUrl":"https://nsrcel.org/incubation-women-startup-program/","additionalSourceUrls":[],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"program_page","url":"https://nsrcel.org/incubation-women-startup-program/","status":"unknown","window":"Official program page contains cohort information but a current dated intake period was not verified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"nsrcel-women-startup","workflow":"nsrcel-women-startup"},
      {"slug":"ccamp-climate","name":"C-CAMP Call for Climate Solutions 2026","kind":"incubator","location":"India-wide call; C-CAMP based in Bengaluru","stage":"Innovative solutions through mature technologies","eligibility":"Startups and companies working on climate intersections with health, agriculture or environment. Mature non-investment applicants could seek nonfinancial support.","sourceUrl":"https://www.ccamp.res.in/bio-climate-sustainability-Call2026","additionalSourceUrls":["https://ccamp.res.in/incubation"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"web_form","url":null,"status":"closed","window":"Official page states the cohort closed March 24, 2026 and results were announced September 29, 2026."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"ccamp-climate","workflow":"ccamp-climate"},
      {"slug":"t-hub-lab32","name":"T-Hub Lab32 Market Readiness","kind":"accelerator","location":"Hyderabad, India; company registration in India or extended subcontinent","stage":"Working product, initial traction","eligibility":"Working product and roadmap. Official page describes two full-time founders with complementary skills and prior corporate, consulting or entrepreneurial experience.","sourceUrl":"https://programs.t-hub.co/lab-32-market-readiness-program/","additionalSourceUrls":[],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"program_page","url":"https://programs.t-hub.co/lab-32-market-readiness-program/","status":"unknown","window":"Official page displays Application Closed while older process copy references rolling and cohort 13 applications. The next intake is unverified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"t-hub-lab32","workflow":"t-hub-lab32"},
      {"slug":"sine-iit-bombay","name":"SINE IIT Bombay Incubation","kind":"incubator","location":"Mumbai, India","stage":"Technology venture formation and early incubation","eligibility":"Technology-focused venture meeting SINE policy and screening. General admission, infrastructure and incorporation details depend on the case.","sourceUrl":"https://www.sineiitb.org/sims/","additionalSourceUrls":["https://sineiitb.org/assets/pdf/SINE-incubation-General-Terms.pdf"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"account_portal","url":"https://sims.inc.sineiitb.org/incubation-registration-form/new","status":"unknown","window":"Official screening registration form found, current intake dates unverified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"sine-iit-bombay","workflow":"sine-iit-bombay"},
      {"slug":"kiit-tbi","name":"KIIT Technology Business Incubator","kind":"incubator","location":"Bhubaneswar, Odisha, India; physical and virtual options","stage":"Idea, seed, early and growth stages on intake form","eligibility":"Founder or co-founder application with deck; both physical and virtual routes offered. Funding assistance is separately screened.","sourceUrl":"https://kiitincubator.in/incubate/","additionalSourceUrls":["https://kiitincubator.in/incubation/"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"web_form","url":"https://kiitincubator.in/incubate/","status":"unknown","window":"Public intake form displayed, but no dated current intake statement."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"kiit-tbi","workflow":"kiit-tbi"},
      {"slug":"ksum-idea-grant","name":"Kerala Startup Mission Idea Grant","kind":"grant","location":"Kerala, India","stage":"Ideation, design, proof of concept and early MVP","eligibility":"Kerala-based innovators. Prior same-scheme award or recent application may disqualify. Registration and beneficiary documentation conditions apply before disbursement.","sourceUrl":"https://startupmission.kerala.gov.in/schemes/idea-grant","additionalSourceUrls":[],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"call_portal","url":"https://startupmission.kerala.gov.in/schemes/idea-grant","status":"unknown","window":"Apply through the KSUM site during an official call. Current call dates unverified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"award_agreement_required","evidence":"Official scheme page requires executing the KSUM agreement at designated offices before fund release. It does not identify an application-stage signer."},"canonical":"ksum-idea-grant","workflow":"ksum-idea-grant"},
      {"slug":"startuptn-gi-challenge","name":"StartupTN GI Startup Innovation Challenge 2026","kind":"challenge","location":"Tamil Nadu, India; challenge problems tied to Tamil Nadu GI products","stage":"Unknown exact stage; pilot opportunities for winners","eligibility":"Startups, MSMEs and researchers with a solution to one of the published geographical indication (GI) ecosystem problem statements.","sourceUrl":"https://hackathons.startuptn.in/","additionalSourceUrls":[],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"linked_form","url":"https://hackathons.startuptn.in/","status":"open","window":"Official call invites applications through December 20, 2026.","deadlineDate":"2026-12-20","recheckBy":"2026-12-20T00:00:00+05:30"},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"startuptn-gi-challenge","workflow":"startuptn-gi-challenge"},
      {"slug":"karnataka-elevate-nxt","name":"Karnataka ELEVATE NxT","kind":"grant","location":"Pan-India at application; Karnataka conditions may apply after selection","stage":"Deep-tech innovation from early development to validation, depending on technology maturity","eligibility":"Eligible independent Indian entity, deep-tech qualification, no ELEVATE Grant-in-Aid during prior three years and revenue limits. Compare applicable portal terms and program-specific requirements before relying on fit.","sourceUrl":"https://elevate.startupkarnataka.in/public/","additionalSourceUrls":["https://elevate.startupkarnataka.in/public/terms"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"account_portal","url":"https://elevate.startupkarnataka.in/public/","status":"open","window":"Official program page expressly describes ELEVATE NxT as an active call. Exact cutoff not verified. Program-specific eligibility and generic portal terms differ on Karnataka registration and revenue.","recheckBy":"2026-11-26T00:00:00+05:30"},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"application_affidavit_required","evidence":"Mandatory startup affidavit must be notarized on specified stamp paper. Exact person with authority to sign has not been verified."},"canonical":"karnataka-elevate-nxt","workflow":"karnataka-elevate-nxt","nicheTags":["deep_tech","hard_tech","life_sciences"]},
      {"slug":"venture-center-incubation","name":"Venture Center Pune Incubation","kind":"incubator","location":"Pune, Maharashtra, India; virtual options","stage":"Early-stage technology venture formation and development","eligibility":"Science and technology ventures seeking incubation support. Program fit, availability and exact intake criteria vary by support track.","sourceUrl":"https://www.venturecenter.co.in/incubation-support","additionalSourceUrls":[],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"program_page","url":"https://www.venturecenter.co.in/incubation-support","status":"unknown","window":"Official program offers incubation modes. No current universal founder intake window verified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"venture-center-incubation","workflow":"venture-center-incubation"},
      {"slug":"500-global","name":"500 Global 500 Fellowship","kind":"accelerator","location":"Worldwide founders; four months in San Francisco, California, United States","stage":"Day zero through first users, revenue or pilots","eligibility":"Global ambition and already in the United States or planning to be there within six months, per published founder profile. Confirm participation logistics with the program.","sourceUrl":"https://500.co/founders/flagship","additionalSourceUrls":[],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"web_form","url":"https://500.co/founders/flagship","status":"unknown","window":"Provider lists November 30, 2026–April 9, 2027 as program dates and links an application for the next batch. Current cohort intake cutoff unverified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"500-global","workflow":"500-global"},
      {"slug":"google-for-startups-india","name":"Google for Startups Accelerator India","kind":"accelerator","location":"India-headquartered; hybrid programme in India","stage":"Seed to Series A with traction","eligibility":"India-headquartered AI-first startups with significant scalable opportunity and founder or relevant participant commitment.","sourceUrl":"https://startup.google.com/programs/accelerator/india/","additionalSourceUrls":["https://blog.google/intl/en-in/announcing-the-2026-cohort-of-google-for-startups-accelerator-india/"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"call_portal","url":null,"status":"closed","window":"2026 cohort applications closed April 19, 2026. Google's 2026 cohort announcement confirms selection; no future call verified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"google-for-startups-accelerator","workflow":"google-for-startups"},
      {"slug":"peak-xv-surge","name":"Peak XV Surge","kind":"accelerator","location":"India, Southeast Asia and global company market fit per programme thesis","stage":"Early stage","eligibility":"Surge considers early-stage founders, with team, technology or product and market evaluated via application. Founder application asks for founder contact details and a pitch deck or demo.","sourceUrl":"https://surge.peakxv.com/reach-out","additionalSourceUrls":["https://surge.peakxv.com/how-we-invest"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"web_form","url":"https://surge.peakxv.com/apply","status":"open","window":"Official page expressly says applications are open on a rolling basis."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Application refers to the founder filling it out. No third-party or automated submission authority established."},"canonical":"surge","workflow":"surge"},
      {"slug":"entrepreneur-first-bangalore","name":"Entrepreneurs First Bangalore Winter 2027","kind":"accelerator","location":"Bengaluru, India, then San Francisco, United States; full time and in person","applicantGeographies":["India"],"stage":"Individual or team before company formation, idea or early build","eligibility":"Individual founders including applicants without a co-founder, idea or company. India-based candidates are directed to the Bangalore program; shortlisted candidates must be able to participate in person.","sourceUrl":"https://apply.joinef.com/","additionalSourceUrls":[],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"program_page","url":"https://apply.joinef.com/","status":"open","window":"December 4, 2026 is the second selection-round application deadline. Starts February 2027; other rounds and tracks have separate dates.","deadlineDate":"2026-12-04","recheckBy":"2026-12-04T00:00:00+05:30"},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Provider assesses applicants individually and asks co-founders to submit their own applications."},"canonical":"entrepreneurs-first","workflow":"entrepreneur-first-india"},
      {"slug":"sosv-hax","name":"SOSV HAX","kind":"accelerator","location":"Worldwide applicants; on-site arrangements depend on program location, with Newark, New Jersey as HAX headquarters","stage":"Pre-seed hard tech from thought-through concept or prototype","eligibility":"Pre-seed science and engineering founders. Single founders can apply, with a second founder required for funding and participation. SOSV discusses U.S. incorporation and on-site expectations in the FAQ.","sourceUrl":"https://sosv.com/apply/hax/","additionalSourceUrls":["https://sosv.com/application-faqs/","https://hax.co/"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"web_form","url":"https://sosv.com/apply/sosv/","status":"open","window":"SOSV says it reviews startup development applications on a rolling basis."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Submission is tied to acceptance of SOSV terms and permission for investor sharing and application contact."},"canonical":"hax","workflow":"hax","nicheTags":["hard_tech"]},
      {"slug":"sosv-indiebio","name":"SOSV IndieBio","kind":"accelerator","location":"Worldwide applicants; New York and San Francisco listed in SOSV FAQ","stage":"Pre-seed life-science venture, thought-through technology or prototype","eligibility":"International teams may apply. SOSV states two co-founders are needed for funding and participation, although solo founders can apply. In-person and U.S. incorporation expectations apply as clarified by SOSV.","sourceUrl":"https://sosv.com/application-faqs/","additionalSourceUrls":["https://sosv.com/apply/indiebio/"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"shared_web_form","url":"https://sosv.com/apply/sosv/","status":"open","window":"SOSV says it reviews development program applications on a rolling basis; shared application portal lets founders choose the program."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"indiebio","workflow":"indiebio","nicheTags":["life_sciences"]},
      {"slug":"meity-samridh","name":"MeitY SAMRIDH","kind":"accelerator","location":"India; enabling accelerators across the country","stage":"Product and growth acceleration","eligibility":"Scheme supports technology or software-product startups through selected accelerator partners. Startup eligibility and dates depend on the partner call.","sourceUrl":"https://msh.meity.gov.in/schemes/samridh","additionalSourceUrls":["https://msh.meity.gov.in/assets/samridh2ndcohrot/SAMRIDH%202nd%20Cohort%20OM%20Final.pdf"],"checkedAt":"2026-11-18T18:34:32Z","intake":{"route":"partner_intake","url":"https://msh.meity.gov.in/schemes/samridh","status":"unknown","window":"Official hub lists selected second-cohort enabling partners. Central founder application and active partner window were not verified."},"delivery":{"delegatedAutomation":"unknown","signatoryRequirement":"unknown","evidence":"Public sources reviewed provide no delegated automation permission or verified signatory requirement."},"canonical":"meity-samridh","workflow":"meity-samridh"}
    ]$inventory$::jsonb
  )
  LOOP
    v_slug := r->>'canonical';
    INSERT INTO public.fundme_opportunity_cycles(slug, program_key, cycle_key, first_published_at)
    VALUES (v_slug, v_slug, 'legacy-reviewed-window', v_first_published);
    INSERT INTO public.fundme_opportunity_aliases(alias, slug)
    SELECT DISTINCT alias, v_slug FROM unnest(ARRAY[r->>'slug', r->>'workflow']) AS alias
    WHERE alias <> v_slug;
    INSERT INTO public.fundme_opportunity_versions(slug, record, evidence, published_at)
    VALUES (v_slug, r - 'canonical' - 'workflow', jsonb_build_object(
      'programKey', v_slug, 'cycleKey', 'legacy-reviewed-window', 'reviewedAt', r->>'checkedAt',
      'origin', 'reviewed-inventory',
      'sourceUrl', r->>'sourceUrl', 'excerpt', r->'intake'->>'window'
    ), v_first_published)
    RETURNING id INTO v_version;
    UPDATE public.fundme_opportunity_cycles SET active_version = v_version WHERE slug = v_slug;
    INSERT INTO public.fundme_opportunity_audit(request_id, actor, slug, action, version, details, recorded_at)
    VALUES (gen_random_uuid(), 'reviewed-inventory-import', v_slug, 'publish', v_version, '{}'::jsonb, v_first_published);
  END LOOP;
END;
$seed$;

COMMIT;
