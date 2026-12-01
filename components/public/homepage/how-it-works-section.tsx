"use client";

import React from "react";
import { ArrowRight, Sparkles, FileText } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { SectionReveal } from "./section-reveal";
import { fadeRise, staggerContainer } from "@/lib/animations";

export function HowItWorksSection() {
  const shouldReduceMotion = useReducedMotion();

  const steps = [
    {
      id: "1",
      title: "Share your startup context",
      description: "Add your company, deck, traction, and founder details once.",
      icon: FileText
    },
    {
      id: "2",
      title: "Get assessed before applying",
      description: "Fundme reviews your readiness signals and identifies gaps before you submit anywhere.",
      icon: Sparkles
    },
    {
      id: "3",
      title: "Apply with a sharper angle",
      description: "Use the assessment to improve positioning, deck clarity, and program fit.",
      icon: ArrowRight
    }
  ];

  return (
    <section className="scroll-mt-28 border-b border-[#e7ddd0] bg-[#f8f3ec] px-4 py-20 sm:px-6 xl:px-8" id="how-it-works">
      <SectionReveal className="mx-auto max-w-[1180px]">
        <div className="mx-auto max-w-[700px] text-center">
          <motion.div
            className="text-[12px] font-bold uppercase tracking-[0.22em] text-[#b15d37]"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            whileInView={shouldReduceMotion ? undefined : { opacity: 1 }}
          >
            How Fundme works
          </motion.div>
          <h2 className="mt-4 text-[36px] font-semibold leading-[1.05] tracking-[-0.04em] text-[#171513] sm:text-[44px]">
            Stop applying blindly.
          </h2>
        </div>

        <motion.div
          className="mt-16 grid gap-8 lg:grid-cols-3 lg:gap-10"
          initial={shouldReduceMotion ? false : "hidden"}
          variants={staggerContainer(0.15, 0.2)}
          viewport={{ once: true, amount: 0.2 }}
          whileInView={shouldReduceMotion ? undefined : "visible"}
        >
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <motion.div
                className={cn(
                  "relative rounded-2xl border border-black/8 bg-white p-6 shadow-sm transition-all sm:p-8",
                )}
                key={step.id}
                variants={fadeRise}
              >
                <div className="flex size-10 items-center justify-center rounded-xl bg-[#f6f1ea] text-[#171513]">
                  <Icon className="size-5" />
                </div>
                <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.03em] text-[#171513]">
                  {step.title}
                </h3>
                <p className="mt-3 text-[14px] leading-6 text-[#645d54]">{step.description}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </SectionReveal>
    </section>
  );
}
