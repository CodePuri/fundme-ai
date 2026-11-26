import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, createRateLimitResponse } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { MAX_PDF_BYTES, parsePdfBuffer, type IngestedPdf } from "@/lib/ingestion/pdf";
import { ingestWebsite, normalizeUrl, type IngestedWebsite } from "@/lib/ingestion/website";
import { ingestFounderProfile } from "@/lib/ingestion/founder";
import { buildStructuredEvidence } from "@/lib/assessment/evidence-model";
import { assessSession } from "@/lib/assessment/engine";
import { evaluateYcBenchmarkWithAi, synthesizeAssessmentWithAi } from "@/lib/assessment/ai-provider";
import { saveAssessmentToDatabase } from "@/lib/assessment/database";
import { sendTransactionalEmail } from "@/lib/email/brevo";
import { configuredEmailOrigin } from "@/lib/email/security";
import type {
  ArtifactMetadata,
  FundingReadinessReport,
  GrillSession,
  SlideTeardown,
} from "@/lib/assessment/types";
import { SECTOR_ARCHETYPES } from "@/components/public/homepage-v2/deck-roaster-archetypes";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildFallbackSlideTeardowns(
  parsedDeck: IngestedPdf | null,
  report: FundingReadinessReport,
): SlideTeardown[] {
  if (parsedDeck?.success && parsedDeck.slideSections.length > 0) {
    return parsedDeck.slideSections.slice(0, 12).map((slide) => {
      const hasNumbers = /\d/.test(slide.content);
      const hasBuzzwords = /\b(first-mover|all-in-one|disrupt|revolutionary|1%\s+of)\b/i.test(slide.content);
      const isShort = slide.content.length < 45;
      const grade: SlideTeardown["grade"] = hasBuzzwords || isShort
        ? "fatal"
        : hasNumbers
          ? "strong"
          : "weak";
      const vcCritique = hasBuzzwords
        ? `Slide ${slide.slideIndex} leans on top-down or generic claims ("${slide.content.slice(0, 90)}"). Investment committees pass on unverified positioning.`
        : hasNumbers
          ? `Slide ${slide.slideIndex} includes concrete numbers ("${slide.content.slice(0, 90)}"). Verify source dates and customer retention beside the figure.`
          : `Slide ${slide.slideIndex} lacks quantified proof ("${slide.content.slice(0, 90)}"). Partners need measurable unit evidence here.`;
      const rewritePrompt = grade === "strong"
        ? `Keep the concrete metric on Slide ${slide.slideIndex} and pair it with cohort retention or time period.`
        : `Rewrite Slide ${slide.slideIndex} around one specific ICP, dollar cost, or verified customer metric.`;

      return {
        slideIndex: slide.slideIndex,
        title: slide.title,
        grade,
        vcCritique,
        rewritePrompt,
      };
    });
  }

  const keyDims = [
    { dimId: "problem-clarity", slideIndex: 2, title: "Problem Statement" },
    { dimId: "market-clarity", slideIndex: 4, title: "Market Sizing & Beachhead" },
    { dimId: "differentiation", slideIndex: 6, title: "Defensibility & Moat" },
    { dimId: "traction-proof", slideIndex: 8, title: "Traction & Velocity" },
    { dimId: "funding-narrative", slideIndex: 10, title: "Capital Ask & Milestones" },
  ] as const;

  return keyDims.map(({ dimId, slideIndex, title }) => {
    const dim = report.dimensions.find((d) => d.id === dimId);
    const score = dim?.score ?? 25;
    const grade: SlideTeardown["grade"] = score >= 65 ? "strong" : score >= 40 ? "weak" : "fatal";
    return {
      slideIndex,
      title,
      grade,
      vcCritique: dim?.explanation || "Supporting evidence was not present in the submitted URL or summary.",
      rewritePrompt: dim?.missingEvidence[0]
        ? `Add concrete proof for: ${dim.missingEvidence[0]}.`
        : "Tighten claim with dated customer or revenue numbers.",
    };
  });
}

