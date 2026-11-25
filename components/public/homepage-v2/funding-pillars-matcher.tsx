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
    <section id="funding-pillars" className="py-20 sm:py-28 bg-[#fcfaf7] border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff6b3d]/10 border border-[#ff6b3d]/20 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#ff6b3d] mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Verified Capital &amp; Startup Perks</span>
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            Target the exact capital that matches your stage.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            From 0% equity government grants to accelerator cohorts, seed VCs, and $450k+ in verified cloud perks. Every window status is checked against official portals.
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
                    className={`hidden sm:inline-block text-[10px] rounded-full px-2 py-0.5 font-mono ${
                      isActive ? "bg-white/20 text-white" : "bg-[#171513]/[0.05] text-[#8a8276]"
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
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex items-center gap-3.5">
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
                        <div>
                          <h4 className="text-base sm:text-lg font-extrabold text-[#171513] leading-snug">
                            {opp.name}
                          </h4>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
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

                      <div className="text-right shrink-0">
                        <span className="text-sm sm:text-base font-black text-[#171513] font-mono block">
                          {checkLabel}
                        </span>
                        <span className="text-[10px] font-bold text-[#107e3e] uppercase tracking-wider block mt-0.5">
                          {opp.dilution}
                        </span>
                      </div>
                    </div>

                    {isClosed && opp.cycleNote ? (
                      <div className="mb-4 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-[11px] font-semibold text-amber-900">
                        {opp.cycleNote}
                      </div>
                    ) : null}

                    {/* Turnaround & Eligibility Meta */}
                    <div className="flex flex-wrap items-center gap-2 py-2.5 text-[11px] text-[#645d54] border-y border-[#171513]/[0.06] mb-4">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#8a8276]" />
                        <span>Timeline: <strong className="text-[#171513]">{opp.turnaroundSla}</strong></span>
                      </div>
                      <span className="text-[#8a8276]">•</span>
                      <div>
                        <span>Eligible: <strong className="text-[#171513]">{opp.eligibility}</strong></span>
                      </div>
                    </div>

                    {/* Partner Thesis */}
                    <p className="text-xs sm:text-sm text-[#3d3834] leading-relaxed mb-4">
                      {opp.partnerThesis}
                    </p>

                    {/* Deal Killers & Winning Signals Columns */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs mb-6">
                      {/* Deal Killers */}
                      <div className="rounded-2xl bg-red-500/[0.04] border border-red-500/15 p-3">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-500 mb-1.5">
                          <AlertTriangle className="h-3 w-3" />
                          Fatal Deal-Killers:
                        </span>
                        <ul className="space-y-1 text-[11px] text-red-950/80 leading-snug">
                          {opp.dealKillers.slice(0, 2).map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-red-400 font-bold shrink-0">✕</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Winning Signals */}
                      <div className="rounded-2xl bg-[#107e3e]/[0.04] border border-[#107e3e]/15 p-3">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#107e3e] mb-1.5">
                          <CheckCircle2 className="h-3 w-3" />
                          Partner Conviction Signals:
                        </span>
                        <ul className="space-y-1 text-[11px] text-emerald-950/80 leading-snug">
                          {opp.winningSignals.slice(0, 2).map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-[#107e3e] font-bold shrink-0">✓</span>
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
                        className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[#8a8276] hover:text-[#171513] transition-colors"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-[#8a8276]">Direct Concierge Track</span>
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
                      <ArrowRight className="h-3.5 w-3.5 text-[#ff6b3d]" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Global Pillar Callout Banner */}
        <div className="mt-14 rounded-3xl bg-[#171513] text-white p-7 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.1] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#ff6b3d] mb-3">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Multi-Track Execution Protocol</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              One startup dossier. Grants, accelerators, VCs, and perks matched.
            </h3>
            <p className="text-xs sm:text-sm text-[#fcfaf7]/[0.7] mt-2 leading-relaxed">
              We format and pre-flight your narrative once, then match across active non-dilutive grants, accelerators, seed VCs, and verified cloud credit programs with portal receipts.
            </p>
          </div>

          <button
            type="button"
            onClick={onClaimFreeFiling}
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-6 py-3.5 text-xs sm:text-sm font-bold text-white shadow-lg hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer shrink-0"
          >
            <span>Start With Free Deck Roast</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
