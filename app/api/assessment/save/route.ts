import { getDatabase } from "@/lib/db/database";
import { sendAssessmentSavedEmail } from "@/lib/email/brevo";
import { configuredEmailOrigin, recipientHash, verifiedPrimaryEmail } from "@/lib/email/security";
import { logAnalyticsEvent } from "@/lib/analytics/events";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  AssessmentClaimError,
  claimAssessmentForUser,
  saveAssessmentToDatabase,
} from "@/lib/assessment/database";
import type { GrillSession } from "@/lib/assessment/types";

async function sendFirstSaveEmail(params: {
  assessmentId: string;
  clerkUserId: string;
  userEmail: string | null;
  founderName: string;
  startupName: string;
  readinessScore: number;
  verdict: string;
}) {
  const origin = configuredEmailOrigin();
  if (!params.userEmail || !origin) return;

  try {
    const db = getDatabase();
    const claim = await db.begin_fundme_assessment_email({
      p_id: params.assessmentId, p_owner: params.clerkUserId, p_email_hash: recipientHash(params.userEmail),
    });
    if (claim.error) throw new Error("Assessment email dispatch could not be claimed.");
    if (!claim.data) return;

    const emailResult = await sendAssessmentSavedEmail(params.userEmail, {
      founderName: params.founderName,
      startupName: params.startupName,
      readinessScore: params.readinessScore,
      verdict: params.verdict,
      workspaceUrl: new URL("/app/preview", origin).href,
    }, {
      assessmentId: params.assessmentId,
      correlation: `fundme-assessment:${params.assessmentId}:${claim.data}`,
    });

    if (!emailResult.ok && emailResult.ambiguous) {
      console.warn("Assessment saved email awaits provider reconciliation.");
      return;
    }
    const result = await db.finish_fundme_assessment_email({
      p_id: params.assessmentId, p_dispatch: claim.data, p_outcome: emailResult.ok ? "sent" : "refused",
      p_provider: emailResult.ok ? emailResult.messageId ?? null : null,
    });
    if (result.error) throw new Error("Assessment email outcome could not be recorded.");
    if (!emailResult.ok) console.warn("Assessment saved email was not accepted by the provider.");
  } catch {
    console.warn("Assessment saved email delivery could not be recorded.");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isOptionalText(value: unknown): value is string | null | undefined {
  return value == null || (typeof value === "string" && !value.includes("\0"));
}

function normalizeDirectAssessment(session: GrillSession, userName: string | null) {
  const { input, report } = session;
  if (!isRecord(input) || !isRecord(report)) return null;

  const { founderName, startupName, websiteUrl } = input;
  const { readinessScore, verdict } = report;
  if (!isOptionalText(founderName) || !isOptionalText(startupName) || !isOptionalText(websiteUrl)
    || !isOptionalText(verdict)
    || (readinessScore != null && (!Number.isInteger(readinessScore)
      || readinessScore < -2_147_483_648 || readinessScore > 2_147_483_647))) {
    return null;
  }

  const plainText = (value?: string | null) => value?.replace(/[\r\n]+/g, " ").trim();
  const normalizedInput = {
    ...input,
    founderName: plainText(founderName) || plainText(userName) || "Founder",
    startupName: plainText(startupName) || "Your startup",
  };
  const normalizedReport = {
    ...report,
    readinessScore: readinessScore ?? 0,
    verdict: plainText(verdict) || "Pending Assessment",
  };

  return {
    founderName: normalizedInput.founderName,
    startupName: normalizedInput.startupName,
    websiteUrl: websiteUrl || null,
    report: normalizedReport,
    rawSession: { ...session, input: normalizedInput, report: normalizedReport },
  };
}

async function tryRecordShareReferralConversion(params: {
  referralCode: string | null;
  referredUserId: string;
  claimToken?: string | null;
}) {
  if (!params.referralCode && !params.claimToken) return;
  try {
    const db = getDatabase();
    if (typeof db.record_share_referral_conversion !== "function") return;
    await db.record_share_referral_conversion({
      p_referral_code: params.referralCode,
      p_referred_user_id: params.referredUserId,
      p_claim_token: params.claimToken ?? null,
    });
  } catch {
    console.warn("Share referral conversion could not be recorded.");
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ ok: false, error: "Unauthorized. Please sign in with Google." }, { status: 401 });
    }

    let userEmail: string | null = null;
    let userName: string | null = null;
    try {
      const user = await currentUser();
      userEmail = user?.id === userId ? verifiedPrimaryEmail(user)?.emailAddress ?? null : null;
      userName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || null;
    } catch {
      // The assessment still saves when Clerk cannot resolve an email address.
    }

    const body = await req.json() as {
      claimToken?: string;
      session?: GrillSession;
      referralCode?: string;
    };

    const claimToken = body.claimToken?.trim();
    const referralCode =
      typeof body.referralCode === "string" && body.referralCode.trim()
        ? body.referralCode.trim().slice(0, 80)
        : typeof body.session?.earlyAccess?.referralCode === "string" && body.session.earlyAccess.referralCode.trim()
          ? body.session.earlyAccess.referralCode.trim().slice(0, 80)
          : null;
    const hasDirectReport = body.session?.report != null;
    const directAssessment = body.session && hasDirectReport
      ? normalizeDirectAssessment(body.session, userName)
      : null;
    if (hasDirectReport && !directAssessment) {
      return NextResponse.json({ ok: false, error: "Invalid assessment report or startup details." }, { status: 400 });
    }

    // If claimToken provided, link existing assessment
    if (claimToken) {
      let result;
      try {
        result = await claimAssessmentForUser({
          clerkUserId: userId,
          claimToken,
          userEmail,
          userName,
        });
      } catch (failure) {
        if (!(failure instanceof AssessmentClaimError)) {
          return NextResponse.json({ ok: false, error: "Assessment claim is temporarily unavailable." }, { status: 503 });
        }
        if (!failure.tokenMissing || !directAssessment) {
          return NextResponse.json({ ok: false, error: failure.message }, { status: 400 });
        }
      }
      if (result) {
        await logAnalyticsEvent({
          eventName: "assessment_saved",
          clerkUserId: userId,
        });

        await tryRecordShareReferralConversion({
          referralCode,
          referredUserId: userId,
          claimToken,
        });

        const assessmentId = result.assessmentId || result.assessment?.id;
        if (assessmentId) {
          await sendFirstSaveEmail({
            assessmentId,
            clerkUserId: userId,
            userEmail,
            founderName: userName || "Founder",
            startupName: result.assessment?.startup_name || "Your startup",
            readinessScore: result.assessment?.readiness_score || 0,
            verdict: result.assessment?.verdict || "Funding Readiness Assessment Saved",
          });
        }
        return NextResponse.json({ ok: true, success: true, assessmentId: result.assessmentId });
      }
    }

    if (directAssessment) {
      const { founderName, startupName, report, rawSession } = directAssessment;
      const effectiveToken = claimToken || rawSession.claimToken || `claim-${userId}-${Date.now()}`;
      const saved = await saveAssessmentToDatabase({
        ...directAssessment,
        claimToken: effectiveToken,
        clerkUserId: userId,
      });
      await logAnalyticsEvent({
        eventName: "assessment_saved",
        clerkUserId: userId,
      });

      await tryRecordShareReferralConversion({
        referralCode,
        referredUserId: userId,
        claimToken: effectiveToken,
      });

      if (saved.id) {
        await sendFirstSaveEmail({
          assessmentId: saved.id,
          clerkUserId: userId,
          userEmail,
          founderName,
          startupName,
          readinessScore: report.readinessScore,
          verdict: report.verdict,
        });
      }
      return NextResponse.json({ ok: true, success: true, assessmentId: saved.id });
    }

    return NextResponse.json({ ok: false, error: "Missing claimToken or session data." }, { status: 400 });
  } catch (err) {
    console.error("Assessment save request failed.");
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Failed to save assessment." }, { status: 500 });
  }
}
