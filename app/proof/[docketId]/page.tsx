import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

import { BrandLockup } from "@/components/ui/brand-lockup";
import { DOCKET_STATUS_META, type DocketStatus, type PublicDocketProof } from "@/lib/applications/submitator";
import { getDatabase } from "@/lib/db/database";

export const dynamic = "force-dynamic";

type ProofPageProps = {
  params: Promise<{ docketId: string }>;
};

const TIMELINE_STEPS: Array<{ key: DocketStatus; label: string; detail: string }> = [
  { key: "queued", label: "Queued", detail: "Payload validated & SLA timer started" },
  { key: "processing", label: "Processing", detail: "Assets & portal answers formatted" },
  { key: "submitted", label: "Submitted", detail: "Dispatched to target portal" },
  { key: "delivery_verified", label: "Live & Verified", detail: "Portal confirmation receipt verified" },
];

function normalizeDocketCode(raw: string): string {
  return decodeURIComponent(raw).trim().replace(/^#/, "").toUpperCase();
}

function isValidDocketFormat(code: string): boolean {
  return /^FD-SUB-[A-Z0-9-]{4,32}$/.test(code);
}

function formatUtcTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function resolveSlaCopy(proof: PublicDocketProof): {
  label: string;
  detail: string;
  toneClass: string;
} {
  if (proof.guaranteeStatus === "fulfilled" || proof.status === "delivery_verified") {
    return {
      label: "Fulfilled Within 48h SLA",
      detail: "Delivery verified and permanently recorded on this docket.",
      toneClass: "border-[#107e3e]/25 bg-[#f5fff7] text-[#107e3e]",
    };
  }
  if (proof.guaranteeStatus === "refunded") {
    return {
      label: "100% Guarantee Refunded",
      detail: "This batch qualified under the 48-hour money-back SLA and has been refunded.",
      toneClass: "border-[#171513]/15 bg-white text-[#171513]",
    };
  }
  const deadlineMs = Date.parse(proof.slaDeadlineAt);
  const pastDeadline = Number.isFinite(deadlineMs) && Date.now() > deadlineMs;
  if (proof.guaranteeStatus === "refund_eligible" || pastDeadline) {
    return {
      label: "SLA Elapsed — Refund Eligible",
      detail: "Verification remained incomplete past the 48-hour SLA deadline; eligible for 100% money-back refund.",
      toneClass: "border-[#e84b3c]/30 bg-[#fff7f5] text-[#e84b3c]",
    };
  }
  const hoursRemaining = Number.isFinite(deadlineMs)
    ? Math.max(1, Math.ceil((deadlineMs - Date.now()) / 3_600_000))
    : 48;
  return {
    label: `48h Money-Back SLA Active (${hoursRemaining}h remaining)`,
    detail: `Guaranteed submission verification before ${formatUtcTimestamp(proof.slaDeadlineAt)} or 100% refund.`,
    toneClass: "border-[#ff6b3d]/30 bg-[#fffaf5] text-[#b1421f]",
  };
}

export async function generateMetadata({ params }: ProofPageProps): Promise<Metadata> {
  const { docketId } = await params;
  const code = normalizeDocketCode(docketId);
  if (!isValidDocketFormat(code)) {
    return {
      title: "Submission Docket Proof — FundMe",
      description: "Verify live startup submission status and 48-hour delivery guarantee receipts.",
    };
  }
  return {
    title: `Docket ${code} — Verified Submission Proof | FundMe`,
    description: `Redacted public verification receipt and 48-hour SLA status for submission docket ${code}.`,
    robots: { index: false, follow: false },
  };
}

export default async function PublicDocketProofPage({ params }: ProofPageProps) {
  const { docketId } = await params;
  const code = normalizeDocketCode(docketId);

  if (!isValidDocketFormat(code)) {
    notFound();
  }

  let proof: PublicDocketProof | null = null;
  let dbUnavailable = false;
  try {
    const db = getDatabase();
    const res = await db.get_public_docket_proof({ p_docket_code: code });
    if (res.error) {
      dbUnavailable = true;
    } else {
      proof = res.data;
    }
  } catch {
    dbUnavailable = true;
  }

  if (dbUnavailable) {
    return (
      <div className="min-h-screen bg-[#fcfaf7] text-[#171513] px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-2xl rounded-3xl border border-[#171513]/10 bg-white p-8 shadow-xs">
          <Link href="/" className="inline-flex min-h-11 items-center">
            <BrandLockup size="sm" />
          </Link>
          <h1 className="mt-6 text-2xl font-extrabold tracking-tight">Docket Verification Unavailable</h1>
          <p className="mt-3 text-sm text-[#5e5750] leading-relaxed">
            Live verification for docket <span className="font-mono font-bold text-[#171513]">{code}</span> is temporarily unavailable. Check again shortly or sign in to view your workspace tracker.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/app/tracker"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#171513] px-5 py-2.5 text-sm font-bold text-white"
            >
              <span>Open Application Tracker</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!proof) {
    notFound();
  }

  const statusMeta = DOCKET_STATUS_META[proof.status] ?? DOCKET_STATUS_META.queued;
  const slaInfo = resolveSlaCopy(proof);
  const currentStep = statusMeta.step;
  const isErrorState = proof.status === "action_needed" || proof.status === "delivery_failed";

  return (
    <div className="min-h-screen bg-[#fcfaf7] text-[#171513] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#171513]/[0.08] pb-5">
          <Link href="/" className="inline-flex min-h-11 items-center">
            <BrandLockup size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/app/tracker"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#171513]/15 bg-white px-4 py-2 text-xs font-bold text-[#171513] hover:bg-[#171513]/[0.04] transition-colors"
            >
              <span>Open Unified Tracker</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <main className="space-y-6">
          {/* Primary Proof Receipt Card */}
          <section className="rounded-3xl border border-[#171513]/[0.1] bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgba(18,15,11,0.04)]">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#171513]/[0.08] pb-6">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#171513]/[0.05] px-3 py-1 font-mono text-xs font-bold text-[#ff6b3d]">
                    <FileCheck2 className="h-3.5 w-3.5" />
                    <span>{proof.docketCode}</span>
                  </span>
                  <span className="rounded-full bg-[#171513]/[0.05] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#5e5750]">
                    {proof.targetKind.replace(/_/g, " ")}
                  </span>
                </div>
                <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171513]">
                  {proof.targetName} Submission Proof
                </h1>
                <p className="mt-1.5 text-sm text-[#5e5750]">
                  Startup: <strong className="text-[#171513]">{proof.startupLabel}</strong>
                  {proof.category ? ` · ${proof.category}` : ""} · Batch of {proof.batchTargetCount}
                </p>
              </div>

              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                  proof.status === "delivery_verified"
                    ? "border-[#107e3e]/25 bg-[#f5fff7] text-[#107e3e]"
                    : isErrorState
                      ? "border-[#e84b3c]/30 bg-[#fff7f5] text-[#e84b3c]"
                      : "border-[#ff6b3d]/30 bg-[#fffaf5] text-[#b1421f]"
                }`}
              >
                {proof.status === "delivery_verified" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : isErrorState ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  <Clock className="h-4 w-4" />
                )}
                <span>{statusMeta.label}</span>
              </div>
            </div>

            {/* 4-Step Verification Lifecycle */}
            <div className="mt-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#746b61] mb-4">
                Verification Lifecycle
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {TIMELINE_STEPS.map((step, index) => {
                  const stepNum = index + 1;
                  const isCompleted = proof.status === "delivery_verified"
                    ? true
                    : stepNum < currentStep || (step.key === proof.status);
                  const isCurrent = step.key === proof.status;
                  return (
                    <div
                      key={step.key}
                      className={`rounded-2xl border p-3.5 transition-colors ${
                        isCurrent
                          ? "border-[#ff6b3d] bg-[#fffaf5]"
                          : isCompleted
                            ? "border-[#107e3e]/25 bg-[#f5fff7]"
                            : "border-[#171513]/[0.08] bg-[#fcfaf7]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold text-[#171513]">{step.label}</span>
                        {isCompleted ? (
                          <CheckCircle2 className={`h-3.5 w-3.5 ${isCurrent && proof.status !== "delivery_verified" ? "text-[#ff6b3d]" : "text-[#107e3e]"}`} />
                        ) : (
                          <span className="h-2 w-2 rounded-full bg-[#171513]/20" />
                        )}
                      </div>
                      <p className="text-[11px] leading-relaxed text-[#5e5750]">{step.detail}</p>
                    </div>
                  );
                })}
              </div>
              {isErrorState && (
                <div className="mt-3 rounded-2xl border border-[#e84b3c]/30 bg-[#fff7f5] p-3.5 text-xs text-[#a33b1d]">
                  <strong>{statusMeta.label}:</strong> {statusMeta.description}
                </div>
              )}
            </div>

            {/* 48h Money-Back SLA Banner */}
            <div className={`mt-6 rounded-2xl border p-4 sm:p-5 ${slaInfo.toneClass}`}>
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-extrabold">{slaInfo.label}</div>
                  <p className="mt-1 text-xs leading-relaxed opacity-90">{slaInfo.detail}</p>
                </div>
              </div>
            </div>

            {/* Target Portal & Redacted Receipt Metadata */}
            <div className="mt-6 rounded-2xl border border-[#171513]/[0.08] bg-[#fcfaf7] p-5 space-y-3 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#171513]/[0.06] pb-2.5">
                <span className="text-[#5e5750]">Target Portal</span>
                {proof.submissionUrl ? (
                  <a
                    href={proof.submissionUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-[#171513] hover:text-[#ff6b3d] underline underline-offset-4"
                  >
                    <span>{proof.targetName} Official Intake</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <strong className="text-[#171513]">{proof.targetName}</strong>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#171513]/[0.06] pb-2.5">
                <span className="text-[#5e5750]">Receipt Fingerprint</span>
                <span className="font-mono text-xs font-bold text-[#171513] tabular-nums">
                  {proof.receiptFingerprint}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#171513]/[0.06] pb-2.5">
                <span className="text-[#5e5750]">Portal Confirmation</span>
                <span className="font-semibold text-[#171513]">
                  {proof.hasConfirmationReceipt ? "Verified portal receipt on file" : "Queued for portal dispatch"}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#171513]/[0.06] pb-2.5">
                <span className="text-[#5e5750]">Queued At</span>
                <span className="font-mono text-xs text-[#171513] tabular-nums">
                  {formatUtcTimestamp(proof.createdAt)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#5e5750]">Last Updated</span>
                <span className="font-mono text-xs text-[#171513] tabular-nums">
                  {formatUtcTimestamp(proof.updatedAt)}
                </span>
              </div>
            </div>

            {/* Privacy Redaction Notice */}
            <p className="mt-5 text-[11px] leading-relaxed text-[#746b61]">
              Redacted public verification view: founder email, pitch deck content, tailored submission copy, and private correspondence are never exposed on public proof links.
            </p>
          </section>

          <footer className="rounded-3xl border border-[#171513]/[0.08] bg-white p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#171513]">Automate your own directory &amp; grant filings</h2>
              <p className="text-xs text-[#5e5750] mt-0.5">
                Roast your pitch deck free and get verifiable docket proof within 48 hours.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ff6b3d] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#e85b2e] transition-colors shrink-0"
            >
              <span>Start Free Deck Roast</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </footer>
        </main>
      </div>
    </div>
  );
}
