"use client";

import React, { useState } from "react";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { WINNING_APPLICATIONS, type WinningApplication } from "./winning-applications-data";

interface WinningApplicationsVaultProps {
  onClaimFreeFiling?: () => void;
}

export function WinningApplicationsVault({ onClaimFreeFiling }: WinningApplicationsVaultProps) {
  const [selectedProgram, setSelectedProgram] = useState<string>("all");
  const [selectedApp, setSelectedApp] = useState<WinningApplication>(WINNING_APPLICATIONS[0]);
  const [founderAnswerInput, setFounderAnswerInput] = useState<string>("");
  const [isComparing, setIsComparing] = useState<boolean>(false);
  const [comparisonResult, setComparisonResult] = useState<{
    score: number;
    verdict: string;
    critique: string;
    suggestedFix: string;
    model?: string;
  } | null>(null);

  const filteredApps = selectedProgram === "all"
    ? WINNING_APPLICATIONS
    : WINNING_APPLICATIONS.filter((app) => app.program === selectedProgram);

  const handleCompareAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = founderAnswerInput.trim();
    if (input.length < 10) {
      toast.error("Please enter at least 10 characters to compare against this YC benchmark", {
        id: "vault-benchmark-eval",
        description: "Type 1-2 sentences explaining what your company makes or why it will be huge.",
      });
      return;
    }

    setIsComparing(true);

    const benchmarkPromise = fetch("/api/roast", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "yc-benchmark",
        answer: input,
        promptQuestion: selectedApp.promptQuestion,
        benchmarkCompany: selectedApp.companyName,
        winningAnswer: selectedApp.winningAnswer,
      }),
    }).then(async (res) => {
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Could not benchmark your answer right now.");
      }
      return data as {
        score: number;
        verdict: string;
        critique: string;
        suggestedFix: string;
        aiMetadata?: { model?: string };
      };
    });

    toast.promise(benchmarkPromise, {
      id: "vault-benchmark-eval",
      loading: `Benchmarking your answer against ${selectedApp.companyName}...`,
      success: (data) => ({
        message: `Benchmark evaluation complete: ${data.score}/100 (${data.verdict})`,
        description: "Review the partner critique and suggested rewrite below.",
      }),
      error: (err) => (err instanceof Error ? err.message : "Benchmark evaluation failed. Please retry."),
    });

    try {
      const data = await benchmarkPromise;
      setComparisonResult({
        score: data.score,
        verdict: data.verdict,
        critique: data.critique,
        suggestedFix: data.suggestedFix,
        model: data.aiMetadata?.model,
      });
    } catch {
      // Failure surfaced via Sonner toast.promise
    } finally {
      setIsComparing(false);
    }
  };

  return (
    <section id="winning-vault" className="py-16 sm:py-24 bg-[#f1e8dc] border-b border-[#d9cebf]">
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
        {/* Clean Editorial Header (Winning Applications Vault) */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <h2 className="text-3xl sm:text-[44px] font-bold tracking-[-0.035em] text-[#171513] leading-[1.08] text-balance">
            Benchmark your pitch against winning applications.
          </h2>
          <p className="mt-4 text-base sm:text-[17px] text-[#5f584f] leading-[1.65]">
            Explore the Winning Applications Vault—historical Y Combinator examples alongside illustrative AI agent and grant application benchmarks—and score your draft side-by-side.
          </p>
        </div>

        {/* Program Filter Tabs */}
        <div className="flex items-center justify-center gap-2 mb-10 overflow-x-auto scrollbar-none pb-2">
          {[
            { id: "all", label: "All Winning Applications" },
            { id: "y-combinator", label: "Y Combinator" },
            { id: "government-grants", label: "Government Grants (SISFS)" },
          ].map((tab) => {
            const isSelected = selectedProgram === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedProgram(tab.id)}
                className={`relative min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bd4e28] focus-visible:ring-offset-2 ${
                  isSelected
                    ? "bg-[#171513] text-white shadow-xs"
                    : "bg-white border border-[#171513]/[0.08] text-[#5f584f] hover:text-[#171513]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Vault Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Application Switcher Cards */}
          <div className="lg:col-span-5 space-y-3">
            {filteredApps.map((app) => {
              const isSelected = selectedApp.id === app.id;
              return (
                <button
                  key={app.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedApp(app);
                    setComparisonResult(null);
                  }}
                  className={`w-full min-h-11 p-5 rounded-2xl border transition-all cursor-pointer text-left block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bd4e28] focus-visible:ring-offset-2 ${
                    isSelected
                      ? "bg-white border-[#bd4e28] shadow-[0_8px_30px_rgba(189,78,40,0.12)] ring-1 ring-[#bd4e28]"
                      : "bg-white/80 border-[#171513]/[0.08] hover:border-[#171513]/[0.18] hover:bg-white shadow-2xs"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-extrabold text-base text-[#171513]">{app.companyName}</span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#bd4e28]/10 text-[#a33b1d]">
                      {app.batchOrGrant}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#5f584f] mb-3">{app.category}</div>
                  <div className="flex items-center gap-3 text-xs text-[#171513] font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <TrendingUp className="h-3.5 w-3.5 text-[#107e3e]" />
                      {app.checkSize}
                    </span>
                    <span aria-hidden="true">•</span>
                    <span className="text-[#645d54] truncate">{app.keyMetric}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Deep Teardown & Interactive Comparison */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#171513]/[0.08] p-6 sm:p-8 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171513]/[0.08] pb-4 mb-6">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#171513]">
                  {selectedApp.companyName}
                </h3>
                <p className="text-xs font-medium text-[#5f584f] mt-0.5">{selectedApp.batchOrGrant}</p>
              </div>
              <div className="sm:text-right">
                <span className="text-xs font-bold text-[#5f584f] block">Benchmark Allocation</span>
                <span className="text-sm font-bold text-[#107e3e] tabular-nums">{selectedApp.checkSize}</span>
              </div>
            </div>

            <div className="divide-y divide-[#171513]/[0.08]">
              {/* Application Question Prompt */}
              <div className="pb-5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5f584f] block mb-1.5">
                  The Application Prompt
                </span>
                <p className="text-sm font-bold text-[#171513]">
                  &quot;{selectedApp.promptQuestion}&quot;
                </p>
              </div>

              {/* What They Wrote */}
              <div className="py-5">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="h-4 w-4 text-[#107e3e]" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#107e3e]">
                    The Winning Answer
                  </span>
                </div>
                <p className="text-sm text-[#171513] leading-relaxed">
                  &quot;{selectedApp.winningAnswer}&quot;
                </p>
              </div>

              {/* Why Partners Backed It */}
              <div className="py-5">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="h-4 w-4 text-[#bd4e28]" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#bd4e28]">
                    Why Partners Backed It
                  </span>
                </div>
                <p className="text-sm text-[#5f584f] leading-relaxed">
                  {selectedApp.whyPartnersBackedIt}
                </p>
              </div>

              {/* Fatal Trap to Avoid */}
              <div className="py-5">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-[#a33b1d]" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#a33b1d]">
                    Fatal Founder Trap to Avoid
                  </span>
                </div>
                <p className="text-sm text-[#a33b1d] leading-relaxed">
                  {selectedApp.fatalFounderTrap}
                </p>
              </div>
            </div>

            {/* Interactive "Compare My Answer" Form */}
            <form onSubmit={handleCompareAnswer} className="border-t border-[#171513]/[0.08] pt-6">
              <label htmlFor="vault-founder-answer" className="text-xs font-extrabold uppercase tracking-wider text-[#171513] block mb-2">
                Compare My Answer to the {selectedApp.companyName} Standard
              </label>
              <p className="text-xs text-[#5f584f] mb-3">
                Paste your answer to: &quot;{selectedApp.promptQuestion}&quot;
              </p>
              <textarea
                id="vault-founder-answer"
                value={founderAnswerInput}
                onChange={(e) => setFounderAnswerInput(e.target.value)}
                placeholder="Describe your company, exact buyer, and measurable traction in 2-3 sentences..."
                rows={3}
                className="w-full text-base sm:text-sm text-[#171513] placeholder:text-[#5f584f] p-3.5 rounded-xl bg-[#fcfaf7] border border-[#171513]/[0.12] focus:border-[#bd4e28] outline-none transition-colors resize-none mb-3"
              />
              <button
                type="submit"
                disabled={isComparing}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#171513] px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-black active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bd4e28] focus-visible:ring-offset-2"
              >
                <span>{isComparing ? "Evaluating Against YC Standard..." : "Compare My Answer to YC Standard"}</span>
                <ArrowRight className="h-4 w-4 text-[#ff8a65]" />
              </button>
            </form>

            {/* Interactive Result Card */}
            {comparisonResult && (
              <div className="mt-6 pt-5 border-t border-[#171513]/[0.08] text-left">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5f584f]">
                      Readiness Score:
                    </span>
                    <span className="text-lg font-extrabold text-[#bd4e28] tabular-nums">
                      {comparisonResult.score}/100
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {comparisonResult.model ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-[#171513]/[0.08] text-[#5f584f]">
                        {comparisonResult.model}
                      </span>
                    ) : null}
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#bd4e28]/10 text-[#a33b1d]">
                      {comparisonResult.verdict}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-[#5f584f] mb-3 leading-relaxed">
                  <strong className="text-[#171513]">Partner Verdict:</strong> {comparisonResult.critique}
                </p>
                <p className="text-xs text-[#171513] font-medium bg-white p-3 rounded-xl border border-[#171513]/[0.08]">
                  <strong className="text-[#107e3e]">Suggested Rewrite:</strong> {comparisonResult.suggestedFix}
                </p>
                {onClaimFreeFiling ? (
                  <button
                    type="button"
                    onClick={onClaimFreeFiling}
                    className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-[#a33b1d] hover:text-[#171513] transition-colors cursor-pointer"
                  >
                    <span>Get full slide-by-slide deck roast free</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
