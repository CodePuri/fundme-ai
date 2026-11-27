"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Landmark,
  Award,
  TrendingUp,
  Users,
  Cloud,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Clock,
  Sparkles,
  Check,
  X,
} from "lucide-react";
import { EMIL_SPRINGS } from "./motion-primitives";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { ProgramMark } from "@/components/public/homepage/program-mark";
import {
  FUNDING_PILLARS,
  type FundingPillarId,
  type FundingOpportunity,
} from "./funding-pillars-data";

export { FUNDING_PILLARS, type FundingPillarId, type FundingOpportunity };

interface FundingPillarsMatcherProps {
  currency?: "inr" | "usd";
  onClaimFreeFiling?: () => void;
  onSelectOpportunity?: (opportunity: FundingOpportunity) => void;
}

const PILLAR_ICONS: Record<FundingPillarId, React.ElementType> = {
  "government-grants": Landmark,
  "top-accelerators": Award,
  "venture-capital": TrendingUp,
  "startup-peers": Users,
  "startup-perks": Cloud,
};

const AVAILABILITY_PILL: Record<
  NonNullable<FundingOpportunity["availability"]>,
  { label: string; className: string }
> = {
  open: {
    label: "Open at last check",
    className: "bg-[#107e3e]/10 text-[#107e3e] border-[#107e3e]/20",
  },
  closed: {
    label: "Recorded cycle closed",
    className: "bg-amber-500/10 text-amber-800 border-amber-500/25",
  },
  unknown: {
    label: "Window varies by centre",
    className: "bg-[#171513]/[0.05] text-[#645d54] border-[#171513]/10",
  },
};

