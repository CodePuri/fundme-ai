"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { ProgramMark } from "./program-mark";
import { SectionReveal } from "./section-reveal";
import { matchedPrograms } from "./homepage-data";
import { EASE_OUT, fadeRise, hoverLiftSmall, tapCompress, staggerContainer, useCountUp, useInViewOnce } from "@/lib/animations";

function FitScoreValue({ score, isVisible }: { score: number; isVisible: boolean }) {
  const animatedScore = useCountUp(score, isVisible, 1200);
  return <>{animatedScore}</>;
}

export function MatchedProgramsSection() {
  const shouldReduceMotion = useReducedMotion();
  const [ref, isInView] = useInViewOnce<HTMLDivElement>(0.1);
  const [featured, ...shortlist] = matchedPrograms;

  return (
    <section 
      ref={ref}
      className="scroll-mt-28 border-b border-[#e7ddd0] bg-[#fbf7f1] px-4 py-20 sm:px-6 xl:px-8" 
      id="matched-programs"
    >

      <SectionReveal className="mx-auto max-w-[1180px]">
        <div className="mx-auto mb-12 max-w-[640px] text-center">
          <div className="text-[12px] uppercase tracking-[0.22em] text-[#b15d37]">Matched programs</div>
          <h2 className="mt-4 text-[42px] font-semibold leading-[0.98] tracking-[-0.05em] text-[#171513] sm:text-[48px]">
            The rooms worth your time.
          </h2>
          <p className="mt-5 text-[16px] leading-8 text-[#645d54]">
            A shortlist, not a directory. These are the rooms where the narrative is already strong enough to move fast.
          </p>
        </div>

        {/* Featured lead */}
        <motion.article
          className="mb-6 rounded-[28px] border border-[#efcdb9] bg-[#fff8f1] px-7 py-7 shadow-[0_20px_50px_rgba(18,15,11,0.06)]"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
          transition={{ duration: 0.7, ease: EASE_OUT }}
          viewport={{ once: true, amount: 0.3 }}
          whileHover={shouldReduceMotion ? undefined : hoverLiftSmall}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <ProgramMark className="shadow-[0_10px_24px_rgba(18,15,11,0.04)]" program={featured} size={52} />
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <div className="text-[24px] font-semibold tracking-[-0.03em] text-[#171513]">{featured.name}</div>
                  <span className="rounded-full bg-[#22c55e]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#16a34a]">
                    <FitScoreValue score={featured.fitScore} isVisible={isInView} />% fit
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-[#8b8276]">
                  <span className="rounded-full border border-black/6 bg-white/70 px-2.5 py-0.5 text-[11px] uppercase tracking-[0.14em]">{featured.type}</span>
                  <span>{featured.deadline}</span>
                  <span className="text-[#d2c4b5]">•</span>
                  <span>{featured.checkSize}</span>
                </div>
              </div>
            </div>

            <Link href="/onboarding" passHref legacyBehavior>
              <motion.a
                className="inline-flex items-center gap-2 rounded-full bg-[#171513] px-5 py-3 text-[14px] font-medium text-white transition-colors hover:bg-[#2a2622]"
                whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                whileTap={shouldReduceMotion ? undefined : tapCompress}
              >
                Analyze my funding fit →
              </motion.a>
            </Link>
          </div>

          <div className="mt-5">
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#8b8276]">Why it is worth your time</div>
            <p className="mt-2 max-w-[700px] text-[15px] leading-7 text-[#645d54]">{featured.why}</p>
          </div>
        </motion.article>

        {/* Ranked shortlist */}
        <motion.div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          initial={shouldReduceMotion ? false : "hidden"}
          variants={staggerContainer(0.1, 0.15)}
          viewport={{ once: true, amount: 0.2 }}
          whileInView={shouldReduceMotion ? undefined : "visible"}
        >
          {shortlist.map((program) => (
            <motion.article
              className="rounded-[22px] border border-black/8 bg-white px-5 py-5 shadow-[0_12px_36px_rgba(18,15,11,0.03)] transition-colors"
              key={program.id}
              variants={fadeRise}
              whileHover={shouldReduceMotion ? undefined : hoverLiftSmall}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <ProgramMark className="shadow-[0_8px_18px_rgba(18,15,11,0.04)]" program={program} size={40} />
                  <div>
                    <div className="text-[17px] font-semibold tracking-[-0.03em] text-[#171513]">{program.name}</div>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#8b8276]">
                      <span>{program.type}</span>
                      <span className="text-[#d2c4b5]">•</span>
                      <span>{program.deadline}</span>
                    </div>
                  </div>
                </div>
                <span className={cn(
                  "mt-1 shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                  program.fitScore >= 80 ? "bg-[#22c55e]/12 text-[#16a34a]" : "bg-[#f59e0b]/12 text-[#b45309]",
                )}>
                  <FitScoreValue score={program.fitScore} isVisible={isInView} />%
                </span>
              </div>

              <p className="mt-4 text-[14px] leading-6 text-[#645d54]">{program.why}</p>

              <Link href="/onboarding" passHref legacyBehavior>
                <motion.a
                  className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#b15d37] transition-colors hover:text-[#963b1a]"
                  whileHover={shouldReduceMotion ? undefined : { x: 3 }}
                >
                  Analyze my funding fit <ArrowRight className="size-3.5" />
                </motion.a>
              </Link>
            </motion.article>
          ))}
        </motion.div>
      </SectionReveal>
    </section>
  );
}
