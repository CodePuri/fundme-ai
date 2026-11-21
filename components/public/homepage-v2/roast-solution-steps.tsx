"use client";

import React from "react";
import { motion } from "framer-motion";
import { Flame, Sparkles, Send, ArrowRight, CheckCircle2, SlidersHorizontal } from "lucide-react";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { EMIL_SPRINGS } from "./motion-primitives";
import { SlideRewriteComparator } from "./slide-rewrite-comparator";

interface RoastSolutionStepsProps {
  onClaimFreeFiling?: () => void;
}

const STEPS = [
  {
    number: "01",
    badge: "Step 1: The Brutal Roast",
    badgeColor: "text-[#ff6b3d] bg-[#ff6b3d]/10 border-[#ff6b3d]/20",
    icon: Flame,
    iconColor: "text-[#ff6b3d]",
    title: "Expose fatal red flags before your first partner meeting.",
    description:
      "Trained on 1,000+ real partner rejection memos. We teardown your TAM, problem urgency, and defensibility so you know what VCs will argue before they say no.",
    highlight: "Uncovers 3–5 critical blind spots in 60s",
  },
  {
    number: "02",
    badge: "Step 2: The Narrative Re-Write",
    badgeColor: "text-[#265dff] bg-[#265dff]/10 border-[#265dff]/20",
    icon: Sparkles,
    iconColor: "text-[#265dff]",
    title: "Transform weak slides into high-conviction proof.",
    description:
      "Get concrete slide-by-slide re-writes. Turn '1% of an $85B market' into bottom-up unit reality, and replace vanity waitlists with verified retention telemetry.",
    highlight: "Slide-by-slide actionable doctoring",
  },
  {
    number: "03",
    badge: "Step 3: Direct Investor Match",
    badgeColor: "text-[#107e3e] bg-[#107e3e]/10 border-[#107e3e]/20",
    icon: Send,
    iconColor: "text-[#107e3e]",
    title: "Connect with investors who actually fund your stage.",
    description:
      "Once your readiness score hits 80+, our concierge submits your polished deck and investment dossier directly to active seed funds and top accelerator batches.",
    highlight: "Direct introduction to active check-writers",
  },
];

export function RoastSolutionSteps({ onClaimFreeFiling }: RoastSolutionStepsProps) {
  const shouldReduceMotion = useSafeReducedMotion();

  return (
    <section id="how-it-works" className="py-20 sm:py-28 bg-white border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-14 sm:mb-18">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ff6b3d] block mb-3">
            The 3-Step Solution
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            From pitch deck ghosting to term sheets.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            Stop guessing why investors aren&apos;t replying. Fix your deck, practice against real partner scrutiny, and get introduced to funds actively writing checks.
          </p>
        </div>

        {/* 3 Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                className="group relative rounded-3xl bg-[#fcfaf7] border border-[#171513]/[0.08] p-7 sm:p-8 shadow-[0_4px_24px_rgba(18,15,11,0.04)] hover:shadow-[0_16px_40px_rgba(18,15,11,0.08)] transition-all flex flex-col justify-between"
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
                  {/* Step Top Bar */}
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-3xl font-black text-[#171513]/20 group-hover:text-[#ff6b3d]/40 transition-colors">
                      {step.number}
                    </span>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white border border-[#171513]/[0.08] shadow-xs">
                      <Icon className={`h-5 w-5 ${step.iconColor}`} />
                    </div>
                  </div>

                  {/* Badge */}
                  <div className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold mb-4 ${step.badgeColor}`}>
                    {step.badge}
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-xl font-extrabold text-[#171513] leading-snug mb-3">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#645d54] leading-relaxed">
                    {step.description}
                  </p>

                  {step.number === "02" && (
                    <div className="mt-4">
                      <a
                        href="#slide-rewrite"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#265dff]/10 border border-[#265dff]/20 px-3 py-1 text-xs font-bold text-[#265dff] hover:bg-[#265dff]/20 transition-all"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Interactive Before/After Demo ↓</span>
                      </a>
                    </div>
                  )}
                </div>

                {/* Bottom Highlight */}
                <div className="mt-8 pt-4 border-t border-[#171513]/[0.06] flex items-center gap-2 text-xs font-semibold text-[#171513]">
                  <CheckCircle2 className="h-4 w-4 text-[#107e3e] shrink-0" />
                  <span>{step.highlight}</span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Step 2 Interactive Before/After Slide Rewrite Visualizer */}
        <div id="slide-rewrite" className="mt-12 sm:mt-16">
          <SlideRewriteComparator onClaimFreeFiling={onClaimFreeFiling} />
        </div>

        {/* Action Callout */}
        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={onClaimFreeFiling}
            className="inline-flex items-center gap-2 rounded-full bg-[#171513] px-7 py-3.5 text-sm font-bold text-white shadow-xs hover:bg-[#2b2621] active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>Start With Step 1 — Free Deck Roast</span>
            <ArrowRight className="h-4 w-4 text-[#ff6b3d]" />
          </button>
        </div>
      </div>
    </section>
  );
}
