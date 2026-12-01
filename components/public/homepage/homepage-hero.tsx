"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE_OUT, fadeRise, fadeRiseWithDelay, tapCompress, staggerContainer } from "@/lib/animations";
import { ProgramMark } from "./program-mark";

const heroStagger = staggerContainer(0.12, 0.15);

const floatingCards: {
  id: string;
  label: string;
  slug?: string;
  mark?: "antler" | "aws";
  x: string;
  y: string;
  rotate: number;
  delay: number;
  side: "left" | "right";
}[] = [
  /* ── Left column ── */
  { id: "yc", label: "Y Combinator", slug: "y-combinator", x: "4%", y: "14%", rotate: -6, delay: 0, side: "left" },
  { id: "antler", label: "Antler", mark: "antler", slug: "antler", x: "2%", y: "44%", rotate: 4, delay: 0.18, side: "left" },
  { id: "gfs", label: "Google for Startups", slug: "google-for-startups", x: "6%", y: "74%", rotate: -3, delay: 0.32, side: "left" },
  /* ── Right column ── */
  { id: "techstars", label: "Techstars", slug: "techstars", x: "4%", y: "16%", rotate: 5, delay: 0.1, side: "right" },
  { id: "aws", label: "AWS Activate", mark: "aws", slug: "aws-activate", x: "2%", y: "46%", rotate: -4, delay: 0.24, side: "right" },
  { id: "500", label: "500 Global", slug: "500-global", x: "5%", y: "76%", rotate: 3, delay: 0.36, side: "right" },
];

function FloatingCard({
  card,
  shouldReduceMotion,
}: {
  card: (typeof floatingCards)[number];
  shouldReduceMotion: boolean | null;
}) {
  const posStyle: React.CSSProperties =
    card.side === "left"
      ? { left: card.x, top: card.y }
      : { right: card.x, top: card.y };

  return (
    <motion.div
      className="group absolute z-10 hidden xl:flex"
      style={posStyle}
      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.88, y: 18 }}
      animate={
        shouldReduceMotion
          ? { opacity: 1 }
          : {
              opacity: 1,
              scale: 1,
              y: [0, -6, 0],
              rotate: [card.rotate, card.rotate + 1.2, card.rotate - 0.8, card.rotate],
            }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              opacity: { duration: 0.8, delay: 0.5 + card.delay, ease: EASE_OUT },
              scale: { duration: 0.8, delay: 0.5 + card.delay, ease: EASE_OUT },
              y: { duration: 5 + card.delay * 2, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut", delay: 0.5 + card.delay },
              rotate: { duration: 7 + card.delay * 3, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut", delay: 0.5 + card.delay },
            }
      }
      whileHover={shouldReduceMotion ? undefined : { y: -10, scale: 1.05, transition: { duration: 0.25, ease: EASE_OUT } }}
    >
      <div
        className="flex items-center gap-3 rounded-[18px] border border-black/[0.06] bg-white/[0.92] px-4 py-3 shadow-[0_8px_30px_rgba(18,15,11,0.07)] backdrop-blur-sm transition-shadow duration-300 group-hover:shadow-[0_14px_40px_rgba(18,15,11,0.1)]"
        style={{ transform: `rotate(${card.rotate}deg)` }}
      >
        <ProgramMark
          program={{ id: card.id, name: card.label, slug: card.slug, mark: card.mark }}
          size={36}
          className="shadow-[0_4px_12px_rgba(18,15,11,0.06)]"
        />
        <div className="min-w-0 pr-1">
          <div className="text-[13px] font-semibold leading-tight tracking-[-0.02em] text-[#171513]">{card.label}</div>
          <div className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-[#8b8276]">Program</div>
        </div>
      </div>
    </motion.div>
  );
}

function FloatingCardMid({
  card,
  shouldReduceMotion,
}: {
  card: (typeof floatingCards)[number];
  shouldReduceMotion: boolean | null;
}) {
  const posStyle: React.CSSProperties =
    card.side === "left"
      ? { left: card.x, top: card.y }
      : { right: card.x, top: card.y };

  return (
    <motion.div
      className="group absolute z-10 hidden lg:flex xl:hidden"
      style={posStyle}
      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.88 }}
      animate={
        shouldReduceMotion
          ? { opacity: 0.7 }
          : {
              opacity: 0.7,
              scale: 1,
              y: [0, -4, 0],
            }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              opacity: { duration: 0.8, delay: 0.6 + card.delay },
              scale: { duration: 0.8, delay: 0.6 + card.delay },
              y: { duration: 6, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut", delay: 0.6 + card.delay },
            }
      }
    >
      <div
        className="flex size-12 items-center justify-center rounded-[14px] border border-black/[0.06] bg-white/[0.88] shadow-[0_6px_20px_rgba(18,15,11,0.06)] backdrop-blur-sm"
      >
        <ProgramMark
          program={{ id: card.id, name: card.label, slug: card.slug, mark: card.mark }}
          size={32}
        />
      </div>
    </motion.div>
  );
}

