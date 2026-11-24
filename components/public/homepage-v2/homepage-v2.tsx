"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { initPostHog, trackPostHogEvent } from "@/lib/analytics/posthog";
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
import { DeckRoasterWidget } from "./deck-roaster-widget";
import { RoastSolutionSteps } from "./roast-solution-steps";
import { FounderTestimonials } from "./founder-testimonials";
import { ApplicationTrackerPreview } from "./application-tracker-preview";
import { FundingPillarsMatcher } from "./funding-pillars-matcher";
import { WinningApplicationsVault } from "./winning-applications-vault";
import { SubmitatorEngine } from "./submitator-engine";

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
  DeckRoasterWidget,
  RoastSolutionSteps,
  FounderTestimonials,
  ApplicationTrackerPreview,
  FundingPillarsMatcher,
  WinningApplicationsVault,
  SubmitatorEngine,
};

const FAQS = [
  {
    q: "How does the Free Pitch Deck Roast work?",
    a: "Paste your DocSend, Canva, or pitch deck link. Our system evaluates it against 1,000+ real venture partner rejection memos, flags your top 3 fatal blindspots, and scores your partner readiness (0–100) in 60 seconds with 100% confidentiality.",
  },
  {
    q: "What is included in the Pro Launch Pack (₹3,000 / $35)?",
    a: "You get a complete slide-by-slide teardown and narrative rewrite plan, an internal Partner Memo simulation showing what the investment committee will argue behind closed doors, and 15 curated submissions to active seed funds and accelerators.",
  },
  {
    q: "How does the 100% money-back guarantee work?",
    a: "If our teardown doesn't uncover at least 3 critical, actionable blind spots in your deck narrative that you can fix immediately, you receive an immediate, no-questions-asked 100% full refund.",
  },
  {
    q: "Is my pitch deck confidential?",
    a: "100%. We never train public AI models on your pitch deck or startup IP. Every submission is protected under our bilateral mutual NDA terms.",
  },
  {
    q: "Do the 15 submission credits expire?",
    a: "Never. Credits are non-expiring. You can submit to 3 seed funds this week, iterate on partner feedback, and save the rest for when top accelerator batch applications open.",
  },
];

export function HomepageV2() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [currency, setCurrency] = useState<"inr" | "usd">("inr");
  const [isFreeFilingOpen, setIsFreeFilingOpen] = useState(false);
  const [initialDeckInput, setInitialDeckInput] = useState<string>("");

  useEffect(() => {
    initPostHog();
    trackPostHogEvent("assessment_started", { source: "hero" });
  }, []);

  return (
    <div className="min-h-screen bg-[#fcfaf7] text-[#171513] selection:bg-[#ff6b3d]/20 selection:text-[#171513]">
      {/* Streamlined, high-status header with zero clutter */}
      <header className="sticky top-0 z-40 w-full border-b border-[#171513]/[0.08] bg-[#fcfaf7]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/v2" className="flex items-center gap-2">
            <BrandLockup size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-bold text-[#645d54]">
            <a href="#roast" className="hover:text-[#ff6b3d] transition-colors">
              The Roast
            </a>
            <a href="#funding-pillars" className="hover:text-[#171513] transition-colors">
              Grants & Funds
            </a>
            <a href="#winning-vault" className="hover:text-[#171513] transition-colors">
              Winning Vault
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
                onClick={() => {
                  setCurrency("inr");
                  toast("Currency set to Indian Rupee (₹ INR)");
                }}
                className={`relative z-10 px-2 py-1 text-[11px] font-bold transition-colors ${
                  currency === "inr" ? "text-white" : "text-[#645d54] hover:text-[#171513]"
                }`}
              >
                ₹ INR
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrency("usd");
                  toast("Currency set to US Dollars ($ USD)");
                }}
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
              <span>Roast My Deck Free</span>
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
          onStartInlineRoast={(input) => setInitialDeckInput(input)}
        />
      </div>

      {/* Interactive Pitch Deck Roaster (VC Boom Elevation) */}
      <div id="roast">
        <DeckRoasterWidget
          onClaimFreeFiling={() => setIsFreeFilingOpen(true)}
          prefilledInput={initialDeckInput}
        />
      </div>

      {/* 3-Step Solution Framework: From Pitch Deck Ghosting to Term Sheets */}
      <div id="how-it-works">
        <RoastSolutionSteps
          onClaimFreeFiling={() => setIsFreeFilingOpen(true)}
        />
      </div>

      {/* The 4-Pillar Funding Matching Engine (Grants, Accelerators, VCs, Peer Networks) */}
      <div id="funding-pillars">
        <FundingPillarsMatcher
          currency={currency}
          onClaimFreeFiling={() => setIsFreeFilingOpen(true)}
        />
      </div>

      {/* The Winning Applications Resource Vault (Real YC & Grant Answers) */}
      <div id="winning-vault">
        <WinningApplicationsVault
          onClaimFreeFiling={() => setIsFreeFilingOpen(true)}
        />
      </div>

      {/* Turnkey Directory & Accelerator Submissions (Submitator Engine with 100% Guarantee) */}
      <div id="directory-engine">
        <SubmitatorEngine
          currency={currency}
          onClaimFreeFiling={() => setIsFreeFilingOpen(true)}
        />
      </div>

      {/* Active Investor Network with Verified Vector SVGs */}
      <div id="investors">
        <VentureSyndicateMatcher
          currency={currency}
          onClaimFreeFiling={() => setIsFreeFilingOpen(true)}
        />
      </div>

      {/* Founder Wall of Conviction & Verified Raises */}
      <div id="testimonials">
        <FounderTestimonials
          currency={currency}
          onClaimFreeFiling={() => setIsFreeFilingOpen(true)}
        />
      </div>

      {/* Central Unified Application & Reply Tracker */}
      <div id="tracker">
        <ApplicationTrackerPreview />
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
                <li><a href="#roast" className="hover:text-white transition-colors">The Pitch Deck Roast</a></li>
                <li><a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a></li>
                <li><a href="#investors" className="hover:text-white transition-colors">Investor Network</a></li>
                <li><a href="#pricing" className="hover:text-white transition-colors">Pricing ({currency === "inr" ? "₹3,000" : "$35"})</a></li>
                <li><a href="#faq" className="hover:text-white transition-colors">FAQ</a></li>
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
