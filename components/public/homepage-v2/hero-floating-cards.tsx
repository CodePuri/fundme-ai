"use client";

import React from "react";
import { motion } from "framer-motion";
import { ProgramMark } from "@/components/public/homepage/program-mark";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { EMIL_SPRINGS } from "./motion-primitives";

export interface FloatingCardData {
  id: string;
  label: string;
  slug?: string;
  mark?: "antler" | "aws";
  x: string;
  y: string;
  rotate: number;
  delay: number;
  side: "left" | "right";
}

export const HERO_FLOATING_CARDS: FloatingCardData[] = [
  /* ── Left column ── */
  { id: "yc", label: "Y Combinator", slug: "y-combinator", x: "3.5%", y: "14%", rotate: -6, delay: 0, side: "left" },
  { id: "antler", label: "Antler", mark: "antler", slug: "antler", x: "1.5%", y: "44%", rotate: 4, delay: 0.18, side: "left" },
  { id: "gfs", label: "Google for Startups", slug: "google-for-startups-accelerator", x: "4%", y: "74%", rotate: -3, delay: 0.32, side: "left" },
  /* ── Right column ── */
  { id: "techstars", label: "Techstars", slug: "techstars", x: "3.5%", y: "16%", rotate: 5, delay: 0.1, side: "right" },
  { id: "aws", label: "AWS Activate", mark: "aws", slug: "aws-activate", x: "1.5%", y: "46%", rotate: -4, delay: 0.24, side: "right" },
  { id: "500", label: "500 Global", slug: "500-global", x: "4%", y: "76%", rotate: 3, delay: 0.36, side: "right" },
];

function FloatingCardDesktop({
  card,
  shouldReduceMotion,
}: {
  card: FloatingCardData;
  shouldReduceMotion: boolean | null;
}) {
  const posStyle: React.CSSProperties =
    card.side === "left"
      ? { left: card.x, top: card.y }
      : { right: card.x, top: card.y };

  return (
    <motion.div
      className="group absolute z-10 hidden xl:flex pointer-events-auto"
      style={posStyle}
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.9 }}
      animate={
        shouldReduceMotion
          ? { opacity: 1, scale: 1 }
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
              opacity: { duration: 0.7, delay: 0.3 + card.delay },
              scale: { duration: 0.7, delay: 0.3 + card.delay },
              y: {
                duration: 5.2 + card.delay * 2,
                repeat: Infinity,
                repeatType: "mirror" as const,
                ease: "easeInOut",
                delay: 0.3 + card.delay,
              },
              rotate: {
                duration: 7.5 + card.delay * 2.5,
                repeat: Infinity,
                repeatType: "mirror" as const,
                ease: "easeInOut",
                delay: 0.3 + card.delay,
              },
            }
      }
    >
      <motion.div
        className="flex items-center gap-3 rounded-[20px] border border-black/[0.07] bg-white/[0.94] px-4 py-3 shadow-[0_10px_32px_rgba(18,15,11,0.08)] backdrop-blur-md cursor-pointer transition-shadow duration-300 group-hover:shadow-[0_16px_44px_rgba(18,15,11,0.12)]"
        whileHover={
          shouldReduceMotion
            ? undefined
            : {
                y: -8,
                scale: 1.05,
                transition: EMIL_SPRINGS.tactileTap,
              }
        }
      >
        <ProgramMark
          program={{ id: card.id, name: card.label, slug: card.slug, mark: card.mark }}
          size={38}
          className="shadow-[0_4px_14px_rgba(18,15,11,0.07)] shrink-0"
        />
        <div className="min-w-0 pr-1 select-none">
          <div className="text-[13px] font-bold leading-tight tracking-[-0.02em] text-[#171513]">
            {card.label}
          </div>
          <div className="mt-0.5 text-[9.5px] uppercase tracking-[0.16em] text-[#8a8276] font-semibold">
            Program
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function FloatingCardTablet({
  card,
  shouldReduceMotion,
}: {
  card: FloatingCardData;
  shouldReduceMotion: boolean | null;
}) {
  const posStyle: React.CSSProperties =
    card.side === "left"
      ? { left: card.x, top: card.y }
      : { right: card.x, top: card.y };

  return (
    <motion.div
      className="group absolute z-10 hidden lg:flex xl:hidden pointer-events-auto"
      style={posStyle}
      initial={shouldReduceMotion ? { opacity: 0.85 } : { opacity: 0, scale: 0.9 }}
      animate={
        shouldReduceMotion
          ? { opacity: 0.85, scale: 1 }
          : {
              opacity: 0.85,
              scale: 1,
              y: [0, -4, 0],
            }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              opacity: { duration: 0.7, delay: 0.4 + card.delay },
              scale: { duration: 0.7, delay: 0.4 + card.delay },
              y: {
                duration: 6,
                repeat: Infinity,
                repeatType: "mirror" as const,
                ease: "easeInOut",
                delay: 0.4 + card.delay,
              },
            }
      }
    >
      <motion.div
        className="flex size-12 items-center justify-center rounded-[16px] border border-black/[0.07] bg-white/[0.92] shadow-[0_8px_24px_rgba(18,15,11,0.07)] backdrop-blur-md cursor-pointer"
        whileHover={
          shouldReduceMotion
            ? undefined
            : {
                scale: 1.08,
                y: -4,
                transition: EMIL_SPRINGS.tactileTap,
              }
        }
      >
        <ProgramMark
          program={{ id: card.id, name: card.label, slug: card.slug, mark: card.mark }}
          size={32}
        />
      </motion.div>
    </motion.div>
  );
}

export function HeroFloatingCards() {
  const shouldReduceMotion = useSafeReducedMotion();

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
      {HERO_FLOATING_CARDS.map((card) => (
        <React.Fragment key={card.id}>
          <FloatingCardDesktop card={card} shouldReduceMotion={shouldReduceMotion} />
          <FloatingCardTablet card={card} shouldReduceMotion={shouldReduceMotion} />
        </React.Fragment>
      ))}
    </div>
  );
}
