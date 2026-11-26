"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Split,
  Eye,
  TrendingDown,
  TrendingUp,
  ShieldCheck,
  Flame,
} from "lucide-react";
import { EMIL_SPRINGS } from "./motion-primitives";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import {
  SLIDE_REWRITE_DATA,
  type SlideRewriteItem,
} from "./slide-rewrite-data";

export { SLIDE_REWRITE_DATA, type SlideRewriteItem };

interface SlideRewriteComparatorProps {
  onClaimFreeFiling?: () => void;
  className?: string;
}

export function SlideRewriteComparator({
  onClaimFreeFiling,
  className = "",
}: SlideRewriteComparatorProps) {
  const shouldReduceMotion = useSafeReducedMotion();
  const [activeSlideId, setActiveSlideId] = useState<string>("tam");
  const [viewMode, setViewMode] = useState<"side-by-side" | "before" | "after">("side-by-side");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const syncMobileViewMode = () => {
      if (mq.matches) {
        setViewMode((current) => (current === "side-by-side" ? "after" : current));
      }
    };
    syncMobileViewMode();
    mq.addEventListener("change", syncMobileViewMode);
    return () => mq.removeEventListener("change", syncMobileViewMode);
  }, []);

  const viewModeOptions = [
    { id: "before" as const, label: "Ghosted", mobileHidden: false },
    { id: "side-by-side" as const, label: "Side-by-Side", mobileHidden: true },
    { id: "after" as const, label: "Partner-Ready", mobileHidden: false },
  ];

  const currentSlide =
    SLIDE_REWRITE_DATA.find((s) => s.id === activeSlideId) || SLIDE_REWRITE_DATA[0];

  return (
    <div className={`rounded-3xl bg-[#171513] text-[#fcfaf7] p-5 sm:p-8 border border-white/[0.1] shadow-2xl overflow-hidden ${className}`}>
      {/* Top Header & Slide Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#ff6b3d] mb-2">
            <Sparkles className="h-3 w-3" />
            <span>Interactive Slide Rewrite Visualizer</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            See the exact difference between a pass and a check.
          </h3>
          <p className="text-xs sm:text-sm text-[#fcfaf7]/[0.6] mt-1">
            Compare real seed pitch slides before and after our concierge narrative refactor.
          </p>
        </div>

        {/* View Mode Switcher (Mobile/Desktop) */}
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Slide comparison view mode"
            className="relative inline-flex items-center rounded-xl bg-white/[0.06] p-1 border border-white/[0.08]"
          >
            {viewModeOptions.map((tab) => {
              const isActive = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setViewMode(tab.id)}
                  className={`relative min-h-11 items-center justify-center rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    tab.mobileHidden ? "hidden sm:inline-flex" : "inline-flex"
                  } ${isActive ? "text-white" : "text-[#fcfaf7]/[0.6] hover:text-white"}`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="comparatorViewModeIndicator"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#ff6b3d] shadow-sm"
                      transition={shouldReduceMotion ? { duration: 0 } : EMIL_SPRINGS.pillSnap}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Slide Selection Segmented Pills */}
      <div className="flex items-center gap-2 overflow-x-auto py-4 scrollbar-none">
        {SLIDE_REWRITE_DATA.map((slide) => {
          const isActive = activeSlideId === slide.id;
          return (
            <button
              key={slide.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveSlideId(slide.id)}
              className={`relative inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                isActive
                  ? "bg-white/[0.12] border-white/[0.2] text-white shadow-xs"
                  : "bg-white/[0.02] border-white/[0.06] text-[#fcfaf7]/[0.6] hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <span className="text-[10px] text-[#ff6b3d] font-mono">{slide.slideNumber}</span>
              <span>{slide.tabLabel}</span>
              {isActive && (
                <motion.div
                  layoutId="activeSlideIndicator"
                  className="absolute bottom-0 inset-x-3 h-0.5 bg-[#ff6b3d] rounded-full"
                  transition={shouldReduceMotion ? { duration: 0 } : EMIL_SPRINGS.pillSnap}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Comparative Visualizer Surface */}
      <div className="mt-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentSlide.id}-${viewMode}`}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={shouldReduceMotion ? { duration: 0 } : EMIL_SPRINGS.tactileTap}
            className={`grid gap-6 ${
              viewMode === "side-by-side" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
            }`}
          >
            {/* BEFORE: Ghosted Draft Card */}
            {(viewMode === "side-by-side" || viewMode === "before") && (
              <div className="relative rounded-2xl bg-[#231f1c] border border-red-500/20 p-6 flex flex-col justify-between">
                {/* Top Badge Strip */}
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="inline-flex items-center gap-1.5 rounded-md bg-red-500/10 px-2.5 py-1 text-[11px] font-bold text-red-400 border border-red-500/20">
                      <TrendingDown className="h-3.5 w-3.5" />
                      <span>{currentSlide.before.label}</span>
                      <span className="text-red-400/60 font-normal">({currentSlide.before.sublabel})</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-black text-red-400 font-mono">
                        {currentSlide.before.score}/100
                      </span>
                      <span className="block text-[9px] uppercase tracking-wider text-red-400/80 font-bold">
                        {currentSlide.before.scoreLabel}
                      </span>
                    </div>
                  </div>

                  {/* Headline with strike/warning tone */}
                  <div className="p-4 rounded-xl bg-black/40 border border-red-500/10 mb-4">
                    <span className="text-[10px] uppercase font-bold text-red-400/80 tracking-wider block mb-1">
                      Original Slide Headline
                    </span>
                    <h4 className="text-base sm:text-lg font-bold text-white/90 leading-snug">
                      {currentSlide.before.headline}
                    </h4>
                    <p className="text-xs text-white/60 mt-2 leading-relaxed">
                      {currentSlide.before.body}
                    </p>
                  </div>

                  {/* Red-flag Callout List */}
                  <div className="space-y-2 mt-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 block mb-2">
                      Fatal VC Partner Rejection Flags:
                    </span>
                    {currentSlide.before.callouts.map((callout, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-red-500/[0.06] border border-red-500/15 p-2.5 flex items-start gap-2.5"
                      >
                        <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-xs font-bold text-red-300 block">
                            {callout.text}
                          </span>
                          <span className="text-[11px] text-white/70 block mt-0.5 leading-snug">
                            {callout.explanation}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-red-500/15 flex items-center justify-between text-[11px] text-red-400/80 font-semibold">
                  <span>VC Partner Verdict: Passed without meeting</span>
                  <span className="font-mono">Ghosted in inbox</span>
                </div>
              </div>
            )}

            {/* AFTER: Partner-Ready Rewrite Card */}
            {(viewMode === "side-by-side" || viewMode === "after") && (
              <div className="relative rounded-2xl bg-[#1c241e] border border-[#107e3e]/30 p-6 flex flex-col justify-between shadow-[0_8px_32px_rgba(16,126,62,0.1)]">
                {/* Top Badge Strip */}
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="inline-flex items-center gap-1.5 rounded-md bg-[#107e3e]/15 px-2.5 py-1 text-[11px] font-bold text-[#107e3e] border border-[#107e3e]/30">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>{currentSlide.after.label}</span>
                      <span className="text-[#107e3e]/80 font-normal">({currentSlide.after.sublabel})</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-black text-[#107e3e] font-mono">
                        {currentSlide.after.score}/100
                      </span>
                      <span className="block text-[9px] uppercase tracking-wider text-[#107e3e] font-bold">
                        {currentSlide.after.scoreLabel}
                      </span>
                    </div>
                  </div>

                  {/* Headline with high-conviction green glow */}
                  <div className="p-4 rounded-xl bg-black/40 border border-[#107e3e]/20 mb-4">
                    <span className="text-[10px] uppercase font-bold text-[#107e3e] tracking-wider block mb-1">
                      Doctor&apos;s Rewritten Slide Headline
                    </span>
                    <h4 className="text-base sm:text-lg font-bold text-white leading-snug">
                      {currentSlide.after.headline}
                    </h4>
                    <p className="text-xs text-white/80 mt-2 leading-relaxed">
                      {currentSlide.after.body}
                    </p>
                  </div>

                  {/* Green Conviction Callout List */}
                  <div className="space-y-2 mt-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#107e3e] block mb-2">
                      Partner Conviction Green Flags:
                    </span>
                    {currentSlide.after.callouts.map((callout, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-[#107e3e]/[0.08] border border-[#107e3e]/20 p-2.5 flex items-start gap-2.5"
                      >
                        <CheckCircle2 className="h-4 w-4 text-[#107e3e] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-xs font-bold text-emerald-300 block">
                            {callout.text}
                          </span>
                          <span className="text-[11px] text-white/80 block mt-0.5 leading-snug">
                            {callout.explanation}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#107e3e]/20 flex items-center justify-between text-[11px] text-[#107e3e] font-semibold">
                  <span>VC Partner Verdict: Fast-Track to Partner Meeting</span>
                  <span className="font-mono">Term Sheet Ready</span>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom CTA Bar */}
      <div className="mt-8 pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-[#fcfaf7]/[0.7]">
          <ShieldCheck className="h-4 w-4 text-[#107e3e]" />
          <span>Includes bilateral mutual NDA and Zero Data Retention guarantee</span>
        </div>

        <button
          type="button"
          onClick={onClaimFreeFiling}
          className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer"
        >
          <span>Get My Deck Re-Written Free</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
