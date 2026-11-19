import { getDatabase } from "../db/database.ts";
import { createPreviewReferralCode, type PublicShareReport } from "./share.ts";

export async function createOrGetShareToken(params: {
  assessmentId?: string;
  claimToken?: string;
  clerkUserId?: string;
}): Promise<{ shareToken: string; shareUrl: string; referralCode: string }> {
  const db = getDatabase();
  const { assessmentId, claimToken, clerkUserId } = params;

  const { data, error } = await db.rpc_create_or_get_share_token({
    p_assessment_id: assessmentId || null,
    p_claim_token: claimToken || null,
    p_clerk_user_id: clerkUserId || null,
  });

  if (error || !data) {
    throw new Error(`Failed to create or get share token: ${error?.message || "Not found"}`);
  }

  const referralCode = createPreviewReferralCode(data.referralCode);

  return {
    shareToken: data.shareToken,
    shareUrl: data.shareUrl,
    referralCode,
  };
}

export async function getPublicShareReport(shareToken: string): Promise<PublicShareReport | null> {
  if (!shareToken) return null;
  const db = getDatabase();

  const { data, error } = await db.get_public_share_report({
    p_share_token: shareToken,
  });

  if (error) throw new Error("Published assessment unavailable.");
  if (!data) return null;

  const referralCode = createPreviewReferralCode(data.shareToken);

  return {
    ...data,
    referralCode,
  };
}
