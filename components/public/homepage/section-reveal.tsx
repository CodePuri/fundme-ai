"use client";

import React, { ReactNode } from "react";
import { motion } from "framer-motion";
import { EASE_OUT } from "@/lib/animations";

export function SectionReveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const shouldReduceMotion = false;

  return (
    <motion.div
      className={className}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 28 }}
      transition={{ duration: 0.7, ease: EASE_OUT, delay }}
      viewport={{ once: true, amount: 0.15 }}
      whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
    >
      {children}
    </motion.div>
  );
}
