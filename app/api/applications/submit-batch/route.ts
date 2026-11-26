import { auth, currentUser } from "@clerk/nextjs/server";

import { applicationJson, applicationResult, isApplicationJson } from "@/lib/applications/server";
import {
  parseSubmitBatchPayload,
  renderSubmitatorBatchEmail,
  resolveSubmitatorTargets,
  tailorSubmitatorPitches,
} from "@/lib/applications/submitator";
import { getDatabase } from "@/lib/db/database";
import { sendTransactionalEmail } from "@/lib/email/brevo";
import { configuredEmailOrigin, verifiedPrimaryEmail } from "@/lib/email/security";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) {
    return applicationJson({ ok: false, error: "Submitator batch filing is temporarily unavailable." }, 503);
  }

  let owner: string | null = null;
  try {
    ({ userId: owner } = await auth());
  } catch {
    return applicationJson({ ok: false, error: "Authentication check failed." }, 503);
  }

  if (!owner) {
    return applicationJson(
      {
        ok: false,
        error: "Sign in to queue your verified Submitator batch.",
        signUpUrl: "/sign-up?redirect_url=%2Fapp%2Fmatches%3Flaunch%3Dsubmitator",
      },
      401,
    );
  }

  if (!isApplicationJson(request)) {
    return applicationJson({ ok: false, error: "Send Submitator batch details as JSON." }, 415);
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = parseSubmitBatchPayload(rawBody);
  if (!parsed.ok) {
    return applicationJson({ ok: false, error: parsed.error }, 400);
  }

  const resolvedTargets = resolveSubmitatorTargets(parsed.data.targetSlugs);
  if (!resolvedTargets.ok) {
    return applicationJson({ ok: false, error: resolvedTargets.error }, 400);
  }

  try {
    const db = getDatabase();

    // Fail fast on insufficient quota before invoking optional LLM tailoring
    const balanceResult = await db.application_credit_balance({ p_owner: owner });
    if (!balanceResult.error && balanceResult.data) {
      const freeSlot = balanceResult.data.free === "available" ? 1 : 0;
      const paidCredits = typeof balanceResult.data.credits === "number" ? balanceResult.data.credits : 0;
      if (freeSlot + paidCredits < resolvedTargets.targets.length) {
        return applicationJson(
          {
            ok: false,
            code: "INSUFFICIENT_CREDITS",
            error: `You need ${resolvedTargets.targets.length} filing credit${resolvedTargets.targets.length === 1 ? "" : "s"} (${freeSlot + paidCredits} available). Unlock the 15-Submission Launch Pack in Settings.`,
            checkoutUrl: "/app/settings?checkout=pack",
            availableCredits: paidCredits,
            freeAvailable: freeSlot === 1,
          },
          409,
        );
      }
    }

    const tailored = await tailorSubmitatorPitches(parsed.data, resolvedTargets.targets);

    const payloadJson = {
      companyName: parsed.data.companyName,
      tagline: parsed.data.tagline,
      description: parsed.data.description,
      websiteUrl: parsed.data.websiteUrl,
      category: parsed.data.category,
      stage: parsed.data.stage,
      tailoredWithAi: tailored.tailoredWithAi,
      aiModel: tailored.model,
    };

    const batchResult = await db.create_submitator_batch({
      p_owner: owner,
      p_payload: payloadJson,
      p_targets: tailored.targets,
      p_request_id: parsed.data.requestId,
    });

    if (batchResult.error || !batchResult.data) {
      if (batchResult.error?.code === "PT409" && /credit/i.test(batchResult.error.message)) {
        return applicationJson(
          {
            ok: false,
            code: "INSUFFICIENT_CREDITS",
            error: batchResult.error.message,
            checkoutUrl: "/app/settings?checkout=pack",
          },
          409,
        );
      }
      return applicationResult(batchResult, "create_submitator_batch");
    }

    const created = batchResult.data;
    const dockets = Array.isArray(created.dockets) ? created.dockets : [];

    // Resolve recipient email (verified Clerk email preferred, fallback to user email or validated form email)
    let recipientEmail = parsed.data.founderEmail;
    try {
      const user = await currentUser();
      const verified = verifiedPrimaryEmail(user)?.emailAddress;
      const fallbackPrimary = user?.primaryEmailAddress?.emailAddress;
      recipientEmail = verified || fallbackPrimary || recipientEmail;
    } catch {
      // Optional Clerk enrichment failure leaves founderEmail intact
    }

    let emailDispatched = false;
    if (recipientEmail) {
      const origin = configuredEmailOrigin()?.origin || "https://tryfundme.in";
      const message = renderSubmitatorBatchEmail({
        origin,
        companyName: parsed.data.companyName,
        dockets,
        slaDeadlineAt: created.slaDeadlineAt,
        creditsUsed: created.creditsUsed,
        freeCreditUsed: created.freeCreditUsed,
      });
      const emailResult = await sendTransactionalEmail(recipientEmail, message, {
        idempotencyKey: `submitator-batch:${created.batchId}`,
      });
      emailDispatched = emailResult.ok;
    }

    await db.insertAnalytics("submitator_batch_created", created.batchId, owner, {
      targetCount: dockets.length,
      creditsUsed: created.creditsUsed,
      freeCreditUsed: created.freeCreditUsed,
      tailoredWithAi: tailored.tailoredWithAi,
    }).catch(() => undefined);

    return applicationJson({
      ok: true,
      idempotent: Boolean(created.idempotent),
      batchId: created.batchId,
      slaDeadlineAt: created.slaDeadlineAt,
      guaranteeStatus: created.guaranteeStatus,
      creditsUsed: created.creditsUsed,
      freeCreditUsed: created.freeCreditUsed,
      remainingCredits: created.remainingCredits ?? null,
      dockets,
      proofUrl: dockets[0]?.proofUrl ?? null,
      emailDispatched,
      tailoredWithAi: tailored.tailoredWithAi,
      aiModel: tailored.model,
    });
  } catch (err) {
    console.error("Submitator batch submission failed", err);
    return applicationJson({ ok: false, error: "Batch submission could not be queued right now." }, 503);
  }
}
