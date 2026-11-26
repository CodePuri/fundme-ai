"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

import { PageShell } from "@/components/app/page-shell";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader, PanelMeta, PanelTitle } from "@/components/ui/panel";
import { StatusBadge, statusTone } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { type ApplicationQuestion, type ProgramStatus } from "@/lib/demo-data";
import { formatTimestamp, wordCount } from "@/lib/utils";

const DEFAULT_LOGS = [
  "Opening the program application portal",
  "Reading founder profile and startup context",
  "Selecting the strongest one-line company description",
  "Drafting the first answer in program-specific voice constraints",
  "Typing answer into the first form field",
  "Reading traction and recovered revenue proof",
  "Drafting the long-form product answer",
  "Typing the final pass into the application form",
];

function buildDemoLog(programName: string) {
  return [
    `Opening ${programName} application portal`,
    ...DEFAULT_LOGS.slice(1),
  ];
}

function sanitizeDownloadFileName(programName: string) {
  return `${programName.replace(/[^a-z0-9]+/gi, "_")}_FundMe_Draft.txt`;
}

function downloadAnswers(fileName: string, answers: Array<{ question: string; answer: string }>) {
  const body = answers.map((item, index) => `${index + 1}. ${item.question}\n${item.answer}`).join("\n\n");
  const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

type WorkspaceBreadcrumb = {
  label: string;
  href?: string;
};

type WorkspaceContextCard = {
  label: string;
  text: string;
};

type BillingBalanceSnapshot = {
  free: string;
  credits: number;
} | null;

type ApplicationWorkspaceViewProps = {
  backHref: string;
  backLabel: string;
  breadcrumbs: WorkspaceBreadcrumb[];
  programName: string;
  programSubtitle: string;
  status: ProgramStatus;
  logo: ReactNode;
  questions: ApplicationQuestion[];
  fitSummary: string;
  requirements: string[];
  gaps: string[];
  contextCards: WorkspaceContextCard[];
  onCycleAnswer: (questionId: string) => void;
  onSaveAnswer: (questionId: string, answer: string) => void;
  onMarkReady: (questionId: string) => void;
  externalApplyHref?: string;
  creditsRemaining?: number | null;
  freeFilingAvailable?: boolean;
};

export function ApplicationWorkspaceView({
  backHref,
  backLabel,
  breadcrumbs,
  programName,
  programSubtitle,
  status,
  logo,
  questions,
  fitSummary,
  requirements,
  gaps,
  contextCards,
  onCycleAnswer,
  onSaveAnswer,
  onMarkReady,
  externalApplyHref,
  creditsRemaining,
  freeFilingAvailable,
}: ApplicationWorkspaceViewProps) {
  const [demoOpen, setDemoOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [billingBalance, setBillingBalance] = useState<BillingBalanceSnapshot>(null);
  const [billingChecked, setBillingChecked] = useState(false);

  useEffect(() => {
    if (creditsRemaining !== undefined) return;
    const controller = new AbortController();
    async function loadCreditBalance() {
      try {
        const res = await fetch("/api/billing", { cache: "no-store", signal: controller.signal });
        if (!res.ok) return;
        const data = (await res.json()) as { balance?: BillingBalanceSnapshot };
        if (!controller.signal.aborted && data.balance) {
          setBillingBalance(data.balance);
        }
      } catch {
        // Ignore when previewing unauthenticated or offline.
      } finally {
        if (!controller.signal.aborted) setBillingChecked(true);
      }
    }
    void loadCreditBalance();
    return () => controller.abort();
  }, [creditsRemaining]);

  useEffect(() => {
    if (!demoOpen) {
      return;
    }

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const nextElapsed = Math.min(Date.now() - startedAt, 12000);
      setElapsed(nextElapsed);
      if (nextElapsed >= 12000) {
        window.clearInterval(timer);
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [demoOpen]);

  const demoLog = useMemo(() => buildDemoLog(programName), [programName]);

  const visibleLogs = useMemo(
    () => demoLog.slice(0, Math.min(demoLog.length, Math.floor(elapsed / 1500))),
    [demoLog, elapsed],
  );

  const resolvedCredits = creditsRemaining !== undefined ? creditsRemaining : billingBalance?.credits ?? null;
  const resolvedFreeAvailable =
    freeFilingAvailable !== undefined ? freeFilingAvailable : billingBalance?.free === "available";
  const isOutOfCredits =
    creditsRemaining !== undefined
      ? (creditsRemaining ?? 0) <= 0 && !freeFilingAvailable
      : billingChecked && billingBalance !== null && !resolvedFreeAvailable && (billingBalance.credits ?? 0) <= 0;

  return (
    <PageShell>
      <div className="flex flex-col gap-3">
        <Link className="inline-flex min-h-11 items-center text-base sm:text-[13px] text-[var(--text-muted)] hover:text-[var(--text-primary)]" href={backHref}>
          {backLabel}
        </Link>
        <Breadcrumbs items={breadcrumbs} />
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          {logo}
          <div>
            <h1 className="text-[32px] font-semibold leading-none tracking-[-0.04em] text-[var(--text-primary)]">
              {programName}
            </h1>
            <div className="mt-2 text-[14px] text-[var(--text-muted)]">{programSubtitle}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {externalApplyHref ? (
            <a
              className="inline-flex min-h-11 items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-4 text-base sm:text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--focus-ring-offset)]"
              href={externalApplyHref}
              rel="noreferrer"
              target="_blank"
            >
              Open application
            </a>
          ) : null}
          <Button
            className="min-h-11 whitespace-nowrap text-amber-500 hover:text-amber-600 dark:text-[var(--accent-amber)] dark:hover:text-amber-400"
            onClick={() => {
              setElapsed(0);
              setDemoOpen(true);
            }}
            variant="secondary"
          >
            Watch AI Fill This →
          </Button>
          <StatusBadge className="text-[11px]" tone={statusTone(status)}>
            {status}
          </StatusBadge>
        </div>
      </div>

      {isOutOfCredits ? (
        <Panel className="border-[#ff6b3d]/40 bg-[#ff6b3d]/8" tone="amber">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <PanelTitle>Out of Submission Credits — Unlock 15 More</PanelTitle>
              <p className="mt-1 text-base sm:text-sm text-[var(--text-muted)]">
                Your free first filing has been used and you have 0 paid credits left. Unlock the 15-Submission Launch Pack (₹3,000 / $35 one-time, non-expiring, 48h 100% money-back SLA) to approve and file this packet.
              </p>
            </div>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#ff6b3d] px-5 py-2.5 text-base sm:text-sm font-semibold text-white hover:bg-[#e85b2e] transition-colors"
              href="/app/settings?checkout=pack"
            >
              Unlock 15 Submission Credits →
            </Link>
          </div>
        </Panel>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="flex flex-col gap-5">
          {questions.map((question) => (
            <Panel key={question.id}>
              <PanelHeader>
                <div className="max-w-[720px]">
                  <PanelMeta>Question</PanelMeta>
                  <PanelTitle className="mt-2 text-[16px]">{question.question}</PanelTitle>
                </div>
                <StatusBadge className="text-[11px]" tone={question.ready ? "green" : "neutral"}>
                  {question.ready ? "Ready" : "Drafting"}
                </StatusBadge>
              </PanelHeader>

              <PanelBody>
                <Textarea
                  className="min-h-[160px] text-base sm:text-sm"
                  onChange={(event) => onSaveAnswer(question.id, event.target.value)}
                  value={question.answer}
                />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4 text-[12px] text-[var(--text-faint)]">
                    <span>{wordCount(question.answer)} words</span>
                    <span>{question.answer.length} chars</span>
                    <span>Last saved {formatTimestamp(question.lastSaved)}</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button className="min-h-11" onClick={() => onCycleAnswer(question.id)} variant="ghost">
                      Regenerate
                    </Button>
                    <Button className="min-h-11" onClick={() => onSaveAnswer(question.id, question.answer)} variant="secondary">
                      Save Draft
                    </Button>
                    <Button className="min-h-11" onClick={() => onMarkReady(question.id)} variant="primary">
                      Mark as Ready
                    </Button>
                  </div>
                </div>
              </PanelBody>
            </Panel>
          ))}
        </div>

        <Panel className="h-fit xl:sticky xl:top-28">
          <PanelHeader className="block">
            <PanelTitle className="text-[12px] uppercase tracking-[0.14em]">Application Context</PanelTitle>
          </PanelHeader>
          <PanelBody className="flex flex-col gap-3">
            {resolvedCredits !== null || resolvedFreeAvailable ? (
              <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
                <Badge size="sm" tone={isOutOfCredits ? "amber" : "green"}>
                  {isOutOfCredits
                    ? "0 credits remaining"
                    : resolvedFreeAvailable
                      ? "1st filing free"
                      : `${resolvedCredits} credits available`}
                </Badge>
                <div className="mt-2 flex items-center justify-between gap-2 text-[13px] text-[var(--text-muted)]">
                  <span>{isOutOfCredits ? "Top up to file this application." : "Credits never expire."}</span>
                  <Link className="font-medium underline text-[var(--text-primary)]" href="/app/settings?checkout=pack">
                    {isOutOfCredits ? "Get 15 credits →" : "Manage"}
                  </Link>
                </div>
              </div>
            ) : null}

            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
              <Badge size="sm">Why this program</Badge>
              <div className="mt-3 text-[13px] leading-6 text-[var(--text-muted)]">{fitSummary}</div>
            </div>

            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
              <Badge size="sm">Requirements</Badge>
              <ul className="mt-3 list-disc pl-4 text-[13px] leading-6 text-[var(--text-muted)]">
                {requirements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
              <Badge size="sm">Gaps to address</Badge>
              <ul className="mt-3 list-disc pl-4 text-[13px] leading-6 text-[var(--text-muted)]">
                {gaps.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            {contextCards.map((card) => (
              <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4" key={card.label}>
                <Badge size="sm">{card.label}</Badge>
                <div className="mt-3 text-[13px] leading-6 text-[var(--text-muted)]">{card.text}</div>
              </div>
            ))}

            {questions.flatMap((question) =>
              question.sourceSnippets.map((snippet) => (
                <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4" key={`${question.id}-${snippet}`}>
                  <Badge size="sm">{question.id.toUpperCase()}</Badge>
                  <div className="mt-3 text-[13px] leading-6 text-[var(--text-muted)]">{snippet}</div>
                </div>
              )),
            )}
          </PanelBody>
        </Panel>
      </div>

      {demoOpen ? (
        <div className="fixed inset-0 z-50 bg-[rgba(17,17,17,0.18)] px-6 py-6 backdrop-blur-sm">
          <div className="grid h-full gap-6 xl:grid-cols-[1.6fr_1fr]">
            <div className="rounded-[18px] border border-[var(--border)] bg-[var(--bg)] p-5 shadow-[0_24px_80px_rgba(17,17,17,0.12)]">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
                <div className="text-[13px] text-[var(--text-faint)]">Preview · {programName} application form</div>
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-red-400/80" />
                  <span className="size-2 rounded-full bg-amber-300/80" />
                  <span className="size-2 rounded-full bg-green-400/80" />
                </div>
              </div>

              <div className="mt-5 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5">
                {questions.map((question, index) => {
                  const started = Math.max(0, elapsed - index * 2200);
                  const visibleCharacters = Math.max(0, Math.floor(started / 18));
                  const typedValue = question.answer.slice(0, visibleCharacters);

                  return (
                    <div
                      className="mb-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4 last:mb-0"
                      key={question.id}
                    >
                      <div className="text-[12px] uppercase tracking-[0.12em] text-[var(--text-faint)]">
                        Field {index + 1}
                      </div>
                      <div className="mt-2 text-[13px] text-[var(--text-primary)]">{question.question}</div>
                      <div className="mt-3 min-h-[78px] rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[13px] leading-6 text-[var(--text-muted)]">
                        {typedValue}
                        {started > 0 && typedValue.length < question.answer.length ? (
                          <span className="ml-0.5 inline-block h-4 w-px animate-pulse bg-[var(--text-primary)] align-middle" />
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[18px] border border-[var(--border)] bg-[var(--bg)] p-5 shadow-[0_24px_80px_rgba(17,17,17,0.12)]">
              <div className="border-b border-[var(--border)] pb-4">
                <div className="text-[13px] text-[var(--text-faint)]">Live action log</div>
                <div className="mt-2 text-[20px] font-medium tracking-[-0.03em] text-[var(--text-primary)]">
                  Agent execution trace
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3">
                {visibleLogs.map((item, index) => (
                  <motion.div
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-4 text-[13px] text-[var(--text-primary)]"
                    initial={{ opacity: 0, y: 10 }}
                    key={`${item}-${index}`}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                  >
                    {item}
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {elapsed >= 12000 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.4 }}
              className="fixed bottom-6 left-6 right-6 flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface-elevated)] px-6 py-4 shadow-[0_24px_80px_rgba(17,17,17,0.12)] xl:left-1/2 xl:right-auto xl:w-[800px] xl:-translate-x-1/2"
            >
              <Button className="min-h-11 whitespace-nowrap" onClick={() => setDemoOpen(false)} variant="ghost">
                Close
              </Button>
              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button className="min-h-11 whitespace-nowrap bg-[var(--surface)] hover:bg-[var(--surface-active)]" onClick={() => setDemoOpen(false)} variant="secondary">
                  Save Draft
                </Button>
                <Button
                  onClick={() =>
                    downloadAnswers(
                      sanitizeDownloadFileName(programName),
                      questions.map((item) => ({
                        question: item.question,
                        answer: item.answer,
                      })),
                    )
                  }
                  size="lg"
                  className="min-h-11 whitespace-nowrap border-none bg-amber-500 text-white shadow-[0_4px_16px_rgba(245,158,11,0.25)] hover:bg-amber-600 dark:bg-[var(--accent-amber)] dark:text-black dark:hover:bg-amber-400"
                >
                  Download answers →
                </Button>
              </div>
            </motion.div>
          ) : null}
        </div>
      ) : null}
    </PageShell>
  );
}
