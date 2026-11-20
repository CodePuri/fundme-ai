"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  ExternalLink,
  ChevronDown,
  Layers,
  Award,
  TrendingUp,
  Landmark,
  Zap,
  Lock,
} from "lucide-react";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { SPRINGS, EMIL_SPRINGS } from "./motion-primitives";
import { InteractiveHeroSimulator } from "./interactive-hero-simulator";
import { DirectoryMatrixPicker } from "./directory-matrix-picker";
import { VerifiedProofShowcase } from "./verified-proof-showcase";
import { ValueComparisonScoreboard } from "./value-comparison-scoreboard";
import { PricingPackCard } from "./pricing-pack-card";
import { FreeFilingModal } from "./free-filing-modal";

export {
  InteractiveHeroSimulator,
  DirectoryMatrixPicker,
  VerifiedProofShowcase,
  ValueComparisonScoreboard,
  PricingPackCard,
  FreeFilingModal,
};

const PROGRAM_LOGOS = [
  { name: "Y Combinator", mark: "YC", sub: "Silicon Valley" },
  { name: "Techstars", mark: "TS", sub: "Worldwide" },
  { name: "500 Global", mark: "500", sub: "San Francisco" },
  { name: "Product Hunt", mark: "PH", sub: "Maker Launch" },
  { name: "Blume Ventures", mark: "BV", sub: "Pre-Seed / Seed" },
  { name: "Peak XV Surge", mark: "XV", sub: "Early Stage" },
  { name: "BetaList", mark: "BL", sub: "Beta Cohort" },
  { name: "Startup India", mark: "SI", sub: "DPIIT Seed Fund" },
];

const FAQS = [
  {
    q: "How does the 100% money-back guarantee work?",
    a: "If an agreed destination (accelerator, directory, VC fund, or grant) is not filed with verifiable proof (portal confirmation screenshot, docket ID, or direct receipt) within the agreed SLA, you receive an immediate pro-rata refund of ₹200 per unsubmitted entry, or a 100% full refund within 7 business days.",
  },
  {
    q: "Do the 15 submission credits expire?",
    a: "Never. Credits are non-expiring. You can submit to 4 directories this week to build initial backlinks, then use 5 accelerator credits next month when batch applications open, and save the rest for grant cycles.",
  },
  {
    q: "How is FundMe different from Submitator?",
    a: "Submitator only blasts general directories using automated form scripts. FundMe covers 4 critical fundraising pillars: startup directories, top accelerators (like YC and Techstars), active institutional seed VCs, and government grants—with tailored answers and human concierge review.",
  },
  {
    q: "How is FundMe different from VC Boom?",
    a: "VC Boom charges $297–$697 (~₹25,000–₹58,000) for an AI deck grade and an email list that you must email manually. FundMe costs ₹3,000 (~$35, less than 15% the price) and our concierge directly executes verified submissions into real portals with receipts.",
  },
  {
    q: "What is included in the 1st free filing?",
    a: "Your first complete submission—including tailored answer generation, concierge review, and verified receipt—is 100% free with zero payment required, so you can inspect our execution quality before purchasing the pack.",
  },
];

