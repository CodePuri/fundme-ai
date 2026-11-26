import type { PublicShareReport } from "../assessment/share.ts";
import type { GrillSession } from "../assessment/types.ts";
import { json, type DatabaseExecutor } from "./server.ts";

type SavedAssessment = {
  id: string;
  startup_name: string | null;
  clerk_user_id: string | null;
  founder_name: string | null;
  website_url: string | null;
  readiness_score: number;
  verdict: string;
  raw_session: GrillSession | null;
  claim_status: string;
};

type OnboardingSubmission = {
  clerk_user_id: string;
  email: string;
  name: string | null;
  role: string | null;
  company_name: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  x_url: string | null;
  notes: string | null;
  phone_country_name: string | null;
  phone_country_code: string | null;
  phone_country_iso2: string | null;
  phone_number_raw: string | null;
  phone_number_e164: string | null;
};

export function foundersRepository({ rows, first, scalar }: DatabaseExecutor) {
  return {
    get_public_share_report(p: { p_share_token: string | null }) {
      return scalar<Omit<PublicShareReport, "referralCode">>("get_public_share_report",
        "SELECT public.get_public_share_report($1::text) AS value",
        [p.p_share_token]);
    },
    rpc_claim_assessment(p: { p_clerk_user_id: string | null; p_claim_token: string | null; p_user_email?: string | null; p_user_name?: string | null }) {
      return scalar<{ assessmentId: string; assessment?: SavedAssessment; already_claimed?: boolean }>("rpc_claim_assessment",
        "SELECT public.rpc_claim_assessment($1::text, $2::text, $3::text, $4::text) AS value",
        [p.p_clerk_user_id, p.p_claim_token, p.p_user_email, p.p_user_name]);
    },
    rpc_create_or_get_share_token(p: { p_assessment_id?: string | null; p_claim_token?: string | null; p_clerk_user_id?: string | null }) {
      return scalar<{ shareToken: string; shareUrl: string; referralCode: string }>("rpc_create_or_get_share_token",
        "SELECT public.rpc_create_or_get_share_token($1::uuid, $2::text, $3::text) AS value",
        [p.p_assessment_id, p.p_claim_token, p.p_clerk_user_id]);
    },
    rpc_get_assessment_by_claim_token(p: { p_claim_token: string | null; p_clerk_user_id?: string | null }) {
      return scalar<{ found: true; assessment: SavedAssessment } | { found: false }>("rpc_get_assessment_by_claim_token",
        "SELECT public.rpc_get_assessment_by_claim_token($1::text, $2::text) AS value",
        [p.p_claim_token, p.p_clerk_user_id]);
    },
    rpc_get_latest_assessment(p: { p_clerk_user_id: string | null }) {
      return scalar<{ hasAssessment: boolean; assessment?: SavedAssessment; founder?: Record<string, unknown>; startup?: Record<string, unknown> }>("rpc_get_latest_assessment",
        "SELECT public.rpc_get_latest_assessment($1::text) AS value",
        [p.p_clerk_user_id]);
    },
    rpc_get_referral_stats(p: { p_clerk_user_id: string | null; p_origin?: string | null }) {
      return scalar<{ referralCount: number }>("rpc_get_referral_stats",
        "SELECT public.rpc_get_referral_stats($1::text, $2::text) AS value",
        [p.p_clerk_user_id, p.p_origin === undefined ? "https://tryfundme.in" : p.p_origin]);
    },
    attach_assessment_referral_code(p: { p_claim_token: string | null; p_referral_code: string | null }) {
      return scalar<{ ok: boolean }>("attach_assessment_referral_code",
        "SELECT public.attach_assessment_referral_code($1::text, $2::text) AS value",
        [p.p_claim_token, p.p_referral_code]);
    },
    record_share_referral_conversion(p: {
      p_referral_code: string | null;
      p_referred_user_id: string | null;
      p_claim_token?: string | null;
    }) {
      return scalar<{
        ok: boolean;
        status?: string;
        credited?: boolean;
        grantId?: string | null;
        referrerClerkUserId?: string | null;
      }>("record_share_referral_conversion",
        "SELECT public.record_share_referral_conversion($1::text, $2::text, $3::text) AS value",
        [p.p_referral_code, p.p_referred_user_id, p.p_claim_token ?? null]);
    },
    rpc_save_assessment(p: {
      p_claim_token: string | null; p_clerk_user_id: string | null; p_founder_name: string | null;
      p_startup_name: string | null; p_website_url: string | null; p_report: unknown;
      p_raw_session?: unknown;
    }) {
      return scalar<{ id: string; claim_token: string; ok: boolean }>("rpc_save_assessment",
        "SELECT public.rpc_save_assessment($1::text, $2::text, $3::text, $4::text, $5::text, $6::jsonb, $7::jsonb) AS value",
        [p.p_claim_token, p.p_clerk_user_id, p.p_founder_name, p.p_startup_name, p.p_website_url, json(p.p_report), json(p.p_raw_session)]);
    },
    readOnboarding(owner: string) {
      return first<{ id: string }>("read_onboarding",
        "SELECT id FROM public.onboarding_submissions WHERE clerk_user_id = $1::text", [owner]);
    },
    saveOnboarding(input: OnboardingSubmission) {
      return first<{ id: string }>("save_onboarding",
        `INSERT INTO public.onboarding_submissions (
           clerk_user_id, email, name, role, company_name, linkedin_url, website_url, x_url, notes,
           phone_country_name, phone_country_code, phone_country_iso2, phone_number_raw, phone_number_e164)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         ON CONFLICT (clerk_user_id) DO UPDATE SET
           email = $2, name = $3, role = $4, company_name = $5, linkedin_url = $6, website_url = $7,
           x_url = $8, notes = $9, phone_country_name = $10, phone_country_code = $11,
           phone_country_iso2 = $12, phone_number_raw = $13, phone_number_e164 = $14
         RETURNING id`,
        [input.clerk_user_id, input.email, input.name, input.role, input.company_name, input.linkedin_url,
          input.website_url, input.x_url, input.notes, input.phone_country_name, input.phone_country_code,
          input.phone_country_iso2, input.phone_number_raw, input.phone_number_e164]);
    },
    insertAnalytics(event: string, session: string | null, owner: string | null, properties: unknown) {
      return rows("insert_analytics",
        "INSERT INTO public.analytics_events (event_name, session_id, clerk_user_id, properties) VALUES ($1::text, $2::text, $3::text, $4::jsonb)",
        [event, session, owner, json(properties)]);
    },
  };
}
