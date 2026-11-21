"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Award,
  Sparkles,
  Quote,
} from "lucide-react";
import { EMIL_SPRINGS } from "./motion-primitives";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { ProgramMark } from "@/components/public/homepage/program-mark";
import {
  FOUNDER_STORIES,
  type FounderStory,
} from "./founder-testimonials-data";

export { FOUNDER_STORIES, type FounderStory };

interface FounderTestimonialsProps {
  currency?: "inr" | "usd";
  onClaimFreeFiling?: () => void;
}

export function FounderTestimonials({
  currency = "inr",
  onClaimFreeFiling,
}: FounderTestimonialsProps) {
  const shouldReduceMotion = useSafeReducedMotion();

  return (
    <section id="testimonials" className="py-20 sm:py-28 bg-[#fcfaf7] border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-14 sm:mb-18">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#107e3e]/10 border border-[#107e3e]/20 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#107e3e] mb-3">
            <Award className="h-3.5 w-3.5" />
            <span>Founder Wall of Conviction & Verified Raises</span>
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            Real founders. Real term sheets. <br className="hidden sm:inline" />
            Zero pitch deck ghosting.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            From zero replies on cold emails to institutional lead checks from 100X.VC, Peak XV Surge, and Accel Atoms. Here is what happens when your deck meets venture partner standards.
          </p>
        </div>

        {/* 3 Verified Testimonial Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {FOUNDER_STORIES.map((story) => {
            const checkLabel =
              currency === "inr"
                ? story.checkSize
                : story.checkSizeAlt;

            return (
              <motion.div
                key={story.id}
                className="group relative rounded-3xl bg-white border border-[#171513]/[0.08] p-7 sm:p-8 shadow-[0_4px_24px_rgba(18,15,11,0.04)] hover:shadow-[0_16px_40px_rgba(18,15,11,0.08)] transition-all flex flex-col justify-between"
                whileHover={
                  shouldReduceMotion
                    ? undefined
                    : {
                        y: -6,
                        transition: EMIL_SPRINGS.tactileTap,
                      }
                }
              >
                <div>
                  {/* Top Bar: Program Logo + Check Size Pill */}
                  <div className="flex items-start justify-between gap-3 mb-6">
                    <div className="flex items-center gap-3">
                      <ProgramMark
                        program={{
                          id: story.id,
                          name: story.programName,
                          slug: story.programSlug,
                        }}
                        size={42}
                        className="shadow-2xs shrink-0"
                      />
                      <div>
                        <h4 className="text-sm font-extrabold text-[#171513] leading-snug">
                          {story.programName}
                        </h4>
                        <span className="text-[11px] font-medium text-[#8a8276] block">
                          {story.roundType}
                        </span>
                      </div>
                    </div>

                    <span className="inline-flex items-center rounded-xl bg-[#ff6b3d]/10 border border-[#ff6b3d]/20 px-3 py-1 text-xs font-black text-[#ff6b3d] shrink-0 font-mono">
                      {checkLabel}
                    </span>
                  </div>

                  {/* Quote Body */}
                  <div className="relative mb-6">
                    <Quote className="h-6 w-6 text-[#ff6b3d]/20 mb-2" />
                    <p className="text-xs sm:text-sm text-[#3d3834] leading-relaxed italic">
                      &ldquo;{story.quote}&rdquo;
                    </p>
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#faf6f0] p-3 border border-[#171513]/[0.05] mb-6">
                    {story.metrics.map((metric, idx) => (
                      <div key={idx} className="text-center">
                        <span className="text-[9px] uppercase tracking-wider text-[#8a8276] block font-semibold truncate">
                          {metric.label}
                        </span>
                        <span className="text-xs font-extrabold text-[#171513] block mt-0.5 font-mono truncate">
                          {metric.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer: Founder Signature & Verified Badge */}
                <div className="pt-4 border-t border-[#171513]/[0.06]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#171513] text-white text-xs font-bold">
                        {story.initials}
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-[#171513]">
                          {story.founderName}
                        </h5>
                        <p className="text-[10px] text-[#8a8276]">
                          {story.founderTitle}
                        </p>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#107e3e] bg-[#107e3e]/10 border border-[#107e3e]/20 px-2 py-0.5 rounded-full shrink-0">
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      <span className="hidden sm:inline">Verified</span>
                    </div>
                  </div>

                  <div className="mt-2 text-[10px] font-mono text-[#8a8276] truncate">
                    {story.verifiedBadge}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom Proof Strip & CTA */}
        <div className="mt-14 rounded-2xl bg-white border border-[#171513]/[0.08] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#107e3e]/10 text-[#107e3e] shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-[#171513]">
                100% Verified Term Sheets & Submission Dockets
              </h4>
              <p className="text-xs text-[#645d54] mt-0.5">
                Every raise above is verified via incubator registry receipts and authenticated partner email trails.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClaimFreeFiling}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer shrink-0"
          >
            <span>Roast My Pitch Deck Free</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
