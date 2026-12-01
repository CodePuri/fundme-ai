"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { fadeRise, staggerContainer, useCountUp, useInViewOnce } from "@/lib/animations";
import { homepageStats } from "./homepage-data";

const cardStagger = staggerContainer(0.1, 0);

function parseStatValue(raw: string): { num: number; suffix: string } {
  const match = raw.match(/^(\d+)/);
  if (!match) return { num: 0, suffix: raw };
  const num = parseInt(match[1], 10);
  const suffix = raw.slice(match[0].length);
  return { num, suffix };
}

function CountUpValue({ value, suffix = "", isVisible }: { value: number; suffix?: string; isVisible: boolean }) {
  const shouldReduceMotion = useReducedMotion();
  const count = useCountUp(value, isVisible, shouldReduceMotion ? 0 : 1200);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return <>{mounted && shouldReduceMotion ? value : count}{suffix}</>;
}

export function StatsStrip() {
  const shouldReduceMotion = useReducedMotion();
  const [ref, isInView] = useInViewOnce<HTMLDivElement>(0.1);

  return (
    <section className="scroll-mt-28 border-b border-[#d9cebf] bg-[#f1e8dc] px-4 py-14 sm:px-6 xl:px-8" id="for-founders">
      <motion.div
        className="mx-auto max-w-[1180px]"
        initial={shouldReduceMotion ? false : "hidden"}
        ref={ref}
        variants={cardStagger}
        viewport={{ once: true, amount: 0.3 }}
        whileInView={shouldReduceMotion ? undefined : "visible"}
      >
        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-4 xl:gap-0">
          {homepageStats.map((stat, index) => {
            const { num, suffix } = parseStatValue(stat.value);

            return (
              <motion.div
                className={cn(
                  "px-0 py-2 xl:px-8",
                  index < homepageStats.length - 1 && "xl:border-r xl:border-black/8",
                )}
                key={stat.value}
                variants={fadeRise}
              >
                <div className="text-[34px] font-semibold leading-[0.92] tracking-[-0.05em] text-[#171513]">
                  <CountUpValue isVisible={isInView} suffix={suffix} value={num} />
                </div>
                <div className="mt-3 max-w-[250px] text-[14px] leading-6 text-[#645d54]">{stat.label}</div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
