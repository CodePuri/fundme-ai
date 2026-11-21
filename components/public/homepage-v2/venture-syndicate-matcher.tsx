"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  SlidersHorizontal,
  Check,
  ArrowRight,
} from "lucide-react";
import { EMIL_SPRINGS } from "./motion-primitives";
import { ProgramMark } from "@/components/public/homepage/program-mark";
import {
  StageId,
  SectorId,
  SyndicateFund,
  PartnerCriterion,
  SYNDICATE_STAGES,
  SYNDICATE_SECTORS,
  SYNDICATE_FUNDS,
  PARTNER_CRITERIA,
} from "./venture-syndicate-data";

export {
  type StageId,
  type SectorId,
  type SyndicateFund,
  type PartnerCriterion,
  SYNDICATE_STAGES,
  SYNDICATE_SECTORS,
  SYNDICATE_FUNDS,
  PARTNER_CRITERIA,
};

interface VentureSyndicateMatcherProps {
  currency?: "inr" | "usd";
  onClaimFreeFiling?: () => void;
}

export function VentureSyndicateMatcher({
  currency = "inr",
  onClaimFreeFiling,
}: VentureSyndicateMatcherProps) {
  const [selectedStage, setSelectedStage] = useState<StageId>("pre-seed");
  const [selectedSector, setSelectedSector] = useState<SectorId>("ai-infra");
  const [selectedFunds, setSelectedFunds] = useState<string[]>(["surge", "100x", "accel-atoms"]);
  const [checkedCriteria, setCheckedCriteria] = useState<Record<string, boolean>>({
    "founder-velocity": true,
    "proprietary-wedge": true,
    "traction-pull": true,
    "capital-efficiency": true,
    "market-expansion": true,
    "clean-governance": false,
  });

  // Filter funds dynamically by stage and sector relevance
  const filteredFunds = SYNDICATE_FUNDS.filter((fund) => {
    const matchesStage = fund.stages.includes(selectedStage);
    const matchesSector = fund.sectors.includes(selectedSector);
    return matchesStage || matchesSector;
  }).sort((a, b) => {
    const aStage = a.stages.includes(selectedStage) ? 1 : 0;
    const bStage = b.stages.includes(selectedStage) ? 1 : 0;
    return bStage - aStage;
  });

  // Calculate live partner readiness score
  const readinessScore = PARTNER_CRITERIA.reduce((acc, curr) => {
    return acc + (checkedCriteria[curr.id] ? curr.weight : 0);
  }, 0);

  const toggleFundSelection = (id: string) => {
    setSelectedFunds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleCriterion = (id: string) => {
    setCheckedCriteria((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <section className="py-20 sm:py-28 bg-[#fcfaf7] border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#171513]/[0.04] px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#b15d37] border border-[#171513]/[0.08] mb-3">
            <SlidersHorizontal className="h-3 w-3" />
            Institutional Venture Syndicate & Readiness
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#171513] tracking-tight leading-[1.08]">
            Target the exact partners who write checks in your sector.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            No scraped email lists or spam mail-merges. Our concierge aligns and formats your pre-flight application packet against the exact 6 institutional criteria partners evaluate.
          </p>
        </div>

        {/* Stage & Sector Filter Pills */}
        <div className="flex flex-col items-center gap-4 mb-12">
          {/* Stage Segmented Control */}
          <div className="relative inline-flex items-center rounded-2xl bg-white p-1 border border-[#171513]/[0.1] shadow-2xs">
            {SYNDICATE_STAGES.map((stage) => {
              const isSelected = selectedStage === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setSelectedStage(stage.id)}
                  className={`relative z-10 px-4 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    isSelected ? "text-white" : "text-[#645d54] hover:text-[#171513]"
                  }`}
                >
                  <span className="block leading-tight">{stage.label}</span>
                  <span
                    className={`block text-[10px] font-normal leading-tight mt-0.5 ${
                      isSelected ? "text-white/80" : "text-[#8a8276]"
                    }`}
                  >
                    {stage.sub}
                  </span>
                  {isSelected && (
                    <motion.div
                      layoutId="stagePillActive"
                      className="absolute inset-0 rounded-xl bg-[#171513] shadow-xs -z-10"
                      transition={EMIL_SPRINGS.pillSnap}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Sector Pill Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {SYNDICATE_SECTORS.map((sector) => {
              const isSelected = selectedSector === sector.id;
              return (
                <button
                  key={sector.id}
                  type="button"
                  onClick={() => setSelectedSector(sector.id)}
                  className={`relative inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#ff6b3d] text-white shadow-xs"
                      : "bg-white text-[#645d54] border border-[#171513]/[0.1] hover:border-[#171513]/[0.25] hover:text-[#171513]"
                  }`}
                >
                  <span>{sector.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Grid: Fund Cards (Left/Top) + Readiness Checklist (Right/Bottom) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Fund Cards Section (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8a8276]">
                Matching Portals & Funds ({filteredFunds.length})
              </span>
              <span className="text-xs font-semibold text-[#107e3e]">
                {selectedFunds.length} selected for concierge packet
              </span>
            </div>

            <div className="space-y-3.5">
              <AnimatePresence mode="popLayout">
                {filteredFunds.map((fund) => {
                  const isSelected = selectedFunds.includes(fund.id);
                  const isStageMatch = fund.stages.includes(selectedStage);
                  const checkSize = currency === "inr" ? fund.checkInr : fund.checkUsd;

                  return (
                    <motion.div
                      key={fund.id}
                      layout
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={EMIL_SPRINGS.tactileTap}
                      className={`relative rounded-2xl border p-5 transition-all bg-white shadow-2xs hover:shadow-xs ${
                        isSelected
                          ? "border-[#ff6b3d] ring-1 ring-[#ff6b3d]/30"
                          : "border-[#171513]/[0.08] hover:border-[#171513]/[0.18]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                          <ProgramMark
                            program={{
                              id: fund.id,
                              name: fund.name,
                              slug: fund.slug,
                            }}
                            size={42}
                            className="shrink-0 shadow-2xs"
                          />
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-base font-bold text-[#171513] leading-snug">
                                {fund.name}
                              </h4>
                              <span className="inline-flex items-center rounded-md bg-[#faf5ee] px-2 py-0.5 text-[10px] font-bold text-[#b15d37] border border-[#b15d37]/[0.12]">
                                {fund.badge}
                              </span>
                              {isStageMatch && (
                                <span className="inline-flex items-center rounded-md bg-[#107e3e]/10 px-2 py-0.5 text-[10px] font-bold text-[#107e3e]">
                                  Stage Match
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#645d54] mt-1 line-clamp-2 leading-relaxed">
                              {fund.partnerThesis}
                            </p>
                          </div>
                        </div>

                        {/* Checkbox selector */}
                        <button
                          type="button"
                          onClick={() => toggleFundSelection(fund.id)}
                          className={`shrink-0 inline-flex items-center justify-center h-7 w-7 rounded-lg border transition-all cursor-pointer ${
                            isSelected
                              ? "bg-[#ff6b3d] border-[#ff6b3d] text-white shadow-2xs"
                              : "border-[#171513]/[0.15] bg-white text-transparent hover:border-[#171513]/[0.3]"
                          }`}
                          aria-label={`Select ${fund.name} for submission packet`}
                        >
                          <Check className="h-4 w-4 stroke-[3]" />
                        </button>
                      </div>

                      {/* Card Meta Footer */}
                      <div className="mt-4 pt-3.5 border-t border-[#171513]/[0.05] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-3">
                          <div>
                            <span className="text-[10px] text-[#8a8276] uppercase tracking-wider block">
                              Check Size
                            </span>
                            <span className="font-extrabold text-[#171513]">
                              {checkSize}
                            </span>
                          </div>
                          <div className="hidden sm:block h-6 w-px bg-[#171513]/[0.08]" />
                          <div className="hidden sm:block">
                            <span className="text-[10px] text-[#8a8276] uppercase tracking-wider block">
                              Decision SLA
                            </span>
                            <span className="font-semibold text-[#645d54]">
                              {fund.decisionSla}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-medium text-[#8a8276]">
                            Execution:
                          </span>
                          <span className="inline-flex items-center rounded-full bg-[#171513]/[0.04] px-2.5 py-0.5 text-[10px] font-bold text-[#171513]">
                            {fund.executionTrack}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>

          {/* Partner Memo Checklist Section (5 cols) */}
          <div className="lg:col-span-5 sticky top-24 space-y-4">
            <div className="rounded-3xl bg-white border border-[#171513]/[0.1] p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3 mb-5 pb-5 border-b border-[#171513]/[0.08]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#b15d37] block">
                    Institutional Benchmark
                  </span>
                  <h3 className="text-xl font-extrabold text-[#171513] tracking-tight mt-0.5">
                    Partner Memo Readiness
                  </h3>
                </div>

                {/* Score Dial Badge */}
                <div className="text-right">
                  <div className="inline-flex items-baseline gap-0.5">
                    <span className="text-2xl font-black text-[#171513]">
                      {readinessScore}
                    </span>
                    <span className="text-xs font-bold text-[#8a8276]">/100</span>
                  </div>
                  <span
                    className={`block text-[10px] font-bold ${
                      readinessScore >= 80 ? "text-[#107e3e]" : "text-[#b15d37]"
                    }`}
                  >
                    {readinessScore >= 80 ? "Partner Ready" : "Refinement Needed"}
                  </span>
                </div>
              </div>

              {/* Dynamic Readiness Bar */}
              <div className="mb-6">
                <div className="h-2 w-full rounded-full bg-[#171513]/[0.06] overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-[#b15d37] via-[#ff6b3d] to-[#107e3e]"
                    initial={{ width: 0 }}
                    animate={{ width: `${readinessScore}%` }}
                    transition={EMIL_SPRINGS.gaugeSpring}
                  />
                </div>
                <p className="text-[11px] text-[#645d54] mt-2 leading-relaxed">
                  Toggle each criterion to evaluate your application readiness. Our concierge verifies every item before submission.
                </p>
              </div>

              {/* 6 Partner Criteria */}
              <div className="space-y-3">
                {PARTNER_CRITERIA.map((criterion) => {
                  const isChecked = !!checkedCriteria[criterion.id];
                  return (
                    <button
                      key={criterion.id}
                      type="button"
                      onClick={() => toggleCriterion(criterion.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        isChecked
                          ? "bg-[#faf8f5] border-[#171513]/[0.12]"
                          : "bg-white border-[#171513]/[0.06] opacity-75 hover:opacity-100"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 h-4 w-4 rounded flex items-center justify-center shrink-0 border transition-all ${
                            isChecked
                              ? "bg-[#107e3e] border-[#107e3e] text-white"
                              : "border-[#171513]/[0.2] bg-white"
                          }`}
                        >
                          {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#171513]">
                              {criterion.title}
                            </span>
                            <span className="text-[10px] font-semibold text-[#8a8276] shrink-0">
                              +{criterion.weight}%
                            </span>
                          </div>
                          <p className="text-[11px] text-[#645d54] mt-0.5 leading-snug">
                            {criterion.description}
                          </p>
                          <span className="inline-block mt-1 text-[10px] font-semibold text-[#b15d37]">
                            Standard: {criterion.metricBenchmark}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Pack conversion trigger */}
              <div className="mt-6 pt-5 border-t border-[#171513]/[0.08]">
                <button
                  type="button"
                  onClick={onClaimFreeFiling}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#171513] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[#2b2723] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>Submit Selected Portals (1st Filing Free)</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <p className="text-center text-[10px] text-[#8a8276] mt-2">
                  Zero credit card required • 100% money-back SLA contract included
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
