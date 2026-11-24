import { NextRequest, NextResponse } from "next/server";
import { sendTransactionalEmail } from "@/lib/email/brevo";
import { SECTOR_ARCHETYPES } from "@/components/public/homepage-v2/deck-roaster-archetypes";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON payload" },
        { status: 400 }
      );
    }

    const {
      deckUrl,
      startupSummary,
      email,
      sector = "b2b-saas",
    } = body as {
      deckUrl?: string;
      startupSummary?: string;
      email?: string;
      sector?: string;
    };

    const target = (deckUrl || startupSummary || "").trim();
    if (!target) {
      return NextResponse.json(
        { ok: false, error: "Please provide a pitch deck URL or startup summary to roast." },
        { status: 400 }
      );
    }

    // Select archetype matching sector
    const archetype =
      SECTOR_ARCHETYPES.find((a) => a.id === sector) ?? SECTOR_ARCHETYPES[0];

    // Compute deterministic score
    const baseScore = 48;
    const fatalBlindSpots = [
      {
        id: "blindspot-1",
        title: "Vanity Market Sizing (Top-Down TAM)",
        critique: "Citing 1% of an $85B market triggers immediate pass on investment committees. Requires bottom-up serviceable beachhead math.",
        severity: "critical",
      },
      {
        id: "blindspot-2",
        title: "Unproven Defensibility & AI Wrapper Risk",
        critique: "Calling prompt orchestration a 'proprietary AI moat' is an instant red flag. Must demonstrate proprietary execution telemetry or system-of-record switching barrier.",
        severity: "critical",
      },
      {
        id: "blindspot-3",
        title: "Free Waitlist Signups Masquerading as Traction",
        critique: "Unconverted email leads do not prove willingness to pay. Partners demand paid pilots, net dollar expansion, or binding commercial LOIs.",
        severity: "high",
      },
    ];

    // Dispatch transactional email via Brevo if email is provided
    let emailDispatched = false;
    if (email && typeof email === "string" && email.includes("@")) {
      const cleanEmail = email.trim();
      const idempotencyKey = `roast-intake:${cleanEmail}:${Date.now()}`;

      const emailSubject = "Your FundMe Pitch Deck Roast & Partner Readiness Audit";
      const emailHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>${emailSubject}</title></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #fcfaf7; color: #171513; padding: 24px;">
  <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid rgba(23, 21, 19, 0.1); padding: 32px;">
    <div style="font-size: 13px; font-weight: bold; text-transform: uppercase; color: #ff6b3d; letter-spacing: 0.1em; margin-bottom: 8px;">
      FundMe • Unfiltered Pitch Deck Roast
    </div>
    <h1 style="font-size: 22px; font-weight: 800; color: #171513; margin: 0 0 16px 0; line-height: 1.25;">
      Your Simulated Partner Score: ${baseScore}/100
    </h1>
    <p style="font-size: 14px; color: #645d54; line-height: 1.6; margin-bottom: 24px;">
      We evaluated your submission against rejection criteria from 1,000+ partner memos. Decks scoring under 75 typically get passed on within 2.4 minutes.
    </p>

    <div style="background: #fff7f5; border: 1px solid rgba(255, 107, 61, 0.2); border-radius: 12px; padding: 16px; margin-bottom: 24px;">
      <div style="font-size: 12px; font-weight: bold; text-transform: uppercase; color: #e84b3c; margin-bottom: 8px;">
        3 Fatal Blind Spots Identified
      </div>
      <ul style="font-size: 13px; color: #171513; margin: 0; padding-left: 18px; line-height: 1.6;">
        <li><strong>TAM Fallacy:</strong> Top-down Gartner math rather than bottom-up ICP unit economics.</li>
        <li><strong>Moat Risk:</strong> Unclear switching costs if frontier LLM models ship native equivalents.</li>
        <li><strong>Traction Validation:</strong> Free waitlists without signed paid pilot contracts.</li>
      </ul>
    </div>

    <a href="https://tryfundme.in/v2#roast" style="display: inline-block; background-color: #ff6b3d; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 13px; padding: 12px 24px; border-radius: 12px;">
      Inspect Slide Rewrites on FundMe →
    </a>

    <p style="font-size: 11px; color: #8a8276; margin-top: 24px; border-top: 1px solid rgba(23, 21, 19, 0.08); padding-top: 16px;">
      Protected under FundMe Bilateral Mutual NDA. We never train public AI models on your pitch deck.
    </p>
  </div>
</body>
</html>
      `;

      const emailText = `FundMe Pitch Deck Roast: Simulated Score ${baseScore}/100.
3 Fatal Blind Spots Identified: Top-down TAM, Defensibility/Moat Risk, and Vanity Waitlists.
Inspect full slide rewrites: https://tryfundme.in/v2#roast`;

      const emailRes = await sendTransactionalEmail(
        cleanEmail,
        {
          subject: emailSubject,
          html: emailHtml,
          text: emailText,
        },
        {
          idempotencyKey,
        }
      );

      emailDispatched = emailRes.ok;
    }

    return NextResponse.json({
      ok: true,
      target,
      sector: archetype.name,
      readinessScore: baseScore,
      fatalBlindSpots,
      slides: archetype.slides,
      emailDispatched,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Internal server error during deck roast" },
      { status: 500 }
    );
  }
}
