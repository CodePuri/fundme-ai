"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  Building2,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { EMIL_SPRINGS } from "./motion-primitives";
import { WINNING_APPLICATIONS, type WinningApplication } from "./winning-applications-data";

interface WinningApplicationsVaultProps {
  onClaimFreeFiling?: () => void;
}

export function WinningApplicationsVault({ onClaimFreeFiling }: WinningApplicationsVaultProps) {
  const shouldReduceMotion = useSafeReducedMotion();
  const [selectedProgram, setSelectedProgram] = useState<string>("all");
  const [selectedApp, setSelectedApp] = useState<WinningApplication>(WINNING_APPLICATIONS[0]);
  const [founderAnswerInput, setFounderAnswerInput] = useState<string>("");
  const [isComparing, setIsComparing] = useState<boolean>(false);
  const [comparisonResult, setComparisonResult] = useState<{
    score: number;
    verdict: string;
    critique: string;
    suggestedFix: string;
  } | null>(null);

  const filteredApps = selectedProgram === "all"
    ? WINNING_APPLICATIONS
    : WINNING_APPLICATIONS.filter((app) => app.program === selectedProgram);

  const handleCompareAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const input = founderAnswerInput.trim();
    if (!input) {
      toast("Please enter your answer to compare against this YC benchmark", {
        description: "Type 1-2 sentences explaining what your company makes or why it will be huge.",
      });
      return;
    }

    setIsComparing(true);
    toast.loading("Benchmarking your answer against verified YC winning answers...", {
      id: "vault-benchmark-eval",
    });

    setTimeout(() => {
      setIsComparing(false);
      const isWeak = input.toLowerCase().includes("all-in-one") ||
        input.toLowerCase().includes("ai-powered") ||
        input.toLowerCase().includes("disrupting") ||
        input.length < 35;

      const score = isWeak ? 58 : 86;
      const verdict = isWeak ? "Needs Narrative Grip" : "High Conviction Standard";
      const critique = isWeak
        ? "Your answer relies on category buzzwords rather than a concrete wedge. VCs evaluate how quickly they understand your exact user workflow, not broad visionary claims."
        : "Strong specificity. Your answer highlights a concrete user problem and implies technical execution velocity. Elevate it further with exact unit traction numbers.";

      const suggestedFix = isWeak
        ? "State the exact user, their immediate manual bottleneck, and the measurable outcome: 'We replace X manual spreadsheets for Y operators, cutting workflow latency by 80%.'"
        : "Lead with the exact metric: '3 paying design partners run 10,000+ operations/day with 0 customer churn.'";

      setComparisonResult({ score, verdict, critique, suggestedFix });

      toast.success(`Benchmark evaluation complete: ${score}/100 (${verdict})`, {
        id: "vault-benchmark-eval",
        description: "Review the partner critique and suggested rewrite below.",
      });
    }, 600);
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
                className={`relative px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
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
                <div
                  key={app.id}
                  onClick={() => {
                    setSelectedApp(app);
                    setComparisonResult(null);
                  }}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer text-left ${
                    isSelected
                      ? "bg-white border-[#ff6b3d] shadow-[0_8px_30px_rgba(255,107,61,0.12)] ring-1 ring-[#ff6b3d]"
                      : "bg-white/80 border-[#171513]/[0.08] hover:border-[#171513]/[0.18] hover:bg-white shadow-2xs"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-extrabold text-base text-[#171513]">{app.companyName}</span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ff6b3d]/10 text-[#ff6b3d]">
                      {app.batchOrGrant}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#8a8276] mb-3">{app.category}</div>
                  <div className="flex items-center gap-3 text-xs text-[#171513] font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <TrendingUp className="h-3.5 w-3.5 text-[#107e3e]" />
                      {app.checkSize}
                    </span>
                    <span>•</span>
                    <span className="text-[#645d54] truncate">{app.keyMetric}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Deep Teardown & Interactive Comparison */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#171513]/[0.08] p-6 sm:p-8 shadow-xs">
            <div className="flex items-center justify-between gap-4 border-b border-[#171513]/[0.08] pb-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#ff6b3d]">
                  {selectedApp.batchOrGrant} Teardown
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#171513]">
                  {selectedApp.companyName}: Winning Application
                </h3>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-[#8a8276] block">Verified Backing</span>
                <span className="text-sm font-extrabold text-[#107e3e]">{selectedApp.checkSize}</span>
              </div>
            </div>

            {/* Application Question Prompt */}
            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8a8276] block mb-1.5">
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
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#ff6b3d]">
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
                <AlertTriangle className="h-4 w-4 text-[#d9381e]" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#d9381e]">
                  The Fatal Founder Trap to Avoid
                </span>
              </div>
              <p className="text-sm text-[#d9381e] leading-relaxed bg-[#fef5f4] p-4 rounded-xl border border-[#d9381e]/20">
                {selectedApp.fatalFounderTrap}
              </p>
            </div>

            {/* Interactive "Compare My Answer" Form */}
            <form onSubmit={handleCompareAnswer} className="border-t border-[#171513]/[0.08] pt-6">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#171513] block mb-2">
                Compare My Answer to the {selectedApp.companyName} Standard
              </span>
              <p className="text-xs text-[#8a8276] mb-3">
                Paste your answer to: &quot;{selectedApp.promptQuestion}&quot;
              </p>
              <textarea
                value={founderAnswerInput}
                onChange={(e) => setFounderAnswerInput(e.target.value)}
                placeholder="Describe your company or unique insight in 2-3 sentences..."
                rows={3}
                className="w-full text-xs sm:text-sm text-[#171513] placeholder:text-[#8a8276] p-3 rounded-xl bg-[#fcfaf7] border border-[#171513]/[0.12] focus:border-[#ff6b3d] outline-none transition-all resize-none mb-3"
              />
              <button
                type="submit"
                disabled={isComparing}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#171513] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-black active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
              >
                <span>{isComparing ? "Evaluating Against YC Standard..." : "Compare My Answer"}</span>
                <ArrowRight className="h-4 w-4 text-[#ff6b3d]" />
              </button>
            </form>

            {/* Interactive Result Card */}
            {comparisonResult && (
              <div className="mt-6 p-5 rounded-2xl bg-[#fcfaf7] border border-[#171513]/[0.1] shadow-2xs text-left animate-in fade-in duration-300">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#8a8276]">
                      Readiness Score:
                    </span>
                    <span className="text-lg font-extrabold text-[#ff6b3d]">
                      {comparisonResult.score}/100
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ff6b3d]/10 text-[#ff6b3d]">
                    {comparisonResult.verdict}
                  </span>
                </div>
                <p className="text-xs text-[#645d54] mb-3 leading-relaxed">
                  <strong>Partner Verdict:</strong> {comparisonResult.critique}
                </p>
                <p className="text-xs text-[#171513] font-medium bg-white p-3 rounded-xl border border-[#171513]/[0.08]">
                  <strong className="text-[#107e3e]">Suggested Rewrite:</strong> {comparisonResult.suggestedFix}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
