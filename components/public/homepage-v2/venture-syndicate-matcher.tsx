"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  SlidersHorizontal,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { EMIL_SPRINGS } from "./motion-primitives";
import {
  StageId,
  SectorId,
  SyndicateFund,
  SYNDICATE_STAGES,
  SYNDICATE_SECTORS,
  SYNDICATE_FUNDS,
} from "./venture-syndicate-data";
import { InvestorMatchModal } from "./investor-match-modal";

export {
  type StageId,
  type SectorId,
  type SyndicateFund,
  SYNDICATE_STAGES,
  SYNDICATE_SECTORS,
  SYNDICATE_FUNDS,
  InvestorMatchModal,
};

interface VentureSyndicateMatcherProps {
  currency?: "inr" | "usd";
  onClaimFreeFiling?: () => void;
  onCheckMatch?: (fund: SyndicateFund) => void;
}

/**
 * Authentic vector SVG brand marks for institutional funds and accelerators
 */
export function FundBrandMark({ fundId, size = 44 }: { fundId: string; size?: number }) {
  switch (fundId) {
    case "surge":
      return (
        <div
          className="flex shrink-0 items-center justify-center rounded-xl bg-[#16a34a] shadow-xs"
          style={{ width: size, height: size }}
        >
          <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none">
            <path
              d="M12 3L2 20H22L12 3Z"
              fill="white"
            />
            <path
              d="M12 9L7 17.5H17L12 9Z"
              fill="#16a34a"
            />
          </svg>
        </div>
      );
    case "blume":
      return (
        <div
          className="flex shrink-0 items-center justify-center rounded-xl bg-[#2563eb] shadow-xs"
          style={{ width: size, height: size }}
        >
          <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none">
            <circle cx="12" cy="7" r="3.5" fill="white" fillOpacity="0.9" />
            <circle cx="7" cy="14" r="3.5" fill="white" fillOpacity="0.9" />
            <circle cx="17" cy="14" r="3.5" fill="white" fillOpacity="0.9" />
            <circle cx="12" cy="12" r="2.5" fill="#facc15" />
          </svg>
        </div>
      );
    case "100x":
      return (
        <div
          className="flex shrink-0 items-center justify-center rounded-xl bg-[#ea580c] shadow-xs"
          style={{ width: size, height: size }}
        >
          <svg viewBox="0 0 24 24" width={size * 0.65} height={size * 0.65} fill="none">
            <text
              x="12"
              y="16"
              fill="white"
              fontSize="10"
              fontWeight="900"
              textAnchor="middle"
              fontFamily="sans-serif"
              letterSpacing="-0.5px"
            >
              100X
            </text>
          </svg>
        </div>
      );
    case "accel-atoms":
      return (
        <div
          className="flex shrink-0 items-center justify-center rounded-xl bg-[#111111] shadow-xs"
          style={{ width: size, height: size }}
        >
          <svg viewBox="0 0 24 24" width={size * 0.65} height={size * 0.65} fill="none">
            <path
              d="M12 4L4 20H8.5L12 12.5L15.5 20H20L12 4Z"
              fill="#e11d48"
            />
          </svg>
        </div>
      );
    case "speciale":
      return (
        <div
          className="flex shrink-0 items-center justify-center rounded-xl bg-[#0d9488] shadow-xs"
          style={{ width: size, height: size }}
        >
          <svg viewBox="0 0 24 24" width={size * 0.65} height={size * 0.65} fill="none">
            <circle cx="12" cy="12" r="8" stroke="white" strokeWidth="2" strokeDasharray="3 2" />
            <circle cx="12" cy="12" r="3" fill="white" />
          </svg>
        </div>
      );
    case "sisfs":
      return (
        <div
          className="flex shrink-0 items-center justify-center rounded-xl bg-[#ff9933] shadow-xs"
          style={{ width: size, height: size }}
        >
          <svg viewBox="0 0 24 24" width={size * 0.65} height={size * 0.65} fill="none">
            <circle cx="12" cy="12" r="6" stroke="#000080" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="2" fill="#000080" />
            <path d="M12 2V6M12 18V22M2 12H6M18 12H22" stroke="#000080" strokeWidth="1.2" />
          </svg>
        </div>
      );
    case "yc":
      return (
        <div
          className="flex shrink-0 items-center justify-center rounded-xl bg-[#ff6600] shadow-xs"
          style={{ width: size, height: size }}
        >
          <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none">
            <path d="M6 5L12 14V19H14V14L20 5H17.5L13 12.5L8.5 5H6Z" fill="white" />
          </svg>
        </div>
      );
    default:
      return (
        <div
          className="flex shrink-0 items-center justify-center rounded-xl bg-[#171513] shadow-xs"
          style={{ width: size, height: size }}
        >
          <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6} fill="none">
            <circle cx="12" cy="12" r="8" stroke="white" strokeWidth="2" />
          </svg>
        </div>
      );
  }
}

