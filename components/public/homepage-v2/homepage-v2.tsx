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
import { DeckRoasterWidget } from "./deck-roaster-widget";
import { FundingPillarsMatcher } from "./funding-pillars-matcher";
import { WinningApplicationsVault } from "./winning-applications-vault";
import { SubmitatorEngine } from "./submitator-engine";
import { PricingPackCard } from "./pricing-pack-card";
import { FreeFilingModal } from "./free-filing-modal";
import { InvestorMatchModal } from "./investor-match-modal";
import { SYNDICATE_FUNDS, type SyndicateFund } from "./venture-syndicate-data";

export {
  HeroSection,
  HeroFloatingCards,
  DeckRoasterWidget,
  FundingPillarsMatcher,
  WinningApplicationsVault,
  SubmitatorEngine,
  PricingPackCard,
  FreeFilingModal,
  InvestorMatchModal,
};

export interface HomepageV2Props {
  initialCatalog?: OfficialOpportunity[];
}

const FAQS = [
  {
    q: "How does the Free Pitch Deck Roast work?",
    a: "Attach your PDF pitch deck or paste your startup URL. Our ingestion pipeline extracts every slide and evaluates your positioning against institutional partner criteria, surfacing blind spots and readiness score (0–100) in seconds with strict workspace privacy.",
  },
  {
    q: "What is included in the Pro Launch Pack (₹3,000 / $35)?",
    a: "You get a complete slide-by-slide teardown and narrative rewrite plan, matched active grants, accelerators, seed VCs, and startup perks, plus 15 curated concierge submissions with verifiable proof dockets.",
  },
  {
    q: "How does the 100% money-back guarantee work?",
    a: "If our concierge does not submit your startup to every agreed destination with verifiable proof dockets within 48 hours, 100% of the unsubmitted filing fee is refunded immediately.",
  },
  {
    q: "Is my pitch deck kept confidential?",
    a: "Yes. We never train public AI models on your pitch deck or startup materials. Every upload and generated dossier stays strictly scoped to your workspace.",
  },
  {
    q: "Do the 15 submission credits expire?",
    a: "Never. Credits are non-expiring. You can submit to 3 seed funds this week, iterate on feedback, and save the rest for upcoming accelerator batches.",
  },
];

