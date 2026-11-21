"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Flame, Upload, FileText, CheckCircle2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { EMIL_SPRINGS } from "./motion-primitives";
import { HeroFloatingCards } from "./hero-floating-cards";
import { ProgramMark } from "@/components/public/homepage/program-mark";

interface HeroSectionProps {
  currency?: "inr" | "usd";
  onClaimFreeFiling?: () => void;
  onStartInlineRoast?: (initialInput: string) => void;
}

const TRUSTED_VENTURE_NAMES = [
  { id: "yc", name: "Y Combinator", slug: "y-combinator" },
  { id: "techstars", name: "Techstars", slug: "techstars" },
  { id: "surge", name: "Peak XV Surge", slug: "peak-xv-surge" },
  { id: "500", name: "500 Global", slug: "500-global" },
  { id: "google", name: "Google for Startups", slug: "google-for-startups-accelerator" },
];

export function HeroSection({
  currency = "inr",
  onClaimFreeFiling,
  onStartInlineRoast,
}: HeroSectionProps) {
  const shouldReduceMotion = useSafeReducedMotion();
  const [deckInput, setDeckInput] = useState("");

  const handleQuickRoast = (e: React.FormEvent) => {
    e.preventDefault();
    const inputVal = deckInput.trim();
    if (onStartInlineRoast) {
      onStartInlineRoast(inputVal);
      if (typeof document !== "undefined") {
        const roastEl = document.getElementById("roast");
        if (roastEl) {
          roastEl.scrollIntoView({ behavior: "smooth" });
        }
      }
      if (inputVal) {
        toast.success("Ready to roast your pitch deck!", {
          description: "Evaluating against 1,000+ real partner rejection memos...",
        });
      } else {
        toast("Browsing interactive teardown breakdowns", {
          description: "Inspect the 5 critical slides below or enter your deck URL.",
        });
      }
      return;
    }

    if (!inputVal) {
      toast("Paste your deck URL or startup summary to start the roast", {
        description: "Or click below to browse the 5 interactive slide breakdowns.",
      });
      return;
    }
    toast.success("Ready to roast your pitch deck!", {
      description: "Evaluating against 1,000+ real partner rejection memos...",
    });
  };

  return (
    <section className="relative overflow-hidden pt-24 pb-16 sm:pt-32 sm:pb-24">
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
        <div className="relative z-20 mx-auto flex max-w-[840px] flex-col items-center text-center">
          {/* Live activity ticker pill */}
          <motion.div
            className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/95 px-4 py-2 text-[12px] font-semibold text-[#171513] shadow-[0_4px_20px_rgba(18,15,11,0.04)] backdrop-blur-md"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={shouldReduceMotion ? { duration: 0 } : EMIL_SPRINGS.pillSnap}
          >
            <Flame className="h-4 w-4 text-[#ff6b3d] animate-pulse" />
            <span className="font-bold text-[#ff6b3d]">Pitch Deck Roaster:</span>
            <span className="text-[#645d54]">
              1,420+ pitch decks grilled this month
            </span>
          </motion.div>

          {/* Typography attacking the core founder pain point */}
          <h1 className="mt-8 sm:mt-10">
            <span
              className="block text-[clamp(2.5rem,5.6vw,4.4rem)] font-extrabold tracking-tight text-[#171513] leading-[1.04]"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              You spent weeks polishing your deck.
            </span>
            <span
              className="mt-2.5 block text-[clamp(2.2rem,5.0vw,3.7rem)] text-[#ff6b3d] leading-[1.1] font-normal"
              style={{ fontFamily: "var(--font-instrument)", fontStyle: "italic" }}
            >
              Then nobody opened it. Or worse—they ghosted after slide 3.
            </span>
          </h1>

          {/* Direct, solution-driven copy */}
          <p className="mx-auto mt-6 max-w-[640px] text-[16px] leading-[1.75] text-[#645d54] sm:text-[18px]">
            Investors spend <strong className="text-[#171513] font-semibold">2.4 minutes</strong> on a deck before saying no. Get grilled before the VCs grill you. Find the fatal blind spots in your narrative, rewrite your weakest slides, and connect with investors who actually write checks for your stage.
          </p>

          {/* Quick interactive Deck Drop Input */}
          <form
            onSubmit={handleQuickRoast}
            className="mt-8 sm:mt-10 w-full max-w-[560px]"
          >
            <div className="flex flex-col sm:flex-row items-center gap-2 p-1.5 rounded-2xl sm:rounded-full bg-white border border-[#171513]/[0.12] shadow-[0_12px_36px_rgba(18,15,11,0.08)] transition-all focus-within:border-[#ff6b3d] focus-within:ring-2 focus-within:ring-[#ff6b3d]/20">
              <div className="flex items-center gap-2.5 px-3.5 py-2 w-full text-left">
                <FileText className="h-5 w-5 text-[#8a8276] shrink-0" />
                <input
                  type="text"
                  value={deckInput}
                  onChange={(e) => setDeckInput(e.target.value)}
                  placeholder="Paste DocSend, Canva, Drive link or startup URL..."
                  className="w-full text-xs sm:text-sm text-[#171513] placeholder:text-[#8a8276] bg-transparent outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl sm:rounded-full bg-[#ff6b3d] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all shrink-0 cursor-pointer"
              >
                <span>Get Grilled Free</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-center gap-4 text-[12px] font-medium text-[#8a8276]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#107e3e]" />
                100% Free 1st Deck Roast
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#107e3e]" />
                No Credit Card Required
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#107e3e]" />
                Full NDA Protection
              </span>
            </div>
          </form>

          {/* Trust rail with authentic program marks */}
          <div className="mt-12 sm:mt-16 w-full pt-8 border-t border-[#171513]/[0.06]">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a8276]">
              Trained on Partner Rejection Criteria From Top Accelerators & Funds
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-6 sm:gap-10 opacity-75 grayscale hover:grayscale-0 transition-all duration-300">
              {TRUSTED_VENTURE_NAMES.map((fund) => (
                <div key={fund.id} className="flex items-center gap-2">
                  <ProgramMark
                    program={{ id: fund.id, name: fund.name, slug: fund.slug }}
                    size={28}
                  />
                  <span className="text-xs font-semibold text-[#645d54]">
                    {fund.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