export function FundingPillarsMatcher({
  currency = "inr",
  onClaimFreeFiling,
  onSelectOpportunity,
}: FundingPillarsMatcherProps) {
  const shouldReduceMotion = useSafeReducedMotion();
  const [activePillarId, setActivePillarId] = useState<FundingPillarId>("government-grants");

  const currentPillar =
    FUNDING_PILLARS.find((p) => p.id === activePillarId) || FUNDING_PILLARS[0];

  return (
    <section id="funding-pillars" className="py-16 sm:py-24 bg-[#fcfaf7] border-b border-[#e7ddd0]">
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
        {/* Clean Editorial Header */}
        <div className="mx-auto max-w-2xl text-center mb-10 sm:mb-12">
          <h2 className="text-3xl sm:text-[44px] font-bold tracking-[-0.035em] text-[#171513] leading-[1.08] text-balance">
            Target capital matched to your stage.
          </h2>
          <p className="mt-4 text-base sm:text-[17px] text-[#5f584f] leading-[1.65]">
            Zero-equity government grants, accelerator cohorts, seed VCs, and verified cloud perks. Every window status is checked against official portals.
          </p>
        </div>

        {/* Pillar Segmented Tabs */}
        <div className="flex justify-center mb-10">
          <div className="relative inline-flex flex-wrap items-center justify-center rounded-2xl bg-white p-1.5 border border-[#171513]/[0.08] shadow-xs gap-1">
            {FUNDING_PILLARS.map((pillar) => {
              const Icon = PILLAR_ICONS[pillar.id];
              const isActive = activePillarId === pillar.id;

              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setActivePillarId(pillar.id)}
                  className={`relative z-10 flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    isActive
                      ? "text-white shadow-xs"
                      : "text-[#645d54] hover:text-[#171513] hover:bg-[#171513]/[0.02]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{pillar.label}</span>
                  <span
                    className={`hidden sm:inline-block text-[10px] rounded-full px-2 py-0.5 tabular-nums ${
                      isActive ? "bg-white/20 text-white" : "bg-[#171513]/[0.05] text-[#5f584f]"
                    }`}
                  >
                    {pillar.statBadge}
                  </span>

                  {isActive && (
                    <motion.div
                      layoutId="fundingPillarActiveTab"
                      className="absolute inset-0 rounded-xl bg-[#171513] -z-10"
                      transition={shouldReduceMotion ? { duration: 0 } : EMIL_SPRINGS.pillSnap}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Pillar Subtitle & Context Banner */}
        <div className="mb-10 text-center max-w-2xl mx-auto">
          <p className="text-sm sm:text-base font-semibold text-[#171513]">
            {currentPillar.tagline}
          </p>
          <p className="text-xs sm:text-sm text-[#645d54] mt-1.5 leading-relaxed">
            {currentPillar.description}
          </p>
        </div>

        {/* Opportunities Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPillar.id}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={shouldReduceMotion ? { duration: 0 } : EMIL_SPRINGS.tactileTap}
            className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8"
          >
            {currentPillar.opportunities.map((opp) => {
              const checkLabel = currency === "inr" ? opp.checkInr : opp.checkUsd;
              const statusMeta = opp.availability ? AVAILABILITY_PILL[opp.availability] : null;
              const isClosed = opp.availability === "closed";

              return (
                <motion.div
                  key={opp.id}
                  className={`rounded-3xl bg-white border p-7 sm:p-8 shadow-[0_4px_24px_rgba(18,15,11,0.04)] hover:shadow-[0_16px_40px_rgba(18,15,11,0.08)] transition-all flex flex-col justify-between ${
                    isClosed ? "border-amber-500/25 bg-[#fcfaf7]" : "border-[#171513]/[0.08]"
                  }`}
                  whileHover={
                    shouldReduceMotion
                      ? undefined
                      : {
                          y: -4,
                          transition: EMIL_SPRINGS.tactileTap,
                        }
                  }
                >
                  <div>
                    {/* Header Row: Program Mark + Title + Check Badge */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 mb-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <ProgramMark
                          program={{
                            id: opp.id,
                            name: opp.name,
                            slug: opp.slug,
                            mark: opp.mark,
                          }}
                          size={44}
                          className="shadow-2xs shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className="text-base sm:text-lg font-extrabold text-[#171513] leading-snug">
                            {opp.name}
                          </h4>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="inline-flex items-center rounded-md bg-[#faf5ee] px-2 py-0.5 text-[10px] font-bold text-[#b15d37] border border-[#b15d37]/[0.12]">
                              {opp.badge}
                            </span>
                            {statusMeta ? (
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold ${statusMeta.className}`}
                              >
                                {statusMeta.label}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="sm:text-right shrink-0 pl-[58px] sm:pl-0">
                        <span className="text-sm sm:text-base font-bold text-[#171513] tabular-nums block">
                          {checkLabel}
                        </span>
                        <span className="text-[10px] font-bold text-[#107e3e] uppercase tracking-wider block mt-0.5">
                          {opp.dilution}
                        </span>
                      </div>
                    </div>

                    {isClosed && opp.cycleNote ? (
                      <div className="mb-4 rounded-xl border border-amber-600/25 bg-[#faf5ee] px-3 py-2 text-xs font-semibold text-amber-900">
                        {opp.cycleNote}
                      </div>
                    ) : null}

                    {/* Turnaround & Eligibility Meta */}
                    <div className="flex flex-wrap items-center gap-2 py-2.5 text-xs text-[#5f584f] border-y border-[#171513]/[0.06] mb-4">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#5f584f]" />
                        <span>Timeline: <strong className="text-[#171513]">{opp.turnaroundSla}</strong></span>
                      </div>
                      <span className="text-[#5f584f]">•</span>
                      <div>
                        <span>Eligible: <strong className="text-[#171513]">{opp.eligibility}</strong></span>
                      </div>
                    </div>

                    {/* Partner Thesis */}
                    <p className="text-xs sm:text-sm text-[#3d3834] leading-relaxed mb-5">
                      {opp.partnerThesis}
                    </p>

                    {/* Deal Killers & Winning Signals Columns (hairline divided, no nested boxes) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#171513]/[0.07] text-xs mb-6">
                      <div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#a33b1d] mb-1.5">
                          <AlertTriangle className="h-3 w-3" />
                          Fatal Deal-Killers:
                        </span>
                        <ul className="space-y-1 text-[11px] text-[#5f584f] leading-snug">
                          {opp.dealKillers.slice(0, 2).map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <X className="h-3.5 w-3.5 text-[#a33b1d] shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#107e3e] mb-1.5">
                          <CheckCircle2 className="h-3 w-3" />
                          Partner Conviction Signals:
                        </span>
                        <ul className="space-y-1 text-[11px] text-[#5f584f] leading-snug">
                          {opp.winningSignals.slice(0, 2).map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <Check className="h-3.5 w-3.5 text-[#107e3e] shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Card Bottom Action */}
                  <div className="pt-4 border-t border-[#171513]/[0.06] flex items-center justify-between gap-3">
                    {opp.officialUrl ? (
                      <a
                        href={opp.officialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[#5f584f] hover:text-[#171513] transition-colors"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-[#5f584f]">Direct Concierge Track</span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectOpportunity) {
                          onSelectOpportunity(opp);
                        } else if (onClaimFreeFiling) {
                          onClaimFreeFiling();
                        }
                      }}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#171513] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#2e2a27] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <span>{isClosed ? "Match Active Alternatives" : "Check Match & Roast"}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#e57249]" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>

      </div>
    </section>
  );
}
