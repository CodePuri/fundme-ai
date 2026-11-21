"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { SPRINGS, EMIL_SPRINGS } from "./motion-primitives";
import { HeroSection } from "./hero-section";
import { HeroFloatingCards } from "./hero-floating-cards";
import { InteractiveHeroSimulator } from "./interactive-hero-simulator";
import { DirectoryMatrixPicker } from "./directory-matrix-picker";
import { VentureSyndicateMatcher } from "./venture-syndicate-matcher";
import { VerifiedProofShowcase } from "./verified-proof-showcase";
import { IpSecurityCard } from "./ip-security-card";
import { ValueComparisonScoreboard } from "./value-comparison-scoreboard";
import { PricingPackCard } from "./pricing-pack-card";
import { FreeFilingModal } from "./free-filing-modal";

export {
  HeroSection,
  HeroFloatingCards,
  InteractiveHeroSimulator,
  DirectoryMatrixPicker,
  VentureSyndicateMatcher,
  VerifiedProofShowcase,
  IpSecurityCard,
  ValueComparisonScoreboard,
  PricingPackCard,
  FreeFilingModal,
};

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
              Verified Concierge Submissions
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-[#645d54]">
            <a href="#matrix" className="hover:text-[#171513] transition-colors">
              4 Pillars
            </a>
            <a href="#syndicate" className="hover:text-[#171513] transition-colors">
              Venture Syndicate
            </a>
            <a href="#proof" className="hover:text-[#171513] transition-colors">
              Verified Proof
            </a>
            <a href="#security" className="hover:text-[#171513] transition-colors">
              IP Security
            </a>
            <a href="#scoreboard" className="hover:text-[#171513] transition-colors">
              Scoreboard
            </a>
            <a href="#pricing" className="hover:text-[#171513] transition-colors">
              Pricing ({currency === "inr" ? "₹3,000" : "$35"})
            </a>
            <a href="#faq" className="hover:text-[#171513] transition-colors">
              FAQ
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

      {/* Hero Section with Floating Accelerator Cards (features Live Concierge Activity ticker: packet filed) */}
      <div id="hero">
        <HeroSection
          currency={currency}
          onClaimFreeFiling={() => setIsFreeFilingOpen(true)}
        />
      </div>

      {/* 4-Category Matrix Picker */}
      <div id="matrix">
        <DirectoryMatrixPicker />
      </div>

      {/* Venture Syndicate & Readiness Matcher */}
      <div id="syndicate">
        <VentureSyndicateMatcher
          currency={currency}
          onClaimFreeFiling={() => setIsFreeFilingOpen(true)}
        />
      </div>

      {/* Verified Delivery Proof Showcase */}
      <div id="proof">
        <VerifiedProofShowcase />
      </div>

      {/* Enterprise IP & Trade Secret Security */}
      <div id="security">
        <IpSecurityCard onClaimFreeFiling={() => setIsFreeFilingOpen(true)} />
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
                <li><a href="#hero" className="hover:text-white transition-colors">Overview</a></li>
                <li><a href="#matrix" className="hover:text-white transition-colors">4 Pillars</a></li>
                <li><a href="#proof" className="hover:text-white transition-colors">Verified Proof</a></li>
                <li><a href="#scoreboard" className="hover:text-white transition-colors">Scoreboard</a></li>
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
                Submit your first verified program filing with zero credit card required.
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
