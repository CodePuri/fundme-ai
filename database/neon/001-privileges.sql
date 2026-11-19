-- Application functions are callable only through this explicit server entry list.
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;

GRANT USAGE ON SCHEMA public TO fundme_runtime;
GRANT EXECUTE ON FUNCTION
    public.advance_fundme_reconciliation(uuid,text,text),
    public.application_credit_balance(text),
    public.approve_catalog_funding_application(text,uuid,text,text,integer,uuid,text,uuid,uuid),
    public.begin_fundme_assessment_email(uuid,text,text),
    public.begin_fundme_subscription(text,text,text,integer,text,integer,integer,text,integer,text,text,text,integer,bigint),
    public.begin_fundme_topup(text,uuid,text,integer,text,integer),
    public.bind_fundme_subscription(uuid,text,text),
    public.bind_fundme_topup(uuid,text),
    public.change_funding_application(text,uuid,text,text,integer,text,uuid,text),
    public.claim_fundme_email_jobs(integer),
    public.confirm_application_startup(text,jsonb,uuid,uuid,boolean),
    public.create_catalog_funding_application(text,text,text,text,text,uuid),
    public.finish_fundme_assessment_email(uuid,uuid,text,text),
    public.fundme_refund_subscription(text,text),
    public.get_funding_application(text,text),
    public.get_funding_application_by_id(text,uuid),
    public.get_fundme_subscription(text,text),
    public.get_fundme_topup(text,uuid,text),
    public.get_public_share_report(text),
    public.lease_fundme_cancellation(uuid,uuid),
    public.list_application_operator_queue(text,timestamp with time zone,uuid),
    public.list_funding_applications(text),
    public.list_fundme_cancellation_exceptions(),
    public.process_fundme_subscription_event(uuid,text,text,text,text,bigint,text,boolean,jsonb,jsonb),
    public.process_fundme_topup_event(uuid,text,text,text,text,integer,text,jsonb,text,integer),
    public.publish_fundme_opportunity(text,uuid,text,uuid,jsonb,jsonb),
    public.queue_fundme_email_updates(text,timestamp with time zone,jsonb),
    public.read_fundme_opportunity_catalog(),
    public.read_fundme_opportunity_history(text),
    public.rebind_catalog_funding_application(text,uuid,text,text,integer,uuid,text,uuid),
    public.recheck_fundme_opportunity(text,uuid,text,uuid,jsonb),
    public.record_fundme_assessment_email_webhook(uuid,uuid,text,text,text),
    public.record_fundme_email_webhook(uuid,text,text,text),
    public.reject_fundme_subscription_checkout(text,uuid,integer),
    public.request_fundme_cancellation(text,uuid),
    public.retry_fundme_email_job(text,uuid,uuid),
    public.rpc_claim_assessment(text,text,text,text),
    public.rpc_create_or_get_share_token(uuid,text,text),
    public.rpc_get_assessment_by_claim_token(text,text),
    public.rpc_get_latest_assessment(text),
    public.rpc_get_referral_stats(text,text),
    public.rpc_record_referral_signup(text,text,text),
    public.rpc_save_assessment(text,text,text,text,text,jsonb,jsonb),
    public.run_application_operator_action(text,uuid,text,jsonb),
    public.save_fundme_email_preferences(text,text,text,integer,boolean,boolean,text,timestamp with time zone),
    public.track_fundme_subscription_payment(uuid,text,text,text,text,integer,text),
    public.transition_fundme_cancellation_attempt(uuid,uuid,text),
    public.transition_fundme_email_job(uuid,uuid,text,text,text,text,timestamp with time zone),
    public.unsubscribe_fundme_email(uuid,text)
TO fundme_runtime;

-- These policies serve the trusted Clerk-authenticated server. Its SQL supplies
-- the owner and compare-and-set predicates for operations with user scope.
GRANT SELECT (id, clerk_user_id) ON public.onboarding_submissions TO fundme_runtime;
GRANT INSERT (clerk_user_id, email, name, role, company_name, linkedin_url, website_url, x_url,
    notes, phone_country_name, phone_country_code, phone_country_iso2, phone_number_raw, phone_number_e164),
    UPDATE (email, name, role, company_name, linkedin_url, website_url, x_url,
    notes, phone_country_name, phone_country_code, phone_country_iso2, phone_number_raw, phone_number_e164)
    ON public.onboarding_submissions TO fundme_runtime;
CREATE POLICY runtime_onboarding_read ON public.onboarding_submissions FOR SELECT TO fundme_runtime USING (true);
CREATE POLICY runtime_onboarding_add ON public.onboarding_submissions FOR INSERT TO fundme_runtime WITH CHECK (true);
CREATE POLICY runtime_onboarding_update ON public.onboarding_submissions FOR UPDATE TO fundme_runtime USING (true) WITH CHECK (true);

GRANT SELECT (id, clerk_user_id, startup_name, created_at, first_save_email_sent_at),
    UPDATE (first_save_email_sent_at, first_save_email_provider_id)
    ON public.assessments TO fundme_runtime;
CREATE POLICY runtime_assessment_read ON public.assessments FOR SELECT TO fundme_runtime USING (true);
CREATE POLICY runtime_assessment_email ON public.assessments FOR UPDATE TO fundme_runtime USING (true) WITH CHECK (true);

GRANT SELECT (clerk_user_id, startup_name, description, confirmed_application_profile, confirmed_assessment_evidence)
    ON public.startup_profiles TO fundme_runtime;
CREATE POLICY runtime_profile_read ON public.startup_profiles FOR SELECT TO fundme_runtime USING (true);

GRANT INSERT (event_name, session_id, clerk_user_id, properties) ON public.analytics_events TO fundme_runtime;
CREATE POLICY runtime_analytics_add ON public.analytics_events FOR INSERT TO fundme_runtime WITH CHECK (true);

GRANT SELECT (owner, city, niche, deadline_days, recipient_hash, alerts_consent, newsletter_consent, scanned_on, updated_at),
    UPDATE (scanned_on) ON public.fundme_email_preferences TO fundme_runtime;
CREATE POLICY runtime_preference_read ON public.fundme_email_preferences FOR SELECT TO fundme_runtime USING (true);
CREATE POLICY runtime_preference_scan ON public.fundme_email_preferences FOR UPDATE TO fundme_runtime USING (true) WITH CHECK (true);

GRANT SELECT (id, kind, state, attempts, failure, created_at) ON public.fundme_email_jobs TO fundme_runtime;
CREATE POLICY runtime_email_job_read ON public.fundme_email_jobs FOR SELECT TO fundme_runtime USING (true);

GRANT SELECT (id, started_at, outcome) ON public.fundme_assessment_email_dispatches TO fundme_runtime;
CREATE POLICY runtime_dispatch_read ON public.fundme_assessment_email_dispatches FOR SELECT TO fundme_runtime USING (true);

GRANT INSERT (request_id, actor, action) ON public.fundme_email_operator_audit TO fundme_runtime;
CREATE POLICY runtime_email_audit_add ON public.fundme_email_operator_audit FOR INSERT TO fundme_runtime WITH CHECK (true);