export function HomepageHero() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden pt-32 sm:pt-36 lg:pt-40">
      <div className="absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(255,107,61,0.11),transparent_68%)]" />
      <div className="absolute left-1/2 top-[100px] h-[520px] w-[1000px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.85),rgba(255,255,255,0))] blur-3xl" />
      <div className="absolute inset-x-0 top-0 h-full bg-[linear-gradient(180deg,rgba(255,255,255,0.45),transparent_18%,transparent_100%)]" />

      <div className="relative mx-auto max-w-[1340px] px-4 pb-12 sm:px-6 xl:px-10">
        {floatingCards.map((card) => (
          <FloatingCard key={card.id} card={card} shouldReduceMotion={shouldReduceMotion} />
        ))}
        {floatingCards.map((card) => (
          <FloatingCardMid key={`mid-${card.id}`} card={card} shouldReduceMotion={shouldReduceMotion} />
        ))}

        <motion.div
          animate="visible"
          className="relative z-20 flex min-h-[600px] flex-col items-center justify-center sm:min-h-[660px] lg:min-h-[680px]"
          initial={shouldReduceMotion ? false : "hidden"}
          variants={heroStagger}
        >
          <div className="flex max-w-[780px] flex-col items-center text-center">
            <motion.div
              className="inline-flex items-center gap-2.5 rounded-full border border-[#e7ddd0] bg-white/92 px-4 py-2 text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#8b8276] shadow-[0_8px_24px_rgba(18,15,11,0.04)] backdrop-blur"
              variants={fadeRise}
            >
              <motion.span
                animate={shouldReduceMotion ? undefined : { scale: [1, 1.35, 1] }}
                className="inline-block size-[7px] rounded-full bg-[#ff6b3d]"
                transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 3.5 }}
              />
              Backed by real startup programs
            </motion.div>

            <motion.h1
              className="mt-10 sm:mt-12"
              variants={fadeRise}
            >
              <span
                className="block text-[clamp(2.6rem,5.8vw,4.4rem)] font-bold leading-[0.92] tracking-[-0.04em] text-[#171513]"
                style={{ fontFamily: "var(--font-sans)" }}
              >
                Stop pitching blind.
              </span>
              <motion.span
                className="mt-2 block text-[clamp(2.5rem,5.6vw,4.2rem)] leading-[0.96] tracking-[-0.03em] text-[#171513] sm:mt-3"
                style={{ fontFamily: "var(--font-instrument)", fontStyle: "italic", fontWeight: 400 }}
                variants={fadeRiseWithDelay(0.08)}
              >
                Start applying where you fit.
              </motion.span>
            </motion.h1>

            <motion.p
              className="mx-auto mt-7 max-w-[500px] text-[16px] leading-[1.9] text-[#6f685f] sm:mt-8 sm:text-[17px]"
              variants={fadeRise}
            >
              Drop your website. We scan your positioning, founder signals, and application readiness against real accelerator criteria.
            </motion.p>

            <motion.div className="mt-9 flex flex-col items-center gap-3 sm:mt-10" variants={fadeRise}>
              <Link href="/onboarding" passHref legacyBehavior>
                <motion.a
                  className="inline-flex items-center gap-2 rounded-full bg-[#171513] px-7 py-3.5 text-[14.5px] font-medium text-white shadow-[0_12px_32px_rgba(18,15,11,0.12)] transition-colors hover:bg-[#2a2622]"
                  whileHover={shouldReduceMotion ? undefined : { scale: 1.03, y: -1 }}
                  whileTap={shouldReduceMotion ? undefined : tapCompress}
                >
                  Get Started Free
                  <ArrowRight className="size-3.5" />
                </motion.a>
              </Link>
            </motion.div>
            <motion.div className="mt-3 text-[13px] font-medium text-[#8b8276]" variants={fadeRise}>
              Free assessment. No credit card required.
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