export function HomepageV2() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [currency, setCurrency] = useState<"inr" | "usd">("inr");
  const [isFreeFilingOpen, setIsFreeFilingOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#fcfaf7] text-[#171513] selection:bg-[#ff6b3d]/20 selection:text-[#171513]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[#171513]/[0.08] bg-[#fcfaf7]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/v2" className="flex items-center gap-2">
              <BrandLockup size="sm" />
            </Link>
            <span className="hidden sm:inline-flex items-center rounded-full bg-[#faf5ee] px-2.5 py-0.5 text-[10px] font-bold text-[#b15d37] border border-[#b15d37]/[0.15]">
              v2.0 Impeccable Motion
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-[#645d54]">
            <a href="#simulator" className="hover:text-[#171513] transition-colors">
              VC Readiness
            </a>
            <a href="#matrix" className="hover:text-[#171513] transition-colors">
              4 Pillars
            </a>
            <a href="#proof" className="hover:text-[#171513] transition-colors">
              Verified Proof
            </a>
            <a href="#scoreboard" className="hover:text-[#171513] transition-colors">
              Scoreboard
            </a>
            <a href="#pricing" className="hover:text-[#171513] transition-colors">
              Pricing ({currency === "inr" ? "₹3,000" : "$35"})
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {/* Currency Selector Pill */}
            <div className="relative inline-flex items-center rounded-xl bg-white p-0.5 border border-[#171513]/[0.1] shadow-2xs">
              <button
                type="button"
                onClick={() => setCurrency("inr")}
                className={`relative z-10 px-2 py-1 text-[11px] font-bold transition-colors ${
                  currency === "inr" ? "text-white" : "text-[#645d54] hover:text-[#171513]"
                }`}
              >
                ₹ INR
              </button>
              <button
                type="button"
                onClick={() => setCurrency("usd")}
                className={`relative z-10 px-2 py-1 text-[11px] font-bold transition-colors ${
                  currency === "usd" ? "text-white" : "text-[#645d54] hover:text-[#171513]"
                }`}
              >
                $ USD
              </button>
              <motion.div
                layout
                className="absolute top-0.5 bottom-0.5 rounded-lg bg-[#171513] shadow-xs"
                style={{
                  left: currency === "inr" ? "2px" : "calc(50% + 1px)",
                  width: "calc(50% - 3px)",
                }}
                transition={EMIL_SPRINGS.pillSnap}
              />
            </div>

            <Link
              href="/sign-in"
              className="text-xs font-semibold text-[#645d54] hover:text-[#171513] transition-colors hidden sm:inline-block"
            >
              Sign In
            </Link>
            <button
              type="button"
              onClick={() => setIsFreeFilingOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff6b3d] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>1st Filing Free</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="simulator" className="relative pt-12 pb-16 sm:pt-20 sm:pb-24 overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-10">
            {/* Live Activity Ticker */}
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#171513] border border-[#171513]/[0.08] shadow-2xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#107e3e] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#107e3e]" />
              </span>
              <span className="text-[#107e3e] font-bold">Live Concierge Activity:</span>
              <span className="text-[#645d54]">SaaS AI packet filed to YC W27 (Bangalore) • 38m ago</span>
            </div>

            {/* Eyebrow */}
            <div className="block mb-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#faf5ee] px-3.5 py-1 text-xs font-semibold text-[#b15d37] border border-[#b15d37]/[0.15]">
                <span className="h-2 w-2 rounded-full bg-[#ff6b3d] animate-pulse" />
                <span>Anti-AI-Slop Fundraising Concierge</span>
                <span>•</span>
                <span className="text-[#107e3e]">100% Money-Back Guarantee</span>
              </div>
            </div>

            {/* Display Headline */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[#171513] leading-[1.05]">
              Get Your Startup Into 15 Elite Programs & Directories.
            </h1>

            {/* Subtitle with Editorial Accent */}
            <p className="mt-4 text-lg sm:text-xl text-[#645d54] leading-relaxed">
              Curate target portals across top accelerators, high-DA directories, seed VCs, and government grants.{" "}
              <span className="font-[family-name:var(--font-instrument)] italic text-[#171513] font-normal text-[1.25em]">
                Every single filing executed with verifiable portal receipts for {currency === "inr" ? "₹3,000" : "$35"}.
              </span>
            </p>

            {/* Key Value Badges */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-[#171513]">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 border border-[#171513]/[0.08] shadow-2xs">
                <Sparkles className="h-3.5 w-3.5 text-[#ff6b3d]" />
                15 Submissions for {currency === "inr" ? "₹3,000 (~$35)" : "$35 (~₹3,000)"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 border border-[#171513]/[0.08] shadow-2xs">
                <ShieldCheck className="h-3.5 w-3.5 text-[#107e3e]" />
                Non-Expiring Credits
              </span>
              <button
                type="button"
                onClick={() => setIsFreeFilingOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 border border-[#171513]/[0.08] shadow-2xs hover:border-[#ff6b3d] transition-colors cursor-pointer text-[#171513]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#ff6b3d]" />
                <span>1st Complete Filing 100% Free</span>
              </button>
            </div>
          </div>

          {/* Interactive Hero Widget (VC Boom-Style Simulator) */}
          <div className="max-w-4xl mx-auto">
            <InteractiveHeroSimulator />
          </div>
        </div>
      </section>

      {/* Program Brand Logos Rail */}
      <section className="border-y border-[#171513]/[0.06] bg-white py-6 overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8a8276] whitespace-nowrap">
              Curated Across 4 Pillars:
            </span>
            <div className="relative w-full sm:w-auto overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_10%,white_90%,transparent)]">
              <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar py-1">
                {PROGRAM_LOGOS.map((p) => (
                  <div
                    key={p.name}
                    className="flex shrink-0 items-center gap-2 rounded-lg bg-[#fcfaf7] px-3.5 py-1.5 border border-[#171513]/[0.06] text-xs hover:border-[#171513]/[0.2] transition-colors"
                  >
                    <span className="font-mono font-bold text-[10px] bg-[#171513] text-white px-1.5 py-0.5 rounded">
                      {p.mark}
                    </span>
                    <span className="font-bold text-[#171513]">{p.name}</span>
                    <span className="text-[10px] text-[#8a8276] hidden md:inline">{p.sub}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Submitator-Style 4-Category Matrix Picker */}
      <div id="matrix">
        <DirectoryMatrixPicker />
      </div>

      {/* Verified Delivery Proof Showcase */}
      <div id="proof">
        <VerifiedProofShowcase />
      </div>

      {/* Market Comparison Scoreboard */}
      <div id="scoreboard">
        <ValueComparisonScoreboard currency={currency} onCurrencyChange={setCurrency} />
      </div>

      {/* Pricing Pack Card */}
      <div id="pricing">
        <PricingPackCard
          currency={currency}
          onCurrencyChange={setCurrency}
          onClaimFreeFiling={() => setIsFreeFilingOpen(true)}
        />
      </div>

      {/* FAQ & Objections Section */}
      <section id="faq" className="py-16 sm:py-24 bg-[#fcfaf7] border-t border-[#171513]/[0.06]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="text-center mb-10">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b15d37] block mb-2">
              Frequently Asked Questions
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#171513] tracking-tight">
              Everything You Need to Know
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-[#171513]/[0.08] overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between p-5 text-left text-sm sm:text-base font-bold text-[#171513] hover:text-[#ff6b3d] transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#8a8276] transition-transform ${
                        isOpen ? "rotate-180 text-[#ff6b3d]" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={SPRINGS.snappy}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 text-xs sm:text-sm text-[#645d54] leading-relaxed border-t border-[#171513]/[0.05] pt-3">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Impeccable High-Contrast Dark Footer */}
      <footer className="bg-[#171513] text-[#fcfaf7] py-16 border-t border-[#171513]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-12 border-b border-white/[0.1]">
            <div className="md:col-span-5 space-y-3">
              <div className="bg-white inline-block p-2 rounded-xl">
                <BrandLockup size="sm" />
              </div>
              <p className="text-xs text-[#fcfaf7]/[0.7] leading-relaxed max-w-sm">
                The high-conviction fundraising submission concierge. We get founders into top accelerators, directories, VCs, and grants with verifiable proof and an ironclad money-back guarantee.
              </p>
              <div className="flex items-center gap-2 text-xs text-[#ff6b3d] font-semibold pt-1">
                <ShieldCheck className="h-4 w-4" />
                <span>100% Money-Back SLA Contract</span>
              </div>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Navigation
              </span>
              <ul className="space-y-2 text-xs text-[#fcfaf7]/[0.7]">
                <li><a href="#simulator" className="hover:text-white transition-colors">VC Readiness</a></li>
                <li><a href="#matrix" className="hover:text-white transition-colors">4 Pillars</a></li>
                <li><a href="#proof" className="hover:text-white transition-colors">Verified Proof</a></li>
                <li><a href="#pricing" className="hover:text-white transition-colors">Pricing ({currency === "inr" ? "₹3,000" : "$35"})</a></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Legal & SLA
              </span>
              <ul className="space-y-2 text-xs text-[#fcfaf7]/[0.7]">
                <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link href="/refunds" className="hover:text-white transition-colors">Refund Policy & SLA</Link></li>
                <li><Link href="/contact" className="hover:text-white transition-colors">Contact & Support</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Try 1st Filing Free
              </span>
              <p className="text-xs text-[#fcfaf7]/[0.7]">
                Run our deterministic analysis and submit your first verified program filing at ₹0.
              </p>
              <button
                type="button"
                onClick={() => setIsFreeFilingOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#e85b2e] transition-all w-full text-center cursor-pointer"
              >
                <span>Start Free Assessment & Filing</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#fcfaf7]/[0.5]">
            <p>© {new Date().getFullYear()} FundMe Technologies (tryfundme.in). All rights reserved.</p>
            <div className="flex items-center gap-4">
              <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
              <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
              <Link href="/refunds" className="hover:text-white transition-colors">Refund SLA</Link>
              <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Mobile Bottom Conversion Bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#171513]/95 backdrop-blur-md p-3.5 border-t border-white/[0.1] shadow-2xl flex items-center justify-between">
        <div>
          <span className="block text-xs font-bold text-white">15 Filings for {currency === "inr" ? "₹3,000" : "$35"}</span>
          <span className="block text-[10px] text-[#107e3e] font-semibold">100% Money-Back SLA</span>
        </div>
        <button
          type="button"
          onClick={() => setIsFreeFilingOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff6b3d] px-3.5 py-2 text-xs font-bold text-white shadow-sm active:scale-[0.98] transition-all cursor-pointer"
        >
          <span>Claim Free Filing</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Zero-Friction 1st Filing Free Modal */}
      <FreeFilingModal
        isOpen={isFreeFilingOpen}
        onClose={() => setIsFreeFilingOpen(false)}
      />
    </div>
  );
}
