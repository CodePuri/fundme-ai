"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flame,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Sparkles,
  FileText,
  RotateCcw,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { EMIL_SPRINGS, triggerConfettiBurst } from "./motion-primitives";
import { ROAST_SLIDES, type RoastSlide } from "./deck-roaster-data";

interface DeckRoasterWidgetProps {
  onClaimFreeFiling?: () => void;
}

export function DeckRoasterWidget({ onClaimFreeFiling }: DeckRoasterWidgetProps) {
  const shouldReduceMotion = useSafeReducedMotion();
  const [activeSlideId, setActiveSlideId] = useState<string>("problem");
  const [fixedSlides, setFixedSlides] = useState<Record<string, boolean>>({});

  const activeSlide = ROAST_SLIDES.find((s) => s.id === activeSlideId) ?? ROAST_SLIDES[0];

  // Calculate dynamic readiness score based on fixed slides
  const baseScore = 44;
  const fixedBonus = Object.entries(fixedSlides).reduce((sum, [id, isFixed]) => {
    if (!isFixed) return sum;
    const slide = ROAST_SLIDES.find((s) => s.id === id);
    return sum + (slide ? slide.scoreBonus : 0);
  }, 0);
  const currentScore = Math.min(100, baseScore + fixedBonus);

  const toggleFix = (slideId: string) => {
    const nextState = !fixedSlides[slideId];
    setFixedSlides((prev) => ({ ...prev, [slideId]: nextState }));

    if (nextState) {
      triggerConfettiBurst();
      toast.success(`Slide ${activeSlide.slideNumber} rewritten!`, {
        description: `Readiness score increased to ${Math.min(100, baseScore + fixedBonus + activeSlide.scoreBonus)}/100.`,
      });
    } else {
      toast("Reverted to unedited founder pitch.");
    }
  };

  return (
    <section id="roast" className="py-20 sm:py-28 bg-[#fcfaf7] border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Section Heading */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ff6b3d]/20 bg-[#ff6b3d]/[0.08] px-3.5 py-1 text-xs font-bold text-[#ff6b3d] mb-4">
            <Flame className="h-3.5 w-3.5" />
            <span>Interactive Teardown Simulator</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            See what VCs think in the first 60 seconds.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            Every day, good startups get rejected because their deck triggers fatal investor red flags. Click through the 5 critical slides below to see the brutal roast vs. the fix that gets term sheets.
          </p>
        </div>

        {/* Main Grid: Slide Picker & Teardown Card + Live Score Dial */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (8 cols): Slide Navigator & Interactive Card */}
          <div className="lg:col-span-8 space-y-6">
            {/* Slide Navigation Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              {ROAST_SLIDES.map((slide) => {
                const isActive = slide.id === activeSlideId;
                const isFixed = !!fixedSlides[slide.id];
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlideId(slide.id)}
                    className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                      isActive
                        ? "bg-[#171513] text-white shadow-sm"
                        : "bg-white text-[#645d54] border border-[#171513]/[0.08] hover:border-[#171513]/[0.2] hover:text-[#171513]"
                    }`}
                  >
                    <span>Slide {slide.slideNumber}: {slide.title}</span>
                    {isFixed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#107e3e]" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-[#ff6b3d]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Teardown Card */}
            <div className="rounded-3xl bg-white border border-[#171513]/[0.09] p-6 sm:p-8 shadow-[0_16px_40px_rgba(18,15,11,0.06)]">
              {/* Header inside card */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#171513]/[0.08]">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff6b3d]/10 text-xs font-bold text-[#ff6b3d]">
                    #{activeSlide.slideNumber}
                  </span>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-[#171513]">
                      {activeSlide.title}
                    </h3>
                    <p className="text-xs text-[#8a8276] font-medium">
                      Category: {activeSlide.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#e84b3c]/10 px-2.5 py-1 text-[11px] font-bold text-[#e84b3c]">
                    <AlertTriangle className="h-3 w-3" />
                    {activeSlide.redFlagCount} Red Flags
                  </span>
                </div>
              </div>

              {/* Founder Pitch vs Partner Roast Section */}
              <div className="mt-6 space-y-6">
                {/* 1. Founder Pitch */}
                <div className="rounded-2xl bg-[#fcfaf7] border border-[#171513]/[0.06] p-5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#8a8276] mb-2 uppercase tracking-wider">
                    <span>What You Wrote in the Deck</span>
                    <span className="text-[#e84b3c]">Wishful Thinking</span>
                  </div>
                  <p className="text-sm sm:text-base font-semibold text-[#171513] italic">
                    &ldquo;{activeSlide.founderClaim}&rdquo;
                  </p>
                </div>

                {/* 2. Unfiltered VC Partner Roast */}
                <div className="rounded-2xl bg-[#fff7f5] border border-[#ff6b3d]/20 p-5">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#ff6b3d] mb-2 uppercase tracking-wider">
                    <Flame className="h-4 w-4" />
                    <span>What VCs Say Behind Closed Doors</span>
                  </div>
                  <p className="text-sm sm:text-base text-[#171513] leading-relaxed">
                    {activeSlide.partnerRoast}
                  </p>
                </div>

                {/* 3. The High-Conviction Fix */}
                <div className="rounded-2xl bg-[#f5fff7] border border-[#107e3e]/20 p-5">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#107e3e] mb-2 uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      The Fix That Gets Term Sheets
                    </span>
                    <span>+{activeSlide.scoreBonus}% Score</span>
                  </div>
                  <p className="text-sm sm:text-base text-[#171513] leading-relaxed font-medium">
                    {activeSlide.highConvictionFix}
                  </p>

                  <div className="mt-4 pt-3 border-t border-[#107e3e]/15 flex items-center justify-between">
                    <span className="text-xs text-[#645d54]">
                      {fixedSlides[activeSlide.id] ? "Fix currently applied in simulation" : "Test how this fix elevates your score"}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFix(activeSlide.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                        fixedSlides[activeSlide.id]
                          ? "bg-[#107e3e] text-white shadow-xs"
                          : "bg-white text-[#107e3e] border border-[#107e3e]/30 hover:bg-[#107e3e]/10"
                      }`}
                    >
                      {fixedSlides[activeSlide.id] ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Applied (+{activeSlide.scoreBonus} pts)</span>
                        </>
                      ) : (
                        <>
                          <Zap className="h-3.5 w-3.5" />
                          <span>Apply Fix (+{activeSlide.scoreBonus} pts)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (4 cols): Dynamic Partner Readiness Dial & Direct Action */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl bg-white border border-[#171513]/[0.09] p-6 sm:p-7 shadow-[0_16px_40px_rgba(18,15,11,0.06)] text-center">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a8276] block mb-2">
                Simulated Partner Score
              </span>
              <h4 className="text-xl font-extrabold text-[#171513]">
                Partner Memo Readiness
              </h4>

              {/* Radial Gauge */}
              <div className="relative mx-auto my-6 flex h-40 w-40 items-center justify-center">
                <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#f1ede7"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke={currentScore >= 80 ? "#107e3e" : currentScore >= 65 ? "#ff9900" : "#ff6b3d"}
                    strokeWidth="8"
                    strokeDasharray={251.2}
                    fill="transparent"
                    strokeLinecap="round"
                    initial={{ strokeDashoffset: 251.2 }}
                    animate={{
                      strokeDashoffset: 251.2 - (251.2 * currentScore) / 100,
                    }}
                    transition={shouldReduceMotion ? { duration: 0 } : EMIL_SPRINGS.gaugeSpring}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-extrabold tracking-tight text-[#171513]">
                    {currentScore}
                  </span>
                  <span className="text-[11px] font-bold uppercase text-[#8a8276]">
                    / 100 pts
                  </span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="mb-6">
                {currentScore >= 80 ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#107e3e]/10 px-3.5 py-1 text-xs font-bold text-[#107e3e]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Partner Meeting Ready</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ff6b3d]/10 px-3.5 py-1 text-xs font-bold text-[#ff6b3d]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{5 - Object.keys(fixedSlides).length} Critical Blindspots Remain</span>
                  </div>
                )}
              </div>

              <p className="text-xs text-[#645d54] leading-relaxed mb-6">
                {currentScore >= 80
                  ? "Your narrative meets the institutional bar. Investors pass the memo to investment committee."
                  : "Decks scoring under 75 get passed on within 2 minutes. Fix the red flags to unlock partner intros."}
              </p>

              {/* Primary CTA */}
              <button
                type="button"
                onClick={onClaimFreeFiling}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff6b3d] px-5 py-3.5 text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Get Your Entire Deck Grilled Free</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <span className="block mt-3 text-[11px] text-[#8a8276]">
                100% Free • No credit card required • NDA protected
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
