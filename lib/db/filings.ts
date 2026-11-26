import type { Application, ApplicationList, ApplicationSummary } from "../applications/contract.ts";
import type {
  CreateSubmitatorBatchResult,
  PublicDocketProof,
  RecordPartnerReplyResult,
  TrackerDocketsResult,
} from "../applications/submitator.ts";
import { json, type DatabaseExecutor } from "./server.ts";

export function filingsRepository({ rows, first, scalar }: DatabaseExecutor) {
  return {
    application_credit_balance(p: { p_owner: string | null }) {
      return scalar<{ credits: number; free: string; reserved?: number; used?: number; subscription?: { status?: string } }>("application_credit_balance",
        "SELECT public.application_credit_balance($1::text) AS value",
        [p.p_owner]);
    },
    approve_catalog_funding_application(p: {
      p_owner: string | null; p_application_id: string | null; p_opportunity: string | null;
      p_destination: string | null; p_version: number | null; p_request_id: string | null;
      p_content: string | null; p_profile_revision: string | null; p_catalog_version: string | null;
    }) {
      return scalar<unknown>("approve_catalog_funding_application",
        "SELECT public.approve_catalog_funding_application($1::text, $2::uuid, $3::text, $4::text, $5::integer, $6::uuid, $7::text, $8::uuid, $9::uuid) AS value",
        [p.p_owner, p.p_application_id, p.p_opportunity, p.p_destination, p.p_version, p.p_request_id, p.p_content, p.p_profile_revision, p.p_catalog_version]);
    },
    change_funding_application(p: {
      p_owner: string | null; p_application_id: string | null; p_opportunity: string | null;
      p_destination: string | null; p_version: number | null; p_action: string | null;
      p_request_id: string | null; p_content: string | null;
    }) {
      return scalar<unknown>("change_funding_application",
        "SELECT public.change_funding_application($1::text, $2::uuid, $3::text, $4::text, $5::integer, $6::text, $7::uuid, $8::text) AS value",
        [p.p_owner, p.p_application_id, p.p_opportunity, p.p_destination, p.p_version, p.p_action, p.p_request_id, p.p_content]);
    },
    confirm_application_startup(p: {
      p_owner: string | null; p_profile: unknown; p_expected_revision: string | null;
      p_assessment_id: string | null; p_same_venture: boolean | null;
    }) {
      return scalar<unknown>("confirm_application_startup",
        "SELECT public.confirm_application_startup($1::text, $2::jsonb, $3::uuid, $4::uuid, $5::boolean) AS value",
        [p.p_owner, json(p.p_profile), p.p_expected_revision, p.p_assessment_id, p.p_same_venture]);
    },
    create_catalog_funding_application(p: {
      p_owner: string | null; p_opportunity: string | null; p_name: string | null;
      p_workflow: string | null; p_destination: string | null; p_catalog_version: string | null;
    }) {
      return scalar<unknown>("create_catalog_funding_application",
        "SELECT public.create_catalog_funding_application($1::text, $2::text, $3::text, $4::text, $5::text, $6::uuid) AS value",
        [p.p_owner, p.p_opportunity, p.p_name, p.p_workflow, p.p_destination, p.p_catalog_version]);
    },
    create_submitator_batch(p: {
      p_owner: string | null;
      p_payload: unknown;
      p_targets: unknown;
      p_request_id?: string | null;
    }) {
      return scalar<CreateSubmitatorBatchResult>("create_submitator_batch",
        "SELECT public.create_submitator_batch($1::text, $2::jsonb, $3::jsonb, $4::uuid) AS value",
        [p.p_owner, json(p.p_payload), json(p.p_targets), p.p_request_id ?? null]);
    },
    get_funding_application(p: { p_owner: string | null; p_opportunity: string | null }) {
      return scalar<ApplicationSummary>("get_funding_application",
        "SELECT public.get_funding_application($1::text, $2::text) AS value",
        [p.p_owner, p.p_opportunity]);
    },
    get_funding_application_by_id(p: { p_owner: string | null; p_application_id: string | null }) {
      return scalar<Application>("get_funding_application_by_id",
        "SELECT public.get_funding_application_by_id($1::text, $2::uuid) AS value",
        [p.p_owner, p.p_application_id]);
    },
    get_public_docket_proof(p: { p_docket_code: string | null }) {
      return scalar<PublicDocketProof>("get_public_docket_proof",
        "SELECT public.get_public_docket_proof($1::text) AS value",
        [p.p_docket_code]);
    },
    list_application_operator_queue(p: { p_actor: string | null; p_after_at: string | null; p_after_id: string | null }) {
      return scalar<Array<{ id: string; updated_at: string }>>("list_application_operator_queue",
        "SELECT public.list_application_operator_queue($1::text, $2::timestamptz, $3::uuid) AS value",
        [p.p_actor, p.p_after_at, p.p_after_id]);
    },
    list_funding_applications(p: { p_owner: string | null }) {
      return scalar<ApplicationList>("list_funding_applications",
        "SELECT public.list_funding_applications($1::text) AS value",
        [p.p_owner]);
    },
    list_tracker_dockets(p: { p_owner: string | null }) {
      return scalar<TrackerDocketsResult>("list_tracker_dockets",
        "SELECT public.list_tracker_dockets($1::text) AS value",
        [p.p_owner]);
    },
    publish_fundme_opportunity(p: {
      p_actor: string | null; p_request: string | null; p_slug: string | null;
      p_expected: string | null; p_record: unknown; p_evidence: unknown;
    }) {
      return scalar<unknown>("publish_fundme_opportunity",
        "SELECT public.publish_fundme_opportunity($1::text, $2::uuid, $3::text, $4::uuid, $5::jsonb, $6::jsonb) AS value",
        [p.p_actor, p.p_request, p.p_slug, p.p_expected, json(p.p_record), json(p.p_evidence)]);
    },
    read_fundme_opportunity_catalog() {
      return scalar<unknown>("read_fundme_opportunity_catalog",
        "SELECT public.read_fundme_opportunity_catalog() AS value");
    },
    read_fundme_opportunity_history(p: { p_slug: string | null }) {
      return scalar<unknown>("read_fundme_opportunity_history",
        "SELECT public.read_fundme_opportunity_history($1::text) AS value",
        [p.p_slug]);
    },
    rebind_catalog_funding_application(p: {
      p_owner: string | null; p_application_id: string | null; p_opportunity: string | null;
      p_destination: string | null; p_version: number | null; p_request_id: string | null;
      p_content: string | null; p_catalog_version: string | null;
    }) {
      return scalar<unknown>("rebind_catalog_funding_application",
        "SELECT public.rebind_catalog_funding_application($1::text, $2::uuid, $3::text, $4::text, $5::integer, $6::uuid, $7::text, $8::uuid) AS value",
        [p.p_owner, p.p_application_id, p.p_opportunity, p.p_destination, p.p_version, p.p_request_id, p.p_content, p.p_catalog_version]);
    },
    recheck_fundme_opportunity(p: { p_actor: string | null; p_request: string | null; p_slug: string | null; p_expected: string | null; p_observation: unknown }) {
      return scalar<unknown>("recheck_fundme_opportunity",
        "SELECT public.recheck_fundme_opportunity($1::text, $2::uuid, $3::text, $4::uuid, $5::jsonb) AS value",
        [p.p_actor, p.p_request, p.p_slug, p.p_expected, json(p.p_observation)]);
    },
    record_partner_reply(p: {
      p_application_id?: string | null;
      p_docket_code?: string | null;
      p_sender_email: string;
      p_subject?: string | null;
      p_snippet?: string | null;
      p_sentiment?: string | null;
      p_provider_message_id?: string | null;
    }) {
      return scalar<RecordPartnerReplyResult>("record_partner_reply",
        "SELECT public.record_partner_reply($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::text, $7::text) AS value",
        [
          p.p_application_id ?? null,
          p.p_docket_code ?? null,
          p.p_sender_email,
          p.p_subject ?? "",
          p.p_snippet ?? "",
          p.p_sentiment ?? "receipt",
          p.p_provider_message_id ?? null,
        ]);
    },
    run_application_operator_action(p: { p_actor: string | null; p_request: string | null; p_operation: string | null; p_details: unknown }) {
      return scalar<unknown>("run_application_operator_action",
        "SELECT public.run_application_operator_action($1::text, $2::uuid, $3::text, $4::jsonb) AS value",
        [p.p_actor, p.p_request, p.p_operation, json(p.p_details)]);
    },
    readStartupProfile(owner: string) {
      return first<{
        startup_name: string | null; description: string | null;
        confirmed_application_profile: { revision?: string; assessmentId?: string | null } | null;
        confirmed_assessment_evidence: unknown;
      }>("read_startup_profile",
        `SELECT startup_name, description, confirmed_application_profile, confirmed_assessment_evidence
         FROM public.startup_profiles WHERE clerk_user_id = $1::text`, [owner]);
    },
    listStartupAssessments(owner: string) {
      return rows<{ id: string; startup_name: string | null; created_at: string }>("list_startup_assessments",
        `SELECT id, startup_name, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at
         FROM public.assessments WHERE clerk_user_id = $1::text ORDER BY assessments.created_at DESC LIMIT 20`, [owner]);
    },
    readStartupAssessment(owner: string, id: string) {
      return first<{ id: string; startup_name: string | null; created_at: string }>("read_startup_assessment",
        `SELECT id, startup_name, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS created_at
         FROM public.assessments WHERE clerk_user_id = $1::text AND id = $2::uuid`, [owner, id]);
    },
  };
}
