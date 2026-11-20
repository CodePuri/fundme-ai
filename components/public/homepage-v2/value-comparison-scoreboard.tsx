"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  X,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Zap,
  Sliders,
  Clock,
  Coins,
  ChevronRight,
  HelpCircle,
} from "lucide-react";
import { EMIL_SPRINGS, calculateSavings } from "./motion-primitives";
import {
  COMPARISON_TIERS,
  type ComparisonTier,
  MANUAL_DIY_BENCHMARK,
  ARBITRAGE_PRESETS,
  getTierPrice,
} from "./comparison-data";

export { COMPARISON_TIERS, type ComparisonTier };

export interface ValueComparisonScoreboardProps {
  currency?: "inr" | "usd";
  onCurrencyChange?: (currency: "inr" | "usd") => void;
  initialSubmissions?: number;
}

export function ValueComparisonScoreboard({
  currency: propsCurrency,
  onCurrencyChange,
  initialSubmissions = 15,
}: ValueComparisonScoreboardProps) {
  const [internalCurrency, setInternalCurrency] = useState<"inr" | "usd">("inr");
  const activeCurrency = propsCurrency ?? internalCurrency;
  const setCurrency = onCurrencyChange ?? setInternalCurrency;

  const [submissionCount, setSubmissionCount] = useState<number>(initialSubmissions);
  const sliderValue = submissionCount;
  const savings = calculateSavings(sliderValue);

  const fundme = COMPARISON_TIERS.find((t) => t.id === "fundme") || COMPARISON_TIERS[2];
  const vcBoom = COMPARISON_TIERS.find((t) => t.id === "vcboom") || COMPARISON_TIERS[0];
  const submitator = COMPARISON_TIERS.find((t) => t.id === "submitator") || COMPARISON_TIERS[1];

  const CRITERIA = [
    { label: "Price", key: "price" as const },
    { label: "Package Model", key: "cadence" as const },
    { label: "Target Destinations", key: "destinations" as const },
    { label: "Execution Standard", key: "executionMode" as const },
    { label: "Verified Delivery Proof", key: "proofType" as const },
    { label: "Guarantee Policy", key: "guarantee" as const },
    { label: "Free Starting Tier", key: "freeTier" as const },
  ];

  const formatCurrencyValue = (inrVal: number, usdVal: number) => {
    return activeCurrency === "inr"
      ? `₹${inrVal.toLocaleString("en-IN")}`
      : `$${usdVal.toLocaleString("en-US")}`;
  };

  return (
    <section className="relative w-full py-16 sm:py-24 bg-[#fcfaf7]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#faf5ee] px-3 py-1 border border-[#b15d37]/[0.15] mb-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b15d37]">
              Market Scoreboard & Benchmark
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#171513]">
            {activeCurrency === "inr" ? (
              <>
                Why Pay ₹25,000–₹58,000 <br />
                <span className="text-[#645d54] font-normal italic font-serif">
                  just to email cold lists?
                </span>
              </>
            ) : (
              <>
                Why Pay $297–$697 <br />
                <span className="text-[#645d54] font-normal italic font-serif">
                  just to email cold lists?
                </span>
              </>
            )}
          </h2>
          <p className="mt-3.5 text-sm sm:text-base text-[#645d54] leading-relaxed">
            VC Boom charges {activeCurrency === "inr" ? "up to ₹58,000 ($697)" : "up to $697"} for an AI deck grade and a spreadsheet of investor emails you must send yourself. Submitator only blasts directories. FundMe executes all 4 categories with verifiable portal receipts.
          </p>

          {/* Interactive Dual-Currency Switch */}
          <div className="mt-6 inline-flex items-center gap-3">
            <span className="text-xs font-bold text-[#8a8276] uppercase tracking-wider">
              Display Currency:
            </span>
            <div className="relative inline-flex items-center rounded-xl bg-white p-1 border border-[#171513]/[0.1] shadow-2xs">
              <button
                type="button"
                onClick={() => setCurrency("inr")}
                className={`relative z-10 px-4 py-1.5 text-xs font-bold transition-colors ${
                  activeCurrency === "inr" ? "text-white" : "text-[#645d54] hover:text-[#171513]"
                }`}
              >
                ₹ INR
              </button>
              <button
                type="button"
                onClick={() => setCurrency("usd")}
                className={`relative z-10 px-4 py-1.5 text-xs font-bold transition-colors ${
                  activeCurrency === "usd" ? "text-white" : "text-[#645d54] hover:text-[#171513]"
                }`}
              >
                $ USD
              </button>
              <motion.div
                layout
                className="absolute top-1 bottom-1 rounded-lg bg-[#171513] shadow-xs"
                style={{
                  left: activeCurrency === "inr" ? "4px" : "calc(50% + 1px)",
                  width: "calc(50% - 5px)",
                }}
                transition={EMIL_SPRINGS.pillSnap}
              />
            </div>
          </div>
        </div>

        {/* Interactive Arbitrage Savings Simulator */}
        <div className="mt-10 rounded-2xl bg-white p-6 sm:p-8 shadow-[0_12px_36px_-4px_rgba(18,15,11,0.06)] border border-[#171513]/[0.08]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#171513]/[0.06] pb-5">
            <div>
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#ff6b3d]" />
                <h3 className="text-base font-bold text-[#171513]">
                  Interactive Founder Arbitrage Calculator
                </h3>
              </div>
              <p className="text-xs text-[#645d54] mt-0.5">
                Drag the slider to see how many founder hours and dollars FundMe reclaims vs manual copy-paste & VC Boom.
              </p>
            </div>

            {/* Quick Presets */}
            <div className="flex items-center gap-1.5">
              {ARBITRAGE_PRESETS.map((preset) => (
                <button
                  key={preset.count}
                  type="button"
                  onClick={() => setSubmissionCount(preset.count)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                    submissionCount === preset.count
                      ? "bg-[#171513] text-white shadow-2xs"
                      : "bg-[#faf5ee] text-[#645d54] hover:text-[#171513] hover:bg-[#f0ebe3]"
                  }`}
                >
                  {preset.count} Filings
                </button>
              ))}
            </div>
          </div>

          {/* Slider Row */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="submission-slider" className="text-xs font-bold text-[#171513] flex items-center gap-1.5">
                <span>Submissions Needed:</span>
                <span className="font-mono text-sm font-extrabold text-[#ff6b3d] bg-[#ff6b3d]/10 px-2 py-0.5 rounded">
                  {sliderValue} Applications
                </span>
              </label>
              <span className="text-[11px] text-[#8a8276] font-medium">
                Standard pack includes 15 filings
              </span>
            </div>

            <div className="relative flex items-center">
              <input
                id="submission-slider"
                type="range"
                min="5"
                max="30"
                step="1"
                value={sliderValue}
                onChange={(e) => setSubmissionCount(Number(e.target.value))}
                className="w-full h-2.5 bg-[#f0ebe3] rounded-lg appearance-none cursor-pointer accent-[#ff6b3d] focus:outline-hidden"
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-[#8a8276]">
              <span>5 Min</span>
              <span className="text-[#ff6b3d] font-bold">15 Pack Default</span>
              <span>30 Max</span>
            </div>
          </div>

          {/* Live Calculated Metric Cards */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Hours Saved */}
            <div className="rounded-xl bg-[#faf5ee] p-4 border border-[#b15d37]/[0.15]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#b15d37] mb-1">
                <Clock className="h-4 w-4" />
                <span>Founder Hours Saved</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-[#171513] font-mono tracking-tight">
                {savings.hoursSaved} hrs saved
              </div>
              <p className="mt-1 text-[11px] text-[#645d54] leading-snug">
                Reclaimed from tedious portal form answers, research, & essay tailoring (~5.2 hrs/portal).
              </p>
            </div>

            {/* Money Saved vs DIY */}
            <div className="rounded-xl bg-[#faf5ee] p-4 border border-[#107e3e]/[0.15]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#107e3e] mb-1">
                <TrendingUp className="h-4 w-4" />
                <span>Saved vs Manual DIY</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-[#171513] font-mono tracking-tight">
                {activeCurrency === "inr"
                  ? `₹${savings.capitalSavedInr.toLocaleString("en-IN")} saved`
                  : `$${savings.capitalSavedUsd.toLocaleString("en-US")} saved`}
              </div>
              <p className="mt-1 text-[11px] text-[#645d54] leading-snug">
                Valued at founder opportunity benchmark of {activeCurrency === "inr" ? "₹2,500/hr" : "$30/hr"}.
              </p>
            </div>

            {/* VC Boom Arbitrage Delta */}
            <div className="rounded-xl bg-[#faf5ee] p-4 border border-[#ff6b3d]/[0.2]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#ff6b3d] mb-1">
                <Coins className="h-4 w-4" />
                <span>Direct VC Boom Arbitrage</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-[#171513] font-mono tracking-tight">
                {activeCurrency === "inr" ? "₹22,500 saved" : "$262 saved"}
              </div>
              <p className="mt-1 text-[11px] text-[#645d54] leading-snug">
                88% less expensive than VC Boom ($297 / ₹25,500) with direct portal filing instead of a cold list.
              </p>
            </div>
          </div>
        </div>

        {/* Comparison Table for Desktop, Cards for Mobile */}
        <div className="mt-10 overflow-hidden rounded-2xl bg-white shadow-[0_12px_36px_-4px_rgba(18,15,11,0.06)] border border-[#171513]/[0.08]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#171513]/[0.08] bg-[#fcfaf7]">
                  <th className="p-4 sm:p-5 text-xs font-bold uppercase tracking-wider text-[#8a8276] w-1/4">
                    Dimension
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-bold text-[#645d54] w-1/4">
                    <span className="block text-sm sm:text-base font-extrabold text-[#171513]">
                      VC Boom
                    </span>
                    <span className="text-[11px] text-[#8a8276] font-normal">vcboom.com</span>
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-bold text-[#645d54] w-1/4">
                    <span className="block text-sm sm:text-base font-extrabold text-[#171513]">
                      Submitator
                    </span>
                    <span className="text-[11px] text-[#8a8276] font-normal">submitator.com</span>
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-bold bg-[#faf5ee] border-l border-[#b15d37]/[0.15] w-1/4 relative">
                    <span className="inline-block rounded-full bg-[#ff6b3d] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white mb-1">
                      {activeCurrency === "inr" ? "Best Value (₹3,000)" : "Best Value ($35)"}
                    </span>
                    <span className="block text-sm sm:text-base font-extrabold text-[#171513]">
                      FundMe Launch Pack
                    </span>
                    <span className="text-[11px] text-[#b15d37] font-semibold">tryfundme.in</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171513]/[0.06] text-xs sm:text-sm">
                {/* Manual DIY Row for Context */}
                <tr className="bg-[#fcfaf7]/[0.3] border-b border-[#171513]/[0.06]">
                  <td className="p-4 sm:p-5 font-bold text-[#8a8276]">
                    Manual Founder DIY
                  </td>
                  <td colSpan={3} className="p-4 sm:p-5 text-[#645d54]">
                    <span className="font-semibold text-[#171513]">
                      {activeCurrency === "inr"
                        ? MANUAL_DIY_BENCHMARK.priceInr
                        : MANUAL_DIY_BENCHMARK.priceUsd}
                    </span>
                    <span className="ml-2 text-xs text-[#8a8276]">
                      — 0 leverage, founder copies and answers every form manually
                    </span>
                  </td>
                </tr>

                {CRITERIA.map((criterion, idx) => {
                  const isPriceRow = criterion.key === "price";
                  const isGuaranteeRow = criterion.key === "guarantee";

                  return (
                    <tr
                      key={criterion.key}
                      className={idx % 2 === 0 ? "bg-white" : "bg-[#fcfaf7]/[0.5]"}
                    >
                      <td className="p-4 sm:p-5 font-bold text-[#171513]">
                        {criterion.label}
                      </td>
                      <td className="p-4 sm:p-5 text-[#645d54]">
                        {isPriceRow ? (
                          <div>
                            <span className="font-bold text-[#171513] line-through decoration-[#b15d37]/50 block">
                              {getTierPrice(vcBoom, activeCurrency)}
                            </span>
                            <span className="text-[10px] text-[#8a8276]">
                              One-off AI grade + self-send list
                            </span>
                          </div>
                        ) : (
                          vcBoom[criterion.key]
                        )}
                      </td>
                      <td className="p-4 sm:p-5 text-[#645d54]">
                        {isPriceRow ? (
                          <div>
                            <span className="font-semibold text-[#171513] block">
                              {getTierPrice(submitator, activeCurrency)}
                            </span>
                            <span className="text-[10px] text-[#8a8276]">
                              Directories only (no VC/Grants)
                            </span>
                          </div>
                        ) : (
                          submitator[criterion.key]
                        )}
                      </td>
                      <td className="p-4 sm:p-5 bg-[#faf5ee]/[0.7] border-l border-[#b15d37]/[0.15] font-semibold text-[#171513]">
                        {isPriceRow ? (
                          <div>
                            <span className="text-base font-extrabold text-[#171513] bg-[#ff6b3d]/[0.12] px-2 py-0.5 rounded text-[#ff6b3d] inline-block">
                              {activeCurrency === "inr" ? "₹3,000" : "$35"}
                            </span>
                            <span className="text-[10px] text-[#b15d37] block mt-0.5 font-bold">
                              {activeCurrency === "inr"
                                ? "₹200 / filing (15 credits)"
                                : "~$2.30 / filing (15 credits)"}
                            </span>
                          </div>
                        ) : isGuaranteeRow ? (
                          <span className="flex items-center gap-1.5 text-[#107e3e]">
                            <ShieldCheck className="h-4 w-4 flex-shrink-0" />
                            {fundme[criterion.key]}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-[#171513]">
                            <Check className="h-4 w-4 text-[#107e3e] flex-shrink-0" />
                            {fundme[criterion.key]}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bottom Table Summary Bar */}
          <div className="bg-[#faf5ee] p-4 sm:p-5 border-t border-[#b15d37]/[0.15] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#171513]">
              <Sparkles className="h-4 w-4 text-[#ff6b3d] flex-shrink-0" />
              <span>
                <strong>Conclusion:</strong> FundMe provides 4x broader destination coverage than Submitator at less than 15% of VC Boom&apos;s cost ({activeCurrency === "inr" ? "₹3,000 vs ₹25,500+" : "$35 vs $297+"}), backed by verified delivery receipts.
              </span>
            </div>
            <Link
              href="/assessment"
              className="inline-flex items-center gap-2 rounded-xl bg-[#171513] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#2b2724] transition-all whitespace-nowrap"
            >
              <span>Get 1st Filing Free</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#ff6b3d]" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
