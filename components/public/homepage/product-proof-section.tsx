"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { SectionReveal } from "./section-reveal";
import { EASE_OUT, fadeRiseSmall, scaleIn, staggerContainer } from "@/lib/animations";
import { proofHighlights, proofTrackerSummary, proofWhyItems } from "./homepage-data";

export function ProductProofSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="scroll-mt-28 border-b border-[#d4c4b3] bg-[#eae0d2] px-4 py-20 sm:px-6 xl:px-8" id="product-proof">
      <SectionReveal className="mx-auto max-w-[1180px]">
        <div className="mx-auto mb-12 max-w-[640px] text-center">
          <div className="text-[12px] uppercase tracking-[0.22em] text-[#b15d37]">Why this matters</div>
          <h2 className="mt-4 text-[42px] font-semibold leading-[0.98] tracking-[-0.05em] text-[#171513] sm:text-[48px]">
            Your time is worth more than application admin.
          </h2>
          <p className="mx-auto mt-5 max-w-[560px] text-[16px] leading-8 text-[#645d54]">
            Your best work is building, selling, and shipping. Not rewriting the same startup story across decks, docs, drafts, and deadlines.
          </p>
          <p className="mx-auto mt-3 max-w-[560px] text-[16px] leading-8 text-[#645d54]">
            Let Fundme take one startup narrative and turn it into matched applications, shortlists, deadlines, and follow-ups while you keep building the actual company.
          </p>
        </div>

        {/* Startup context pills */}
        <motion.div
          className="mb-8 flex flex-wrap items-center justify-center gap-2"
          initial={shouldReduceMotion ? false : "hidden"}
          variants={staggerContainer(0.06, 0)}
          viewport={{ once: true }}
          whileInView={shouldReduceMotion ? undefined : "visible"}
        >
          {["Startup Context", "AI contract intelligence", "Pre-seed", "Agency workflow pain", "87 signups", "3 pilots"].map((tag, i) => (
            <motion.span
              className={cn(
                "rounded-full px-3 py-1.5 text-[13px]",
                i === 0
                  ? "border border-[#d4c4b3] bg-white/60 text-[12px] font-medium uppercase tracking-[0.12em] text-[#615a51] px-3.5"
                  : "border border-black/6 bg-white/80 text-[#645d54]",
              )}
              key={tag}
              variants={scaleIn}
            >
              {tag}
            </motion.span>
          ))}
        </motion.div>

        {/* Main proof surface — single strong entrance */}
        <motion.div
          className="overflow-hidden rounded-[28px] border border-black/10 bg-white shadow-[0_30px_80px_rgba(18,15,11,0.09)]"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 32, scale: 0.97 }}
          transition={{ duration: 0.8, ease: EASE_OUT }}
          viewport={{ once: true, amount: 0.15 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
        >
          {/* Top bar */}
          <div className="flex flex-col gap-3 border-b border-black/8 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div>
              <div className="text-[12px] uppercase tracking-[0.18em] text-[#615a51]">Application operating layer</div>
              <div className="mt-2 text-[22px] font-semibold leading-tight tracking-[-0.04em] text-[#171513] sm:text-[26px]">
                Everything in one place
              </div>
            </div>
            <div className="rounded-full border border-black/8 bg-[#faf4ec] px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#615a51]">
              One working surface
            </div>
          </div>

          <div className="grid gap-0 xl:grid-cols-[1.08fr_0.92fr]">
            {/* Left: summary + proof highlights */}
            <div className="px-6 py-6 sm:px-8">
              {/* KPI row */}
              <div className="grid gap-0 border-b border-black/8 pb-6 sm:grid-cols-4">
                {proofTrackerSummary.map((item, index) => (
                  <div className={cn(index < proofTrackerSummary.length - 1 && "sm:border-r sm:border-black/8 sm:pr-5", index > 0 && "sm:pl-5")} key={item.subtitle}>
                    <div className="text-[24px] font-semibold tracking-[-0.04em] text-[#171513]">{item.title}</div>
                    <div className="mt-1.5 text-[13px] font-medium text-[#4a4540]">{item.subtitle}</div>
                    <div className="mt-1 text-[12px] leading-5 text-[#615a51]">{item.detail}</div>
                  </div>
                ))}
              </div>

              {/* What is ready to move */}
              <div className="mt-6">
                <div className="text-[13px] font-medium text-[#171513]">What is ready to move</div>
                <motion.div
                  className="mt-4 space-y-4"
                  initial={shouldReduceMotion ? false : "hidden"}
                  variants={staggerContainer(0.08, 0.3)}
                  viewport={{ once: true }}
                  whileInView={shouldReduceMotion ? undefined : "visible"}
                >
                  {proofHighlights.map((item) => (
                    <motion.div className="flex items-start gap-3" key={item.title} variants={fadeRiseSmall}>
                      <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#fff5eb] text-[#b15d37]">
                        <CheckCircle2 className="size-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[15px] font-semibold tracking-[-0.03em] text-[#171513]">{item.title}</div>
                          <span className="rounded-full bg-[#f0e6d9] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#615a51]">{item.status}</span>
                        </div>
                        <div className="mt-1 text-[14px] leading-6 text-[#645d54]">{item.description}</div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </div>
            </div>

            {/* Right: Why + CTA */}
            <div className="border-t border-black/8 bg-[#faf5ee] px-6 py-6 sm:px-8 xl:border-l xl:border-t-0">
              <div className="text-[12px] uppercase tracking-[0.18em] text-[#615a51]">Why this is worth your time</div>
              <motion.div
                className="mt-5 space-y-4"
                initial={shouldReduceMotion ? false : "hidden"}
                variants={staggerContainer(0.08, 0.4)}
                viewport={{ once: true }}
                whileInView={shouldReduceMotion ? undefined : "visible"}
              >
                {proofWhyItems.map((item) => (
                  <motion.div
                    className="rounded-[16px] border border-black/6 bg-white/70 px-4 py-3.5 text-[14px] leading-6 text-[#4a4540]"
                    key={item}
                    variants={fadeRiseSmall}
                  >
                    {item}
                  </motion.div>
                ))}
              </motion.div>

              <motion.div
                className="mt-6 rounded-[16px] border border-[#ff6b3d]/20 bg-[#ff6b3d]/8 px-5 py-4"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.6 }}
                viewport={{ once: true }}
                whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
              >
                <div className="text-[14px] font-semibold text-[#171513]">Find My Matches</div>
                <div className="mt-1.5 text-[13px] leading-5 text-[#645d54]">Bring your startup materials. See which programs actually fit.</div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </SectionReveal>
    </section>
  );
}
