import { getDatabase } from "../db/database.ts";
import { createPreviewReferralCode } from "../assessment/share.ts";

export type ReferralStats = {
  referralCount: number | null;
  referralLink: string;
};

export async function getFounderReferralStats(clerkUserId: string, baseUrl: string): Promise<ReferralStats> {
  const referralLink = `${baseUrl}/assessment?ref=${createPreviewReferralCode(clerkUserId)}`;
  try {
    const { data } = await getDatabase().rpc_get_referral_stats({ p_clerk_user_id: clerkUserId });
    return { referralLink, referralCount: data?.referralCount ?? null };
  } catch {
    return { referralLink, referralCount: null };
  }
}
