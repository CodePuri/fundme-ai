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
  /* Wide peripheral framing — 4 clean badges at outer edges with zero center crowding */
  { id: "yc", label: "Y Combinator", slug: "y-combinator", x: "2.5%", y: "22%", rotate: -5, delay: 0, side: "left" },
  { id: "gfs", label: "Google for Startups", slug: "google-for-startups-accelerator", x: "3.5%", y: "68%", rotate: 3, delay: 0.22, side: "left" },
  { id: "techstars", label: "Techstars", slug: "techstars", x: "2.5%", y: "24%", rotate: 5, delay: 0.12, side: "right" },
  { id: "aws", label: "AWS Activate", mark: "aws", slug: "aws-activate", x: "3.5%", y: "70%", rotate: -4, delay: 0.28, side: "right" },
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
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0.92, y: 6 }}
      animate={
        shouldReduceMotion
          ? { opacity: 1, scale: 1 }
          : {
              opacity: 1,
              scale: 1,
              y: [0, -5, 0],
              rotate: [card.rotate, card.rotate + 1, card.rotate - 0.8, card.rotate],
            }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              opacity: { duration: 0.25 },
              y: {
                duration: 5.5 + card.delay * 2,
                repeat: Infinity,
                repeatType: "mirror" as const,
                ease: "easeInOut",
                delay: card.delay * 0.4,
              },
              rotate: {
                duration: 7.5 + card.delay * 2,
                repeat: Infinity,
                repeatType: "mirror" as const,
                ease: "easeInOut",
                delay: card.delay * 0.4,
              },
            }
      }
    >
      <motion.div
        className="flex items-center gap-2.5 rounded-2xl border border-[#171513]/[0.07] bg-white/90 px-3 py-2 shadow-[0_8px_22px_rgba(18,15,11,0.05)] backdrop-blur-sm transition-shadow duration-200 group-hover:shadow-[0_14px_32px_rgba(18,15,11,0.09)]"
        whileHover={
          shouldReduceMotion
            ? undefined
            : {
                y: -6,
                scale: 1.04,
                transition: EMIL_SPRINGS.tactileTap,
              }
        }
      >
        <ProgramMark
          program={{ id: card.id, name: card.label, slug: card.slug, mark: card.mark }}
          size={30}
          className="shrink-0"
        />
        <span className="pr-1 text-[12.5px] font-semibold tracking-[-0.015em] text-[#171513] select-none">
          {card.label}
        </span>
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
      initial={shouldReduceMotion ? { opacity: 0.85 } : { opacity: 0, scale: 0.92 }}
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
              opacity: { duration: 0.65, delay: 0.3 + card.delay },
              scale: { duration: 0.65, delay: 0.3 + card.delay },
              y: {
                duration: 6,
                repeat: Infinity,
                repeatType: "mirror" as const,
                ease: "easeInOut",
                delay: 0.3 + card.delay,
              },
            }
      }
    >
      <motion.div
        className="flex size-12 items-center justify-center rounded-[14px] border border-[#171513]/[0.08] bg-white/[0.92] shadow-[0_8px_22px_rgba(18,15,11,0.06)]"
        whileHover={
          shouldReduceMotion
            ? undefined
            : {
                scale: 1.06,
                y: -4,
                transition: EMIL_SPRINGS.tactileTap,
              }
        }
      >
        <ProgramMark
          program={{ id: card.id, name: card.label, slug: card.slug, mark: card.mark }}
          size={30}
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
