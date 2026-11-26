import { ImageResponse } from "next/og";
import { getPublicShareReport } from "@/lib/assessment/share-server";

export const alt = "FundMe Funding Readiness Scorecard";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

type Props = {
  params: Promise<{ shareToken: string }>;
};

function formatDimensionLabel(id: string | undefined, dimensions: Array<{ id: string; label: string; score: number }>): {
  label: string;
  score: number | null;
} {
  if (!id) {
    return { label: "10-Dimension Partner Audit", score: null };
  }
  const match = dimensions.find((dim) => dim.id === id);
  if (match) {
    return { label: match.label, score: match.score };
  }
  const humanized = id
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return { label: humanized, score: null };
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export default async function ShareScorecardOgImage({ params }: Props) {
  const { shareToken } = await params;
  const report = await getPublicShareReport(shareToken).catch(() => null);

  const startupName = report?.startupName
    ? truncateText(report.startupName, 48)
    : "FundMe Readiness Audit";
  const hasReport = Boolean(report);
  const readinessScore = report ? Math.max(0, Math.min(100, Math.round(report.readinessScore))) : null;
  const verdict = report?.verdict
    ? truncateText(report.verdict, 58)
    : "Partner-Ready Pitch Deck Diagnosis";
  const conciseVerdict = report?.conciseVerdict
    ? truncateText(report.conciseVerdict, 128)
    : "Benchmark your deck across 10 investor dimensions, spot fatal blind spots, and match with active VCs & grants.";

  const strongest = report
    ? formatDimensionLabel(report.strongestDimension, report.dimensions ?? [])
    : { label: "10-Dimension VC & Grant Evaluation", score: null };

  const coverageText = report
    ? `${Math.max(0, Math.min(100, Math.round(report.evidenceCoverage)))}% evidence coverage`
    : "Zero PII · Public benchmark scorecard";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#fcfaf7",
          color: "#171513",
          padding: "52px 60px",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          border: "1px solid #e5ddd1",
        }}
      >
        {/* Top Bar: Brand & Scorecard Pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                backgroundColor: "#171513",
                color: "#fcfaf7",
                fontSize: "22px",
                fontWeight: 800,
              }}
            >
              F
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.03em", color: "#171513" }}>
                FundMe
              </span>
              <span style={{ fontSize: "13px", fontWeight: 600, color: "#645d54" }}>
                Funding Readiness Scorecard
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 20px",
              borderRadius: "999px",
              backgroundColor: "#fff3ed",
              border: "1px solid rgba(255, 107, 61, 0.35)",
              color: "#b1401b",
              fontSize: "16px",
              fontWeight: 700,
            }}
          >
            {verdict}
          </div>
        </div>

        {/* Center Hero: Startup Name + Score + Top Strength */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "44px",
            width: "100%",
            backgroundColor: "#ffffff",
            border: "1px solid #e5ddd1",
            borderRadius: "28px",
            padding: "40px 44px",
          }}
        >
          {/* Left: Startup Details */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              gap: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "44px",
                fontWeight: 800,
                lineHeight: 1.1,
                letterSpacing: "-0.035em",
                color: "#171513",
              }}
            >
              {startupName}
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "20px",
                lineHeight: 1.45,
                color: "#5f584f",
              }}
            >
              {conciseVerdict}
            </div>

            {/* Top Strength Dimension */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                marginTop: "6px",
                padding: "12px 18px",
                borderRadius: "14px",
                backgroundColor: "#f4faf6",
                border: "1px solid rgba(36, 107, 72, 0.22)",
              }}
            >
              <span
                style={{
                  fontSize: "13px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "#246b48",
                }}
              >
                Top Strength
              </span>
              <span style={{ fontSize: "17px", fontWeight: 700, color: "#171513" }}>
                {strongest.label}
                {strongest.score !== null ? ` · ${strongest.score}/100` : ""}
              </span>
            </div>
          </div>

          {/* Right: Bold Score Module */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: "280px",
              height: "240px",
              borderRadius: "24px",
              backgroundColor: "#fcfaf7",
              border: "2px solid rgba(255, 107, 61, 0.28)",
              padding: "24px",
            }}
          >
            <span
              style={{
                fontSize: "13px",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                color: "#645d54",
                marginBottom: "6px",
              }}
            >
              {hasReport ? "Readiness Score" : "Benchmark"}
            </span>
            <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
              <span
                style={{
                  fontSize: hasReport ? "96px" : "60px",
                  fontWeight: 900,
                  lineHeight: 1,
                  letterSpacing: "-0.05em",
                  color: "#ff6b3d",
                }}
              >
                {hasReport ? `${readinessScore}` : "0–100"}
              </span>
              {hasReport && (
                <span style={{ fontSize: "26px", fontWeight: 700, color: "#645d54" }}>
                  /100
                </span>
              )}
            </div>
            <span style={{ fontSize: "14px", fontWeight: 600, color: "#645d54", marginTop: "10px" }}>
              {coverageText}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <span style={{ fontSize: "18px", fontWeight: 700, color: "#171513" }}>
            Audited on tryfundme.in
          </span>
          <span style={{ fontSize: "16px", fontWeight: 600, color: "#645d54" }}>
            Audit your pitch deck free · Earn +1 filing credit on referral
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