export function VentureSyndicateMatcher({
  currency = "inr",
  onClaimFreeFiling,
  onCheckMatch,
}: VentureSyndicateMatcherProps) {
  const shouldReduceMotion = useSafeReducedMotion();
  const [selectedStage, setSelectedStage] = useState<StageId>("pre-seed");
  const [selectedSector, setSelectedSector] = useState<SectorId>("ai-infra");
  const [selectedModalFund, setSelectedModalFund] = useState<SyndicateFund | null>(null);

  // Filter funds by stage or sector
  const filteredFunds = SYNDICATE_FUNDS.filter((fund) => {
    const matchesStage = fund.stages.includes(selectedStage);
    const matchesSector = fund.sectors.includes(selectedSector);
    return matchesStage || matchesSector;
  });

  const handleMatchClick = (fund: SyndicateFund) => {
    setSelectedModalFund(fund);
    if (onCheckMatch) onCheckMatch(fund);
  };

  return (
    <section id="investors" className="py-20 sm:py-28 bg-[#fcfaf7] border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#171513]/[0.08] bg-white px-3.5 py-1 text-xs font-bold text-[#171513] shadow-2xs mb-4">
            <Sparkles className="h-3.5 w-3.5 text-[#ff6b3d]" />
            <span>Active Investor Network</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            Connect with investors actively writing checks.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            No scraped spreadsheets or blind cold blasts. Once your pitch deck passes the 80+ partner threshold, our concierge introduces your polished investment memo directly to matching funds.
          </p>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-3 rounded-2xl bg-white border border-[#171513]/[0.08] shadow-xs mb-8">
          {/* Stage Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none">
            {SYNDICATE_STAGES.map((stage) => {
              const isSelected = selectedStage === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setSelectedStage(stage.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    isSelected
                      ? "bg-[#171513] text-white shadow-2xs"
                      : "text-[#645d54] hover:text-[#171513] hover:bg-[#171513]/[0.04]"
                  }`}
                >
                  {stage.label}
                </button>
              );
            })}
          </div>

          {/* Sector Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none">
            {SYNDICATE_SECTORS.map((sector) => {
              const isSelected = selectedSector === sector.id;
              return (
                <button
                  key={sector.id}
                  type="button"
                  onClick={() => setSelectedSector(sector.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    isSelected
                      ? "bg-[#ff6b3d] text-white shadow-2xs"
                      : "text-[#645d54] hover:text-[#171513] hover:bg-[#171513]/[0.04]"
                  }`}
                >
                  {sector.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean 2-Column Fund Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <AnimatePresence mode="popLayout">
            {filteredFunds.map((fund) => {
              const checkAmount = currency === "inr" ? fund.checkInr : fund.checkUsd;
              const isStageMatch = fund.stages.includes(selectedStage);

              return (
                <motion.div
                  key={fund.id}
                  layout
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={EMIL_SPRINGS.tactileTap}
                  className="rounded-3xl bg-white border border-[#171513]/[0.08] p-6 shadow-[0_4px_20px_rgba(18,15,11,0.04)] hover:shadow-[0_12px_36px_rgba(18,15,11,0.08)] transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Top Row: SVG Brand Mark + Check Size + Badge */}
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        <FundBrandMark fundId={fund.id} size={42} />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-extrabold text-[#171513]">
                              {fund.name}
                            </h3>
                            {isStageMatch && (
                              <span className="inline-flex items-center rounded-md bg-[#107e3e]/10 px-2 py-0.5 text-[10px] font-bold text-[#107e3e]">
                                Stage Match
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-semibold text-[#8a8276]">
                            {fund.badge}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="inline-flex items-center rounded-full bg-[#fcfaf7] border border-[#171513]/[0.08] px-3 py-1 text-xs font-bold text-[#171513]">
                          {checkAmount}
                        </span>
                      </div>
                    </div>

                    {/* Thesis */}
                    <p className="text-sm text-[#645d54] leading-relaxed mb-4">
                      {fund.partnerThesis}
                    </p>

                    {/* Notable Portfolio */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-[#8a8276]">Portfolio:</span>
                      {fund.notablePortfolio.map((co) => (
                        <span
                          key={co}
                          className="inline-flex items-center rounded-md bg-[#fcfaf7] px-2 py-0.5 text-[11px] font-medium text-[#171513] border border-[#171513]/[0.06]"
                        >
                          {co}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Action */}
                  <div className="mt-6 pt-4 border-t border-[#171513]/[0.06] flex items-center justify-between">
                    <span className="text-xs text-[#8a8276]">
                      Decision SLA: <strong className="text-[#171513]">{fund.decisionSla}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleMatchClick(fund)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ff6b3d] hover:text-[#e85b2e] transition-colors cursor-pointer"
                    >
                      <span>Check Match</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Bottom Callout */}
        <div className="mt-12 text-center">
          <p className="text-sm text-[#645d54] mb-3">
            Want to get your deck in front of these institutional partners?
          </p>
          <button
            type="button"
            onClick={onClaimFreeFiling}
            className="inline-flex items-center gap-2 rounded-full bg-[#ff6b3d] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>Roast My Deck to Unlock Investor Matching</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Interactive Investor Thesis Drill-Down Modal */}
      <InvestorMatchModal
        isOpen={Boolean(selectedModalFund)}
        fund={selectedModalFund}
        onClose={() => setSelectedModalFund(null)}
        onRoastForFund={(fund) => {
          setSelectedModalFund(null);
          toast.success(`Opening free deck roast calibrated for ${fund.name}...`, {
            id: "investor-roast-modal",
          });
          if (onClaimFreeFiling) onClaimFreeFiling();
        }}
        currency={currency}
      />
    </section>
  );
}
