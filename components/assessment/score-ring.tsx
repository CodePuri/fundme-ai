"use client";

import React from "react";
import { m, useReducedMotion } from "framer-motion";
import { EASE_OUT, useCountUp } from "@/lib/animations";

export function ScoreRing({ score, label, color = "#ff6b3d" }: { score: number; label: string; color?: string }) {
  const circumference = 2 * Math.PI * 36;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  const shouldReduceMotion = useReducedMotion();
  const animatedScore = useCountUp(score, true, shouldReduceMotion ? 0 : 1500);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative flex size-20 items-center justify-center">
        <svg className="size-20 -rotate-90" viewBox="0 0 80 80">
          <circle cx="40" cy="40" r="36" fill="none" stroke="#eee3d6" strokeWidth="4" />
          <m.circle
            cx="40"
            cy="40"
            r="36"
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={shouldReduceMotion ? false : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: EASE_OUT, delay: 0.3 }}
          />
        </svg>
        <span className="absolute text-[18px] font-bold text-[#171513]">{animatedScore}</span>
      </div>
      <span className="text-center text-[10px] font-bold uppercase tracking-[0.1em] text-[#8b8276]">
        {label}
      </span>
    </div>
  );
}