export function HomepageV2({ initialCatalog = [] }: HomepageV2Props) {
  const { isLoaded: clerkLoaded, isSignedIn } = useUser();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [currency, setCurrency] = useState<"inr" | "usd">("inr");
  const [isFreeFilingOpen, setIsFreeFilingOpen] = useState(false);
  const [freeFilingTarget, setFreeFilingTarget] = useState<string>("pre-seed");
  const [initialDeckInput, setInitialDeckInput] = useState<string>("");
  const [initialDeckFile, setInitialDeckFile] = useState<File | null>(null);
  const [roastNonce, setRoastNonce] = useState<number>(0);
  const [selectedFundModal, setSelectedFundModal] = useState<SyndicateFund | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const liveCatalogCount = initialCatalog.length;

  useEffect(() => {
    initPostHog();
    trackPostHogEvent("assessment_started", { source: "hero" });
  }, []);

  const openFreeFiling = (target = "pre-seed") => {
    setFreeFilingTarget(target);
    setIsFreeFilingOpen(true);
  };

  const navItems = [
    { href: "#roast", label: "The Roast" },
    { href: "#funding-pillars", label: "Grants & Funds" },
    { href: "#winning-vault", label: "Winning Vault" },
    { href: "#pricing", label: `Pricing (${currency === "inr" ? "₹3,000" : "$35"})` },
  ];

  const handleSelectOpportunity = (opp: { id: string; name: string; slug?: string }) => {
    const matchedFund = SYNDICATE_FUNDS.find(
      (fund) =>
        fund.id === opp.id ||
        opp.name.toLowerCase().includes(fund.name.toLowerCase()) ||
        fund.name.toLowerCase().includes(opp.name.toLowerCase()),
    );
    if (matchedFund) {
      setSelectedFundModal(matchedFund);
      return;
    }
    openFreeFiling(opp.name);
  };

  return (
    <div data-theme="public" className="min-h-screen bg-[#eee3d6] text-[#171513]">
      {/* Restored Streamlined Header */}
      <header className="sticky top-0 z-50 w-full border-b border-[#e7ddd0] bg-[#f6f1ea]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-3 px-4 sm:px-6 xl:px-8">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-h-11 items-center gap-2 shrink-0"
          >
            <BrandLockup size="sm" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-[13.5px] font-semibold text-[#5f584f]">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#171513] transition-colors"
              >
                {item.label}
              </a>
            ))}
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
                    className="inline-flex min-h-11 items-center rounded-full border border-[#171513]/[0.14] bg-white px-4 text-xs font-semibold text-[#171513] hover:border-[#bd4e28]/50 transition-colors"
                  >
                    Dashboard
                  </Link>
                  <UserButton />
                </>
              ) : (
                <Link
                  href="/sign-in"
                  className="inline-flex min-h-11 items-center px-2.5 text-[13.5px] font-semibold text-[#5f584f] hover:text-[#171513] transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>

            <button
              type="button"
              onClick={() => openFreeFiling()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#bd4e28] hover:bg-[#a64122] active:scale-[0.97] px-4 py-2 text-xs font-semibold text-white transition-[background-color,transform] cursor-pointer shrink-0"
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
            className="border-t border-[#e7ddd0] bg-[#f6f1ea] px-4 py-4 md:hidden"
          >
            <div className="flex flex-col gap-1.5">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-11 items-center justify-between rounded-xl px-3 text-sm font-semibold text-[#171513] hover:bg-white transition-colors"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="h-4 w-4 text-[#bd4e28]" />
                </a>
              ))}

              <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#e7ddd0] pt-3">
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
                      className="inline-flex min-h-11 items-center rounded-full bg-[#171513] px-4 text-xs font-semibold text-white"
                    >
                      Dashboard
                    </Link>
                    <UserButton />
                  </div>
                ) : (
                  <Link
                    href="/sign-in"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-11 items-center rounded-full border border-[#171513]/[0.15] bg-white px-4 text-xs font-semibold text-[#171513]"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      {/* Main Warm Parchment Surface with Original Signature Bottom Lift */}
      <main className="relative z-10 rounded-b-[28px] sm:rounded-b-[40px] bg-[#f6f1ea] shadow-[0_24px_60px_rgba(18,15,11,0.08)] overflow-hidden">
        {/* Band 1: Restored Floating Cards Hero + Warm Sand Marquee + Outcome Stats Strip */}
        <div id="hero">
          <HeroSection
            currency={currency}
            liveCatalogCount={liveCatalogCount}
            onClaimFreeFiling={() => openFreeFiling()}
            onStartInlineRoast={(input, file) => {
              setInitialDeckInput(input);
              setInitialDeckFile(file ?? null);
              setRoastNonce((n) => n + 1);
            }}
          />
        </div>

        {/* Band 2: Interactive Pitch Deck Roast & Before/After Rewrite Diff */}
        <div id="roast">
          <DeckRoasterWidget
            onClaimFreeFiling={() => openFreeFiling()}
            prefilledInput={initialDeckInput}
            prefilledFile={initialDeckFile}
            prefilledNonce={roastNonce}
            liveCatalogCount={liveCatalogCount}
          />
        </div>

        {/* Band 3: Verified Grants, Accelerators, Seed VCs & Perks Matcher */}
        <div id="funding-pillars">
          <FundingPillarsMatcher
            currency={currency}
            onClaimFreeFiling={() => openFreeFiling()}
            onSelectOpportunity={handleSelectOpportunity}
          />
        </div>

        {/* Band 4: Winning Applications Vault & Live YC Benchmarker */}
        <div id="winning-vault">
          <WinningApplicationsVault
            onClaimFreeFiling={() => openFreeFiling()}
          />
        </div>

        {/* Band 5: Submitator Turnkey Concierge Engine */}
        <div id="directory-engine">
          <SubmitatorEngine
            currency={currency}
            onClaimFreeFiling={() => openFreeFiling()}
          />
        </div>

        {/* Band 6: Transparent ₹3,000 / $35 Pack Pricing */}
        <div id="pricing">
          <PricingPackCard
            currency={currency}
            onCurrencyChange={setCurrency}
            onClaimFreeFiling={() => openFreeFiling()}
          />
        </div>

        {/* Band 7: FAQ */}
        <section id="faq" className="py-16 sm:py-24 bg-[#f6f1ea]">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="text-center mb-10">
              <h2 className="text-3xl sm:text-[42px] font-bold text-[#171513] tracking-[-0.035em] leading-[1.08]">
                Everything you need to know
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
                      className="flex min-h-11 w-full items-center justify-between gap-4 p-5 text-left text-sm sm:text-base font-bold text-[#171513] hover:text-[#bd4e28] transition-colors cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#645d54] transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[#bd4e28]" : ""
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
                        <div className="px-5 pb-5 text-sm text-[#5f584f] leading-relaxed border-t border-[#171513]/[0.05] pt-3">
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
      </main>

      {/* Restored Original Warm Sand Architectural Close Footer (#eee3d6, overlap-proof flow) */}
      <footer className="relative overflow-hidden bg-[#eee3d6] text-[#171513] pt-16 sm:pt-20 pb-28 sm:pb-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 text-[20vw] font-bold leading-none tracking-[-0.04em] text-[#171513]/[0.045] select-none"
        >
          FUNDME
        </div>

        <div className="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6">
          {/* Editorial Close CTA */}
          <div className="flex flex-col items-center text-center pb-14 border-b border-[#d9cebf]">
            <h2 className="text-[clamp(2.5rem,5.4vw,4.4rem)] font-bold leading-[0.98] tracking-[-0.04em] text-[#171513]">
              One startup.
              <br />
              <span
                className="font-normal italic text-[#5f584f]"
                style={{ fontFamily: "var(--font-instrument)" }}
              >
                Many applications.
              </span>
            </h2>
            <p className="mt-5 max-w-[460px] text-base sm:text-[17px] leading-relaxed text-[#5f584f]">
              Test your pitch once, spot what partners reject, and file with verified dockets.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openFreeFiling()}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#bd4e28] hover:bg-[#a64122] active:scale-[0.97] px-7 py-3.5 text-sm font-semibold text-white transition-[background-color,transform] cursor-pointer"
              >
                <span>Start Free Assessment &amp; Roast</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                href="/search"
                className="inline-flex min-h-11 items-center rounded-full border border-[#171513]/[0.15] bg-white/80 hover:bg-white px-6 py-3.5 text-sm font-semibold text-[#171513] transition-colors"
              >
                Browse Open Programs
              </Link>
            </div>
          </div>

          {/* Footer Links */}
          <div className="pt-12 grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#d9cebf]">
            <div className="md:col-span-5 space-y-3">
              <BrandLockup size="sm" />
              <p className="text-xs text-[#5f584f] leading-relaxed max-w-sm">
                Funding readiness diagnostics and verified concierge filings across grants, accelerators, seed VCs, and launch directories.
                {liveCatalogCount > 0 ? ` (${liveCatalogCount} official programs tracked.)` : ""}
              </p>
              <div className="flex items-center gap-2 text-xs text-[#bd4e28] font-semibold pt-1">
                <ShieldCheck className="h-4 w-4" />
                <span>48-Hour 100% Money-Back Filing SLA</span>
              </div>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#171513]">
                Product
              </span>
              <ul className="space-y-2 text-xs text-[#5f584f]">
                <li><a href="#roast" className="hover:text-[#171513] transition-colors">Pitch Deck Roast</a></li>
                <li><a href="#funding-pillars" className="hover:text-[#171513] transition-colors">Grants &amp; Funds</a></li>
                <li><a href="#winning-vault" className="hover:text-[#171513] transition-colors">Winning Vault</a></li>
                <li><a href="#pricing" className="hover:text-[#171513] transition-colors">Pricing ({currency === "inr" ? "₹3,000" : "$35"})</a></li>
                <li><a href="#faq" className="hover:text-[#171513] transition-colors">FAQ</a></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#171513]">
                Explore
              </span>
              <ul className="space-y-2 text-xs text-[#5f584f]">
                <li><Link href="/search" className="hover:text-[#171513] transition-colors">Program Directory</Link></li>
                <li><Link href="/assessment" className="hover:text-[#171513] transition-colors">Structured Assessment</Link></li>
                <li><Link href="/sign-in" className="hover:text-[#171513] transition-colors">Founder Sign In</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#171513]">
                Legal &amp; Trust
              </span>
              <ul className="space-y-2 text-xs text-[#5f584f]">
                <li><Link href="/terms" className="hover:text-[#171513] transition-colors">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-[#171513] transition-colors">Privacy Policy</Link></li>
                <li><Link href="/refunds" className="hover:text-[#171513] transition-colors">Refund Policy &amp; SLA</Link></li>
                <li><Link href="/contact" className="hover:text-[#171513] transition-colors">Contact &amp; Support</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 text-center sm:text-left text-xs text-[#5f584f]">
            <p>© {new Date().getFullYear()} FundMe Technologies (tryfundme.in). All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Floating Mobile Bottom Conversion Bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#171513]/95 backdrop-blur-md p-3.5 border-t border-white/[0.1] shadow-2xl flex items-center justify-between">
        <div>
          <span className="block text-xs font-bold text-white">15 Filings for {currency === "inr" ? "₹3,000" : "$35"}</span>
          <span className="block text-[10px] text-[#34d399] font-semibold">48h Money-Back SLA</span>
        </div>
        <button
          type="button"
          onClick={() => openFreeFiling()}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#bd4e28] px-4 py-2 text-xs font-semibold text-white active:scale-[0.97] transition-transform cursor-pointer"
        >
          <span>Claim Free Filing</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Interactive Modals */}
      <FreeFilingModal
        isOpen={isFreeFilingOpen}
        onClose={() => setIsFreeFilingOpen(false)}
        initialTarget={freeFilingTarget}
      />
      <InvestorMatchModal
        isOpen={Boolean(selectedFundModal)}
        fund={selectedFundModal}
        currency={currency}
        onClose={() => setSelectedFundModal(null)}
        onRoastForFund={() => {
          const targetName = selectedFundModal?.name ?? "pre-seed";
          setSelectedFundModal(null);
          openFreeFiling(targetName);
        }}
      />
    </div>
  );
}
