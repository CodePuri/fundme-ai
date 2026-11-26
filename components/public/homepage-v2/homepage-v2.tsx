"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { UserButton, useUser } from "@clerk/nextjs";
import {
  ShieldCheck,
  ArrowRight,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { initPostHog, trackPostHogEvent } from "@/lib/analytics/posthog";
import type { OfficialOpportunity } from "@/lib/opportunities/inventory";
import { EMIL_SPRINGS } from "./motion-primitives";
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

export interface HomepageV2Props {
  initialCatalog?: OfficialOpportunity[];
}

const FAQS = [
  {
    q: "How does the Free Pitch Deck Roast work?",
    a: "Upload your PDF pitch deck or paste your startup URL. Our ingestion pipeline extracts every slide and evaluates your positioning against real venture partner criteria, flagging your top blind spots and scoring partner readiness (0–100) in seconds with 100% confidentiality.",
  },
  {
    q: "What is included in the Pro Launch Pack (₹3,000 / $35)?",
    a: "You get a complete slide-by-slide teardown and narrative rewrite plan, matched active grants, accelerators, seed VCs, and $150k+ startup perks, plus 15 curated submissions with verifiable proof dockets.",
  },
  {
    q: "How does the 100% money-back guarantee work?",
    a: "If our concierge does not submit your startup to every agreed destination with verifiable proof dockets within 48 hours, 100% of the unsubmitted filing fee is refunded immediately with no questions asked.",
  },
  {
    q: "Is my pitch deck confidential?",
    a: "100%. We never train public AI models on your pitch deck or startup IP. Every submission is strictly scoped to your authenticated workspace.",
  },
  {
    q: "Do the 15 submission credits expire?",
    a: "Never. Credits are non-expiring. You can submit to 3 seed funds this week, iterate on partner feedback, and save the rest for when top accelerator batch applications open.",
  },
];

export function HomepageV2({ initialCatalog = [] }: HomepageV2Props) {
  const { isLoaded: clerkLoaded, isSignedIn } = useUser();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [currency, setCurrency] = useState<"inr" | "usd">("inr");
  const [isFreeFilingOpen, setIsFreeFilingOpen] = useState(false);
  const [initialDeckInput, setInitialDeckInput] = useState<string>("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const liveCatalogCount = initialCatalog.length;

  useEffect(() => {
    initPostHog();
    trackPostHogEvent("assessment_started", { source: "hero" });
  }, []);

  const navItems = [
    { href: "#roast", label: "The Roast" },
    { href: "#funding-pillars", label: "Grants & Funds" },
    { href: "#winning-vault", label: "Winning Vault" },
    { href: "#pricing", label: `Pricing (${currency === "inr" ? "₹3,000" : "$35"})` },
  ];

  return (
    <div data-theme="public" className="min-h-screen bg-[#fcfaf7] text-[#171513] selection:bg-[#ff6b3d]/20 selection:text-[#171513]">
      {/* Streamlined, high-status header with zero clutter */}
      <header className="sticky top-0 z-40 w-full border-b border-[#171513]/[0.08] bg-[#fcfaf7]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-h-11 items-center gap-2 shrink-0"
          >
            <BrandLockup size="sm" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-xs font-bold text-[#5f584f]">
            <a href="#roast" className="hover:text-[#ff6b3d] transition-colors">
              The Roast
            </a>
            <a href="#funding-pillars" className="hover:text-[#171513] transition-colors">
              Grants &amp; Funds
            </a>
            <a href="#winning-vault" className="hover:text-[#171513] transition-colors">
              Winning Vault
            </a>
            <a href="#pricing" className="hover:text-[#171513] transition-colors">
              Pricing ({currency === "inr" ? "₹3,000" : "$35"})
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Currency Selector Pill */}
            <div className="relative hidden sm:inline-flex items-center rounded-xl bg-white p-0.5 border border-[#171513]/[0.1] shadow-2xs">
              <button
                type="button"
                onClick={() => {
                  setCurrency("inr");
                  toast("Currency set to Indian Rupee (₹ INR)", { id: "header-currency-toggle" });
                }}
                className={`relative z-10 min-h-9 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  currency === "inr" ? "text-white" : "text-[#5f584f] hover:text-[#171513]"
                }`}
              >
                ₹ INR
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrency("usd");
                  toast("Currency set to US Dollars ($ USD)", { id: "header-currency-toggle" });
                }}
                className={`relative z-10 min-h-9 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  currency === "usd" ? "text-white" : "text-[#5f584f] hover:text-[#171513]"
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

            {/* Auth State Controls */}
            <div className="hidden sm:flex items-center gap-2">
              {!clerkLoaded ? (
                <span className="h-9 w-16 rounded-xl bg-[#171513]/[0.06] animate-pulse" aria-hidden="true" />
              ) : isSignedIn ? (
                <>
                  <Link
                    href="/app/matches"
                    className="inline-flex min-h-11 items-center rounded-xl border border-[#171513]/[0.12] bg-white px-3.5 text-xs font-bold text-[#171513] hover:border-[#ff6b3d]/50 transition-colors"
                  >
                    Dashboard
                  </Link>
                  <UserButton />
                </>
              ) : (
                <Link
                  href="/sign-in"
                  className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-[#5f584f] hover:text-[#171513] transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsFreeFilingOpen(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#ff6b3d] px-3 sm:px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <span className="hidden sm:inline">Roast My Deck Free</span>
              <span className="sm:hidden">Roast Deck</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="homepage-mobile-nav"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[#171513]/[0.12] bg-white text-[#171513] hover:bg-[#fcfaf7] transition-colors md:hidden cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <nav
            id="homepage-mobile-nav"
            aria-label="Mobile navigation"
            className="border-t border-[#171513]/[0.08] bg-[#fcfaf7] px-4 py-4 md:hidden"
          >
            <div className="flex flex-col gap-1.5">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-11 items-center justify-between rounded-xl px-3 text-sm font-bold text-[#171513] hover:bg-white transition-colors"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="h-4 w-4 text-[#ff6b3d]" />
                </a>
              ))}

              <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#171513]/[0.08] pt-3">
                <div className="inline-flex items-center rounded-xl bg-white p-0.5 border border-[#171513]/[0.1]">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrency("inr");
                      toast("Currency set to Indian Rupee (₹ INR)", { id: "header-currency-toggle" });
                    }}
                    className={`min-h-10 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      currency === "inr" ? "bg-[#171513] text-white" : "text-[#5f584f]"
                    }`}
                  >
                    ₹ INR
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrency("usd");
                      toast("Currency set to US Dollars ($ USD)", { id: "header-currency-toggle" });
                    }}
                    className={`min-h-10 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      currency === "usd" ? "bg-[#171513] text-white" : "text-[#5f584f]"
                    }`}
                  >
                    $ USD
                  </button>
                </div>

                {isSignedIn ? (
                  <div className="flex items-center gap-2">
                    <Link
                      href="/app/matches"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-11 items-center rounded-xl bg-[#171513] px-4 text-xs font-bold text-white"
                    >
                      Dashboard
                    </Link>
                    <UserButton />
                  </div>
                ) : (
                  <Link
                    href="/sign-in"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-11 items-center rounded-xl border border-[#171513]/[0.15] bg-white px-4 text-xs font-bold text-[#171513]"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </nav>
        )}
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

      {/* The Funding Matching Engine (Grants, Accelerators, VCs, Peer Networks, Perks) */}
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
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#171513] tracking-tight">
              Everything You Need to Know
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              const panelId = `faq-panel-${idx}`;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-[#171513]/[0.08] overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex min-h-11 w-full items-center justify-between gap-4 p-5 text-left text-sm sm:text-base font-bold text-[#171513] hover:text-[#ff6b3d] transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#645d54] transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#ff6b3d]" : ""
                      }`}
                    />
                  </button>
                  <div
                    id={panelId}
                    aria-hidden={!isOpen}
                    className="grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                    style={{
                      gridTemplateRows: isOpen ? "1fr" : "0fr",
                      opacity: isOpen ? 1 : 0,
                    }}
                  >
                    <div className="overflow-hidden">
                      <div className="px-5 pb-5 text-xs sm:text-sm text-[#5f584f] leading-relaxed border-t border-[#171513]/[0.05] pt-3">
                        {faq.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Impeccable High-Contrast Dark Footer with Mobile Sticky Bar Clearance */}
      <footer className="bg-[#171513] text-[#fcfaf7] py-16 border-t border-[#171513]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-24 sm:pb-0">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-12 border-b border-white/[0.1]">
            <div className="md:col-span-5 space-y-3">
              <div className="bg-white inline-block p-2 rounded-xl">
                <BrandLockup size="sm" />
              </div>
              <p className="text-xs text-[#fcfaf7]/[0.75] leading-relaxed max-w-sm">
                The high-conviction fundraising submission concierge. We get founders into top accelerators, directories, VCs, and grants with verifiable proof and an ironclad money-back guarantee.
                {liveCatalogCount > 0 ? ` (${liveCatalogCount} verified funding portals tracked.)` : ""}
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
              <ul className="space-y-2 text-xs text-[#fcfaf7]/[0.75]">
                <li><a href="#roast" className="hover:text-white transition-colors">The Pitch Deck Roast</a></li>
                <li><a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a></li>
                <li><a href="#investors" className="hover:text-white transition-colors">Investor Network</a></li>
                <li><a href="#pricing" className="hover:text-white transition-colors">Pricing ({currency === "inr" ? "₹3,000" : "$35"})</a></li>
                <li><a href="#faq" className="hover:text-white transition-colors">FAQ</a></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Legal &amp; SLA
              </span>
              <ul className="space-y-2 text-xs text-[#fcfaf7]/[0.75]">
                <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link href="/refunds" className="hover:text-white transition-colors">Refund Policy &amp; SLA</Link></li>
                <li><Link href="/contact" className="hover:text-white transition-colors">Contact &amp; Support</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Try 1st Filing Free
              </span>
              <p className="text-xs text-[#fcfaf7]/[0.75]">
                Submit your first verified program filing with zero credit card required.
              </p>
              <button
                type="button"
                onClick={() => setIsFreeFilingOpen(true)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#e85b2e] transition-all w-full text-center cursor-pointer"
              >
                <span>Start Free Assessment &amp; Filing</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#fcfaf7]/[0.6]">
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
          <span className="block text-[10px] text-[#34c77b] font-semibold">100% Money-Back SLA</span>
        </div>
        <button
          type="button"
          onClick={() => setIsFreeFilingOpen(true)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#ff6b3d] px-3.5 py-2 text-xs font-bold text-white shadow-sm active:scale-[0.98] transition-all cursor-pointer"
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
