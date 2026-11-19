import { getDatabase } from "../db/database.ts";
import type { FundingReadinessReport, GrillSession } from "./types.ts";

export type SaveAssessmentParams = {
  claimToken: string;
  clerkUserId?: string | null;
  founderName: string;
  startupName: string;
  websiteUrl?: string | null;
  report: FundingReadinessReport;
  rawSession?: GrillSession | null;
};

export async function saveAssessmentToDatabase(params: SaveAssessmentParams) {
  const db = getDatabase();
  const {
    claimToken,
    clerkUserId = null,
    founderName,
    startupName,
    websiteUrl = null,
    report,
    rawSession = null,
  } = params;

  const { data, error } = await db.rpc_save_assessment({
    p_claim_token: claimToken,
    p_clerk_user_id: clerkUserId,
    p_founder_name: founderName || null,
    p_startup_name: startupName || null,
    p_website_url: websiteUrl || null,
    p_report: report,
    p_raw_session: rawSession,
  });

  if (error || !data) {
    throw new Error(`Failed to save assessment: ${error?.message ?? "Database operation unavailable."}`);
  }

  return data;
}

export class AssessmentClaimError extends Error {
  readonly tokenMissing: boolean;

  constructor(message: string, tokenMissing: boolean) {
    super(message);
    this.tokenMissing = tokenMissing;
  }
}

export async function claimAssessmentForUser(params: {
  clerkUserId: string;
  claimToken: string;
  userEmail?: string | null;
  userName?: string | null;
}) {
  const { clerkUserId, claimToken, userEmail = null, userName = null } = params;
  const db = getDatabase();

  const { data, error } = await db.rpc_claim_assessment({
    p_clerk_user_id: clerkUserId,
    p_claim_token: claimToken,
    p_user_email: userEmail,
    p_user_name: userName,
  });

  if (error?.code === "P0001" && error.message !== "Database operation unavailable.") {
    throw new AssessmentClaimError(
      `Failed to claim assessment: ${error.message}`,
      error.message === "Assessment not found for the provided claim token.",
    );
  }
  if (error || !data) throw new Error("Assessment claim is temporarily unavailable.");

  return {
    ...data,
    already_claimed: data?.already_claimed ?? (data?.assessment?.claim_status === "claimed"),
  };
}

export async function getLatestAssessmentForUser(clerkUserId: string) {
  const db = getDatabase();

  const { data, error } = await db.rpc_get_latest_assessment({
    p_clerk_user_id: clerkUserId,
  });

  if (error) {
    throw new Error(`Failed to fetch user assessment: ${error.message}`);
  }

  return {
    hasAssessment: Boolean(data?.hasAssessment),
    assessment: data?.assessment || null,
    founder: data?.founder || null,
    startup: data?.startup || null,
  };
}

export async function getAssessmentByClaimToken(claimToken: string, clerkUserId?: string | null) {
  const db = getDatabase();

  const { data, error } = await db.rpc_get_assessment_by_claim_token({
    p_claim_token: claimToken,
    p_clerk_user_id: clerkUserId || null,
  });

  if (error) {
    throw new Error(`Failed to get assessment by claim token: ${error.message}`);
  }

  return data?.found ? data.assessment : null;
}

export async function getFirstSaveEmailDeliveryStatus(params: {
  assessmentId: string;
  clerkUserId: string;
}): Promise<boolean> {
  const db = getDatabase();
  const { data, error } = await db.readFirstSaveEmail(params.assessmentId, params.clerkUserId);

  if (error) {
    throw new Error(`Failed to read first-save email delivery status: ${error.message}`);
  }

  return Boolean(data?.first_save_email_sent_at);
}

export async function recordFirstSaveEmailDelivery(params: {
  assessmentId: string;
  clerkUserId: string;
  providerMessageId?: string;
}): Promise<boolean> {
  const db = getDatabase();
  const { data, error } = await db.markFirstSaveEmail(
    params.assessmentId, params.clerkUserId, new Date().toISOString(), params.providerMessageId || null,
  );

  if (error) {
    throw new Error(`Failed to record first-save email delivery: ${error.message}`);
  }

  return Boolean(data?.id);
}