function buildBlindSpots(report: FundingReadinessReport) {
  const severityRank = { high: 0, medium: 1, low: 2 } as const;
  const gaps = report.findings
    .filter((f) => f.type !== "strength")
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity])
    .slice(0, 4)
    .map((f) => ({
      id: f.id,
      title: f.dimension
        .split("-")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" "),
      critique: f.explanation,
      severity: f.severity === "high" ? "critical" : f.severity,
      dimension: f.dimension,
      action: f.action,
    }));

  if (gaps.length > 0) return gaps;

  return report.actions.slice(0, 3).map((action, idx) => ({
    id: `action-${idx + 1}`,
    title: action.title,
    critique: action.detail,
    severity: "medium",
    dimension: report.weakestDimension,
    action: action.detail,
  }));
}

export async function POST(req: NextRequest) {
  const rate = checkRateLimit(req, "roast", { maxRequests: 10, windowMs: 60_000 });
  if (!rate.allowed) {
    return createRateLimitResponse(rate.resetInMs);
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    const remoteIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("cf-connecting-ip") ||
      null;

    let mode = "roast";
    let startupName = "";
    let founderName = "";
    let websiteUrl = "";
    let startupSummary = "";
    let email = "";
    let sector = "b2b-saas";
    let turnstileToken = "";
    let answer = "";
    let promptQuestion = "";
    let benchmarkCompany = "";
    let winningAnswer = "";
    let pitchDeckBuffer: Buffer | null = null;
    let pitchDeckName = "";
    let pitchDeckSize = 0;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      mode = String(formData.get("mode") || "roast").trim();
      startupName = String(formData.get("startupName") || "").trim();
      founderName = String(formData.get("founderName") || "").trim();
      websiteUrl = String(formData.get("websiteUrl") || formData.get("deckUrl") || "").trim();
      startupSummary = String(formData.get("startupSummary") || formData.get("description") || "").trim();
      email = String(formData.get("email") || "").trim();
      sector = String(formData.get("sector") || "b2b-saas").trim();
      turnstileToken = String(formData.get("turnstileToken") || formData.get("cf-turnstile-response") || "").trim();

      const pitchDeckEntry = formData.get("pitchDeck");
      if (pitchDeckEntry && typeof pitchDeckEntry === "object" && "arrayBuffer" in pitchDeckEntry) {
        const file = pitchDeckEntry as File;
        if (file.size > 0) {
          if (file.size > MAX_PDF_BYTES) {
            return NextResponse.json(
              { ok: false, error: "Pitch deck exceeds 10 MB limit." },
              { status: 400 },
            );
          }
          const lowerName = (file.name || "").toLowerCase();
          if (lowerName && !lowerName.endsWith(".pdf") && file.type && !file.type.includes("pdf")) {
            return NextResponse.json(
              { ok: false, error: "Pitch deck must be a PDF file." },
              { status: 400 },
            );
          }
          pitchDeckName = file.name || "pitch-deck.pdf";
          pitchDeckSize = file.size;
          pitchDeckBuffer = Buffer.from(await file.arrayBuffer());
        }
      }
    } else {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400 });
      }
      const payload = body as Record<string, unknown>;
      mode = typeof payload.mode === "string" ? payload.mode.trim() : "roast";
      startupName = typeof payload.startupName === "string" ? payload.startupName.trim() : "";
      founderName = typeof payload.founderName === "string" ? payload.founderName.trim() : "";
      websiteUrl = typeof payload.websiteUrl === "string"
        ? payload.websiteUrl.trim()
        : typeof payload.deckUrl === "string"
          ? payload.deckUrl.trim()
          : "";
      startupSummary = typeof payload.startupSummary === "string"
        ? payload.startupSummary.trim()
        : typeof payload.description === "string"
          ? payload.description.trim()
          : "";
      email = typeof payload.email === "string" ? payload.email.trim() : "";
      sector = typeof payload.sector === "string" && payload.sector.trim() ? payload.sector.trim() : "b2b-saas";
      turnstileToken = typeof payload.turnstileToken === "string" ? payload.turnstileToken.trim() : "";
      answer = typeof payload.answer === "string"
        ? payload.answer.trim()
        : typeof payload.founderAnswer === "string"
          ? payload.founderAnswer.trim()
          : "";
      promptQuestion = typeof payload.promptQuestion === "string" ? payload.promptQuestion.trim() : "";
      benchmarkCompany = typeof payload.benchmarkCompany === "string" ? payload.benchmarkCompany.trim() : "";
      winningAnswer = typeof payload.winningAnswer === "string" ? payload.winningAnswer.trim() : "";
    }

    const turnstile = await verifyTurnstileToken(turnstileToken, remoteIp);
    if (!turnstile.ok) {
      return NextResponse.json(
        { ok: false, error: turnstile.error || "Bot verification failed." },
        { status: 400 },
      );
    }

    if (mode === "yc-benchmark") {
      if (!answer || answer.length < 10) {
        return NextResponse.json(
          { ok: false, error: "Enter at least 10 characters of your application answer to benchmark." },
          { status: 400 },
        );
      }
      const evaluation = await evaluateYcBenchmarkWithAi({
        answer,
        promptQuestion,
        benchmarkCompany,
        winningAnswer,
      });
      return NextResponse.json({
        ok: true,
        mode: "yc-benchmark",
        ...evaluation,
      });
    }

    const displayTarget = (pitchDeckName || websiteUrl || startupSummary || startupName).trim();
    if (!displayTarget) {
      return NextResponse.json(
        { ok: false, error: "Upload a pitch deck PDF, or paste a website URL or startup summary to roast." },
        { status: 400 },
      );
    }

    let parsedDeck: IngestedPdf | null = null;
    if (pitchDeckBuffer && pitchDeckBuffer.length > 0) {
      parsedDeck = await parsePdfBuffer(pitchDeckBuffer, pitchDeckName || "pitch-deck.pdf");
      if (!parsedDeck.success && !websiteUrl && !startupSummary) {
        return NextResponse.json(
          { ok: false, error: parsedDeck.error || "Could not extract readable text from that PDF." },
          { status: 400 },
        );
      }
    }

    let ingestedWeb: IngestedWebsite | null = null;
    const normalizedWebsiteUrl = websiteUrl ? normalizeUrl(websiteUrl) : "";
    if (normalizedWebsiteUrl) {
      ingestedWeb = await ingestWebsite(normalizedWebsiteUrl);
    }

    const cleanWebText = ingestedWeb?.cleanText?.trim() || "";
    const isLikelyLoginGate =
      cleanWebText.length < 40 ||
      (/(?:docsend\.com|drive\.google\.com|docs\.google\.com|canva\.com|figma\.com|notion\.so)/i.test(normalizedWebsiteUrl) &&
        cleanWebText.length < 600) ||
      (cleanWebText.length < 250 && /\b(?:sign in|log in|enable javascript|access denied|verify you are human)\b/i.test(cleanWebText));

    if (normalizedWebsiteUrl && !pitchDeckBuffer && !startupSummary && (!ingestedWeb?.success || isLikelyLoginGate)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Could not read that URL (DocSend and login-gated pages block crawlers). Upload your PDF deck or paste a summary instead.",
        },
        { status: 422 },
      );
    }

    const effectiveFounderName = founderName || "Founder";
    const effectiveDescription =
      startupSummary ||
      ingestedWeb?.description ||
      (parsedDeck?.slideSections[0]?.content ? parsedDeck.slideSections[0].content.slice(0, 280) : "");

    const founderInfo = ingestFounderProfile(effectiveFounderName, "Founder", "", null, null, null);

    const timestamp = new Date().toISOString();
    const artifacts: ArtifactMetadata[] = [];
    if (pitchDeckName) {
      artifacts.push({
        id: `pitch-deck-${randomUUID().slice(0, 8)}`,
        kind: "pitch-deck",
        name: pitchDeckName,
        size: pitchDeckSize,
        type: "application/pdf",
        status: "attached",
        attachedAt: timestamp,
        extractedText: parsedDeck?.extractedText,
        pageCount: parsedDeck?.pageCount,
        detectedSections: parsedDeck?.detectedSections,
      });
    }

    const evidenceRecord = buildStructuredEvidence({
      input: {
        founderName: effectiveFounderName,
        founderRole: "Founder",
        startupName,
        websiteUrl: normalizedWebsiteUrl,
        description: effectiveDescription,
        profileText: "",
        websiteTitle: ingestedWeb?.title || undefined,
        websiteDescription: ingestedWeb?.description || undefined,
        extractedWebsiteText: ingestedWeb?.cleanText || undefined,
        productSignals: ingestedWeb?.productSignals || undefined,
      },
      artifacts,
      website: ingestedWeb,
      deckPdf: parsedDeck,
      founderProfile: founderInfo,
      answers: {},
    });

    const session: GrillSession = {
      version: 1,
      mode: "demo",
      stage: "result",
      processingState: "assessing",
      input: {
        founderName: effectiveFounderName,
        founderRole: "Founder",
        startupName: evidenceRecord.startup.name,
        websiteUrl: normalizedWebsiteUrl,
        description: effectiveDescription,
        profileText: "",
        websiteTitle: ingestedWeb?.title || undefined,
        websiteDescription: ingestedWeb?.description || undefined,
        extractedWebsiteText: ingestedWeb?.cleanText || undefined,
        productSignals: ingestedWeb?.productSignals || undefined,
      },
      artifacts,
      conversation: [],
      answers: {},
      skippedQuestionIds: [],
      reviewedAt: timestamp,
      report: null,
      earlyAccess: { email, status: "idle", referralCode: null },
      persistenceWarning: null,
      updatedAt: timestamp,
    };

    const deterministicReport = assessSession(session, timestamp);
    const { report, aiMetadata } = await synthesizeAssessmentWithAi(evidenceRecord, deterministicReport);

    const slideTeardowns = report.slideTeardowns?.length
      ? report.slideTeardowns
      : buildFallbackSlideTeardowns(parsedDeck, report);

    const finalReport: FundingReadinessReport = {
      ...report,
      slideTeardowns,
    };
    session.report = finalReport;
    session.processingState = finalReport.completionState;

    const claimToken = randomUUID();
    session.claimToken = claimToken;

    let persisted = false;
    let persistenceWarning: string | null = null;
    try {
      const saved = await saveAssessmentToDatabase({
        claimToken,
        founderName: effectiveFounderName,
        startupName: evidenceRecord.startup.name,
        websiteUrl: normalizedWebsiteUrl || null,
        report: finalReport,
        rawSession: session,
      });
      persisted = Boolean(saved && (saved.id || saved.claim_token || saved.ok));
      if (!persisted) {
        persistenceWarning = "Assessment could not be persisted to database.";
      }
    } catch {
      persisted = false;
      persistenceWarning = "Assessment could not be persisted to database.";
    }

    const fatalBlindSpots = buildBlindSpots(finalReport);
    const archetype = SECTOR_ARCHETYPES.find((a) => a.id === sector) ?? SECTOR_ARCHETYPES[0];
    const shareUrl = persisted ? `/app/preview?claim_token=${encodeURIComponent(claimToken)}` : null;
    const claimUrl = shareUrl ? `/sign-up?redirect_url=${encodeURIComponent(shareUrl)}` : null;

    let emailDispatched = false;
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(email)) {
      const origin = configuredEmailOrigin()?.origin || "https://tryfundme.in";
      const fullClaimUrl = claimUrl ? `${origin}${claimUrl}` : `${origin}/assessment`;
      const safeStartupName = escapeHtml(evidenceRecord.startup.name);
      const safeTarget = escapeHtml(displayTarget);
      const safeVerdict = escapeHtml(finalReport.verdict);
      const safeClaimUrl = escapeHtml(fullClaimUrl);
      const blindSpotListHtml = fatalBlindSpots
        .map((spot) => `<li><strong>${escapeHtml(spot.title)}:</strong> ${escapeHtml(spot.critique)}</li>`)
        .join("");

      const emailSubject = `Your FundMe Pitch Deck Roast (${finalReport.readinessScore}/100) — ${evidenceRecord.startup.name}`;
      const emailHtml = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>${escapeHtml(emailSubject)}</title></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #fcfaf7; color: #171513; padding: 24px;">
  <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid rgba(23, 21, 19, 0.1); padding: 32px;">
    <div style="font-size: 13px; font-weight: bold; text-transform: uppercase; color: #ff6b3d; letter-spacing: 0.1em; margin-bottom: 8px;">
      FundMe • Pitch Deck Roast
    </div>
    <h1 style="font-size: 22px; font-weight: 800; color: #171513; margin: 0 0 8px 0; line-height: 1.25;">
      ${safeStartupName}: ${finalReport.readinessScore}/100
    </h1>
    <p style="font-size: 14px; font-weight: 600; color: #171513; margin: 0 0 12px 0;">${safeVerdict}</p>
    <p style="font-size: 13px; color: #645d54; line-height: 1.6; margin-bottom: 20px;">
      Evaluated source: <strong>${safeTarget}</strong>.
    </p>
    <div style="background: #fff7f5; border: 1px solid rgba(255, 107, 61, 0.2); border-radius: 12px; padding: 16px; margin-bottom: 24px;">
      <div style="font-size: 12px; font-weight: bold; text-transform: uppercase; color: #e84b3c; margin-bottom: 8px;">
        Key Gaps Flagged
      </div>
      <ul style="font-size: 13px; color: #171513; margin: 0; padding-left: 18px; line-height: 1.6;">
        ${blindSpotListHtml}
      </ul>
    </div>
    <a href="${safeClaimUrl}" style="display: inline-block; background-color: #ff6b3d; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 13px; padding: 12px 24px; border-radius: 12px;">
      Claim Full Report &amp; Matched Funds →
    </a>
    <p style="font-size: 11px; color: #8a8276; margin-top: 24px; border-top: 1px solid rgba(23, 21, 19, 0.08); padding-top: 16px;">
      Confidentiality assured. We never train public AI models on your pitch deck.
    </p>
  </div>
</body>
</html>`;

      const emailText = `FundMe Pitch Deck Roast — ${evidenceRecord.startup.name}: ${finalReport.readinessScore}/100 (${finalReport.verdict})
Evaluated source: ${displayTarget}
${fatalBlindSpots.map((spot) => `- ${spot.title}: ${spot.critique}`).join("\n")}

Claim your full report & matched investors/grants: ${fullClaimUrl}`;

      const emailRes = await sendTransactionalEmail(
        email,
        { subject: emailSubject, html: emailHtml, text: emailText },
        { idempotencyKey: `roast-intake:${claimToken}` },
      );
      emailDispatched = emailRes.ok;
    }

    return NextResponse.json({
      ok: true,
      persisted,
      ...(persistenceWarning ? { persistenceWarning } : {}),
      claimToken: persisted ? claimToken : null,
      shareUrl,
      claimUrl,
      target: displayTarget,
      startupName: evidenceRecord.startup.name,
      sector: archetype.name,
      readinessScore: finalReport.readinessScore,
      verdict: finalReport.verdict,
      conciseVerdict: finalReport.conciseVerdict,
      fatalBlindSpots,
      slideTeardowns,
      slides: slideTeardowns,
      parsedDeck: parsedDeck
        ? {
            filename: parsedDeck.filename,
            pageCount: parsedDeck.pageCount,
            detectedSections: parsedDeck.detectedSections,
          }
        : null,
      websiteIngested: Boolean(ingestedWeb?.success),
      emailDispatched,
      aiMetadata,
      aiProvider: aiMetadata.provider,
      aiModel: aiMetadata.model,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Internal server error during deck roast" },
      { status: 500 },
    );
  }
}
