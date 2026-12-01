"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { tapCompress } from "@/lib/animations";

export function CinematicFooter() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <footer
      className="relative h-[650px] sm:h-[600px] lg:h-[700px]"
      style={{ clipPath: "polygon(0px 0px, 100% 0px, 100% 100%, 0px 100%)" }}
    >
      <div className="fixed bottom-0 left-0 w-full h-[650px] sm:h-[600px] lg:h-[700px] bg-[#eee3d6] text-[#171513] flex flex-col justify-between overflow-hidden pt-8">
        
        {/* Subtle Background Word */}
        <div className="pointer-events-none absolute left-1/2 top-[65%] -translate-x-1/2 -translate-y-1/2 text-[22vw] font-bold leading-none tracking-[-0.04em] text-[#171513]/5 select-none mix-blend-multiply filter blur-[2px]">
          FUNDME
        </div>

        {/* Top Marquee Band */}
        <div className="relative z-10 overflow-hidden py-3">
          <div className="logo-rail-strip gap-10" style={{ animationDuration: "60s" }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-10">
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#8b8276]">Founder application workflow</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#8b8276]">Matched to real programs</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#8b8276]">Tailored drafts</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#8b8276]">Deadlines tracked</span>
                <span className="text-[#d2c5b3]">•</span>
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="logo-rail-strip logo-rail-strip--duplicate gap-10" style={{ animationDuration: "60s" }}>
            {[...Array(4)].map((_, i) => (
              <div key={`${i}-dup`} className="flex items-center gap-10">
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#8b8276]">Founder application workflow</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#8b8276]">Matched to real programs</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#8b8276]">Tailored drafts</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#8b8276]">Deadlines tracked</span>
                <span className="text-[#d2c5b3]">•</span>
              </div>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 sm:px-6 xl:px-8">
          <div className="flex flex-col items-center text-center">
            <h2 className="text-[clamp(3.2rem,6.5vw,5.5rem)] font-bold leading-[0.92] tracking-[-0.04em] text-[#171513]">
              One startup.
              <br />
              <span className="font-[family-name:var(--font-instrument)] italic font-light text-[#8b8276]">Many applications.</span>
            </h2>
            <p className="mt-6 max-w-[480px] text-[17px] leading-8 text-[#645d54]">
              Upload once. Match faster. Draft smarter.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <motion.button
                className="inline-flex items-center gap-2 rounded-full bg-[#ff6b3d] px-7 py-4 text-[15px] font-medium text-white shadow-[0_12px_32px_rgba(255,107,61,0.24)] transition-colors hover:bg-[#f45d2e]"
                onClick={() => {
                  const el = document.createElement("a");
                  el.href = "/onboarding";
                  el.click();
                }}
                type="button"
                whileHover={shouldReduceMotion ? undefined : { scale: 1.03, y: -2 }}
                whileTap={shouldReduceMotion ? undefined : tapCompress}
              >
                Analyze my funding fit
                <ArrowRight className="size-4" />
              </motion.button>
            </div>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="relative z-10 grid gap-10 px-6 py-8 sm:grid-cols-[1fr_auto_1fr] sm:items-start xl:px-12 border-t border-[#e5d8c8]">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
               <BrandLockup />
            </div>
            <p className="mt-2 max-w-[300px] text-[13px] leading-relaxed text-[#645d54]">
              Fundme helps founders stop applying blindly and prepare stronger funding applications.
            </p>
            <p className="text-[13px] text-[#8b8276]">
              A Totem Interactive product.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-12 gap-y-8 sm:justify-center">
            <div className="flex flex-col gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#b15d37]">Product</span>
              <Link href="#how-it-works" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">How it works</Link>
              <Link href="#matched-programs" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">Programs</Link>
              <Link href="#faq" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">FAQ</Link>
            </div>
            <div className="flex flex-col gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#b15d37]">Explore</span>
              <Link href="/search" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">Program search</Link>
              <Link href="#for-founders" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">For founders</Link>
            </div>
          </div>

          <div className="flex h-full flex-col justify-end text-[12px] text-[#8b8276] sm:text-right">
            © 2026 Fundme. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
