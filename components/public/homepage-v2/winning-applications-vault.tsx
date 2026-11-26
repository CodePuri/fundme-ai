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
    <section id="winning-vault" className="py-20 sm:py-28 bg-[#fcfaf7] border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#171513]/[0.08] bg-white px-3.5 py-1 text-xs font-bold text-[#171513] shadow-2xs mb-4">
            <BookmarkCheck className="h-3.5 w-3.5 text-[#ff6b3d]" />
            <span>The Winning Applications Vault</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            Benchmark your pitch against actual winning applications.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            Stop guessing what partners want to hear. Inspect the real, unvarnished application answers that got into Y Combinator, Techstars, and government grants—and discover why partners backed them over 10,000 competing founders.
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
                className={`relative min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b3d] focus-visible:ring-offset-2 ${
                  isSelected
                    ? "bg-[#171513] text-white shadow-xs"
                    : "bg-white border border-[#171513]/[0.08] text-[#645d54] hover:text-[#171513]"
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
                  className={`w-full min-h-11 p-5 rounded-2xl border transition-all cursor-pointer text-left block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b3d] focus-visible:ring-offset-2 ${
                    isSelected
                      ? "bg-white border-[#ff6b3d] shadow-[0_8px_30px_rgba(255,107,61,0.12)] ring-1 ring-[#ff6b3d]"
                      : "bg-white/80 border-[#171513]/[0.08] hover:border-[#171513]/[0.18] hover:bg-white shadow-2xs"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-extrabold text-base text-[#171513]">{app.companyName}</span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ff6b3d]/10 text-[#b1401b]">
                      {app.batchOrGrant}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#645d54] mb-3">{app.category}</div>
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
            <div className="flex items-center justify-between gap-4 border-b border-[#171513]/[0.08] pb-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#b1401b]">
                  {selectedApp.batchOrGrant} Teardown
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#171513]">
                  {selectedApp.companyName}: Winning Application
                </h3>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-[#645d54] block">Verified Backing</span>
                <span className="text-sm font-extrabold text-[#107e3e]">{selectedApp.checkSize}</span>
              </div>
            </div>

            {/* Application Question Prompt */}
            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-wider text-[#645d54] block mb-1.5">
                The Application Prompt
              </span>
              <p className="text-sm font-bold text-[#171513] bg-[#fcfaf7] p-3 rounded-xl border border-[#171513]/[0.06]">
                &quot;{selectedApp.promptQuestion}&quot;
              </p>
            </div>

            {/* What They Wrote */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="h-4 w-4 text-[#107e3e]" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#107e3e]">
                  The Winning Answer (What Founders Wrote)
                </span>
              </div>
              <p className="text-sm text-[#171513] leading-relaxed bg-[#f6fbf8] p-4 rounded-xl border border-[#107e3e]/20">
                &quot;{selectedApp.winningAnswer}&quot;
              </p>
            </div>

            {/* Why Partners Backed It */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-[#ff6b3d]" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#b1401b]">
                  Why Partners Backed It (The Unvarnished Truth)
                </span>
              </div>
              <p className="text-sm text-[#645d54] leading-relaxed bg-[#fffaf5] p-4 rounded-xl border border-[#ff6b3d]/20">
                {selectedApp.whyPartnersBackedIt}
              </p>
            </div>

            {/* Fatal Trap to Avoid */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-4 w-4 text-[#b72812]" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#b72812]">
                  The Fatal Founder Trap to Avoid
                </span>
              </div>
              <p className="text-sm text-[#a1220f] leading-relaxed bg-[#fef5f4] p-4 rounded-xl border border-[#d9381e]/20">
                {selectedApp.fatalFounderTrap}
              </p>
            </div>

            {/* Interactive "Compare My Answer" Form */}
            <form onSubmit={handleCompareAnswer} className="border-t border-[#171513]/[0.08] pt-6">
              <label htmlFor="vault-founder-answer" className="text-xs font-extrabold uppercase tracking-wider text-[#171513] block mb-2">
                Compare My Answer to the {selectedApp.companyName} Standard
              </label>
              <p className="text-xs text-[#645d54] mb-3">
                Paste your answer to: &quot;{selectedApp.promptQuestion}&quot;
              </p>
              <textarea
                id="vault-founder-answer"
                value={founderAnswerInput}
                onChange={(e) => setFounderAnswerInput(e.target.value)}
                placeholder="Describe your company, exact buyer, and measurable traction in 2-3 sentences..."
                rows={3}
                className="w-full text-base sm:text-sm text-[#171513] placeholder:text-[#746b61] p-3.5 rounded-xl bg-[#fcfaf7] border border-[#171513]/[0.12] focus:border-[#ff6b3d] outline-none transition-all resize-none mb-3"
              />
              <button
                type="submit"
                disabled={isComparing}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#171513] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-black active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b3d] focus-visible:ring-offset-2"
              >
                <span>{isComparing ? "Evaluating Against YC Standard..." : "Compare My Answer to YC Standard"}</span>
                <ArrowRight className="h-4 w-4 text-[#ff6b3d]" />
              </button>
            </form>

            {/* Interactive Result Card */}
            {comparisonResult && (
              <div className="mt-6 p-5 rounded-2xl bg-[#fcfaf7] border border-[#171513]/[0.1] shadow-2xs text-left animate-in fade-in duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#645d54]">
                      Readiness Score:
                    </span>
                    <span className="text-lg font-extrabold text-[#ff6b3d]">
                      {comparisonResult.score}/100
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {comparisonResult.model ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-[#171513]/[0.08] text-[#645d54]">
                        {comparisonResult.model}
                      </span>
                    ) : null}
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ff6b3d]/10 text-[#b1401b]">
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
                    className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-[#b1401b] hover:text-[#171513] transition-colors cursor-pointer"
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
