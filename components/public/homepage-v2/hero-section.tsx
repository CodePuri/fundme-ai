"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, CheckCircle2, Sparkles } from "lucide-react";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { EMIL_SPRINGS } from "./motion-primitives";
import { HeroFloatingCards } from "./hero-floating-cards";
import { ProgramMark } from "@/components/public/homepage/program-mark";

interface HeroSectionProps {
  currency?: "inr" | "usd";
  onClaimFreeFiling?: () => void;
}

const TRUST_MARQUEE_PROGRAMS = [
  { id: "yc", name: "Y Combinator", slug: "y-combinator", label: "Accelerator" },
  { id: "techstars", name: "Techstars", slug: "techstars", label: "Global Network" },
  { id: "surge", name: "Peak XV Surge", slug: "peak-xv-surge", label: "Seed Cohort" },
  { id: "blume", name: "Blume Ventures", slug: "blume-ventures", label: "Lead Seed VC" },
  { id: "startup-india", name: "Startup India", slug: "startup-india-seed-fund", label: "DPIIT Seed Fund" },
  { id: "birac", name: "BIRAC BIG", slug: "birac-big", label: "₹50L Biotech Grant" },
  { id: "producthunt", name: "Product Hunt", slug: "product-hunt", label: "Maker Launch" },
  { id: "betalist", name: "BetaList", slug: "betalist", label: "Early Beta" },
];

export function HeroSection({
  currency = "inr",
  onClaimFreeFiling,
}: HeroSectionProps) {
  const shouldReduceMotion = useSafeReducedMotion();

  const priceLabel = currency === "inr" ? "₹3,000" : "$35 USD";

  return (
    <section className="relative overflow-hidden pt-28 pb-16 sm:pt-36 sm:pb-24">
      {/* Ambient warm radial background */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[680px] bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(255,107,61,0.12),transparent_70%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-1/2 top-[80px] h-[520px] w-[1000px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.88),rgba(255,255,255,0))] blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-[1340px] px-4 sm:px-6 xl:px-10">
        {/* Floating accelerator badges */}
        <HeroFloatingCards />

        {/* Central content container */}
        <div className="relative z-20 mx-auto flex max-w-[820px] flex-col items-center text-center">
          {/* Live activity ticker pill */}
          <motion.div
            className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/95 px-4 py-2 text-[12px] font-semibold text-[#171513] shadow-[0_4px_20px_rgba(18,15,11,0.04)] backdrop-blur-md"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={shouldReduceMotion ? { duration: 0 } : EMIL_SPRINGS.pillSnap}
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#107e3e] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#107e3e]" />
            </span>
            <span className="font-bold text-[#107e3e]">🟢 Concierge Active:</span>
            <span className="text-[#645d54]">
              Last filing verified for SaaS AI packet 38m ago
            </span>
          </motion.div>

          {/* Typography */}
          <h1 className="mt-8 sm:mt-10">
            <span
              className="block text-[clamp(2.6rem,5.8vw,4.4rem)] font-bold tracking-tight text-[#171513] leading-[1.02]"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Stop pitching blind.
            </span>
            <span
              className="mt-2 block text-[clamp(2.3rem,5.2vw,3.8rem)] text-[#171513] leading-[1.08] font-normal"
              style={{ fontFamily: "var(--font-instrument)", fontStyle: "italic" }}
            >
              15 guaranteed investor filings. Done for you.
            </span>
          </h1>

          {/* Value proposition copy */}
          <p className="mx-auto mt-6 max-w-[620px] text-[16px] leading-[1.75] text-[#645d54] sm:text-[17.5px]">
            We don&apos;t sell scraped email lists or generic pitch templates. Our concierge
            reviews your deck, logs into real accelerator, VC, directory, and government grant
            portals, and submits complete tailored applications with verifiable proof receipts.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-col items-center gap-3 sm:mt-9">
            <div className="flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={onClaimFreeFiling}
                className="inline-flex items-center gap-2 rounded-full bg-[#ff6b3d] px-7 py-3.5 text-[15px] font-bold text-white shadow-[0_12px_32px_rgba(255,107,61,0.28)] transition-all hover:bg-[#e85b2e] active:scale-[0.98] cursor-pointer"
              >
                <span>Claim 1st Complete Filing Free</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <a
                href="#pricing"
                className="inline-flex items-center gap-2 rounded-full border border-black/[0.12] bg-white/90 px-6 py-3.5 text-[14.5px] font-bold text-[#171513] shadow-[0_4px_16px_rgba(18,15,11,0.04)] backdrop-blur-sm transition-all hover:bg-white hover:border-black/[0.2] active:scale-[0.98]"
              >
                <span>Get 15 Filings for {priceLabel}</span>
              </a>
            </div>

            {/* SLA Subtext */}
            <p className="mt-2 text-[12.5px] font-medium text-[#7a7267]">
              100% money-back SLA • ₹200 refunded per unsubmitted target • Non-expiring credits
            </p>
          </div>
        </div>

        {/* Trust Logo Marquee */}
        <div className="mt-16 sm:mt-20 border-t border-black/[0.06] pt-8">
          <div className="text-center mb-5">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8a8276]">
              Real Submissions Filed Directly Into Official Application Portals
            </span>
          </div>

          <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_12%,white_88%,transparent)]">
            <div className="flex items-center gap-4 overflow-x-auto no-scrollbar py-2 justify-center flex-wrap sm:flex-nowrap">
              {TRUST_MARQUEE_PROGRAMS.map((program) => (
                <div
                  key={program.id}
                  className="flex shrink-0 items-center gap-3 rounded-[16px] border border-black/[0.06] bg-white/90 px-4 py-2.5 shadow-[0_4px_16px_rgba(18,15,11,0.03)] backdrop-blur-sm"
                >
                  <ProgramMark
                    program={{ id: program.id, name: program.name, slug: program.slug }}
                    size={28}
                  />
                  <div className="text-left">
                    <div className="text-[12.5px] font-bold text-[#171513] leading-none">
                      {program.name}
                    </div>
                    <div className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#8a8276]">
                      {program.label}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
