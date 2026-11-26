"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Zap,
  Flame,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { EMIL_SPRINGS } from "./motion-primitives";

export interface PricingPackCardProps {
  currency?: "inr" | "usd";
  onCurrencyChange?: (currency: "inr" | "usd") => void;
  onClaimFreeFiling?: () => void;
}

export function PricingPackCard({
  currency: propsCurrency,
  onCurrencyChange,
  onClaimFreeFiling,
}: PricingPackCardProps) {
  const { isSignedIn } = useUser();
  const [internalCurrency, setInternalCurrency] = useState<"inr" | "usd">("inr");
  const activeCurrency = propsCurrency ?? internalCurrency;
  const setCurrency = onCurrencyChange ?? setInternalCurrency;

  const proPrice = activeCurrency === "inr" ? "₹3,000" : "$35";
  const perFilingAmount = activeCurrency === "inr" ? "₹200" : "$2.30";
  const refundAmount = activeCurrency === "inr" ? "₹200" : "$2.30";

  const checkoutTarget = `/app/settings?checkout=pack&currency=${activeCurrency}`;
  const checkoutHref = isSignedIn
    ? checkoutTarget
    : `/sign-up?redirect_url=${encodeURIComponent(checkoutTarget)}`;

  const handleCurrencyToggle = (c: "inr" | "usd") => {
    setCurrency(c);
    toast.success(`Currency switched to ${c === "inr" ? "₹ INR" : "$ USD"}`, {
      id: "pricing-currency-toggle",
    });
  };

  const handleProClick = () => {
    toast.success("Opening Pro Investor Launch Pack...", {
      id: "pro-investor-pack",
      description: `Unlock 15 Submissions for ${proPrice} with 48h 100% money-back SLA.`,
    });
  };

  return (
    <section id="pricing" className="relative w-full py-20 sm:py-28 bg-[#fcfaf7] border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#171513]/[0.08] bg-white px-3.5 py-1 text-xs font-bold text-[#171513] shadow-2xs mb-4">
            <Zap className="h-3.5 w-3.5 text-[#ff6b3d]" />
            <span>Transparent, Risk-Free Pricing</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513]">
            Start free. Upgrade when ready.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            Upload your PDF deck for a slide-by-slide partner teardown with zero credit card required. Unlock the 15-Submission Launch Pack when you are ready to file across accelerators, VCs, grants, and startup directories.
          </p>

          {/* Currency Toggle */}
          <div className="mt-6 inline-flex items-center gap-2">
            <div className="relative inline-flex items-center rounded-xl bg-white p-1 border border-[#171513]/[0.1] shadow-2xs">
              <button
                type="button"
                onClick={() => handleCurrencyToggle("inr")}
                className={`relative z-10 min-h-11 px-4 py-1 text-xs font-bold transition-colors ${
                  activeCurrency === "inr" ? "text-white" : "text-[#645d54] hover:text-[#171513]"
                }`}
              >
                ₹ INR
              </button>
              <button
                type="button"
                onClick={() => handleCurrencyToggle("usd")}
                className={`relative z-10 min-h-11 px-4 py-1 text-xs font-bold transition-colors ${
                  activeCurrency === "usd" ? "text-white" : "text-[#645d54] hover:text-[#171513]"
                }`}
              >
                $ USD
              </button>
              <motion.div
                layout
                className="absolute top-1 bottom-1 rounded-lg bg-[#171513] shadow-xs"
                style={{
                  left: activeCurrency === "inr" ? "4px" : "calc(50% + 1px)",
                  width: "calc(50% - 5px)",
                }}
                transition={EMIL_SPRINGS.pillSnap}
              />
            </div>
          </div>
        </div>

        {/* 2-Tier Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch max-w-4xl mx-auto">
          {/* Tier 1: Free Deck Roast */}
          <div className="rounded-3xl bg-white border border-[#171513]/[0.08] p-8 shadow-[0_4px_20px_rgba(18,15,11,0.04)] flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#171513]/[0.05] px-3 py-1 text-xs font-bold text-[#171513] mb-4">
                <Flame className="h-3.5 w-3.5 text-[#ff6b3d]" />
                <span>Free Deck Roast Tier</span>
              </div>
              <h3 className="text-2xl font-extrabold text-[#171513]">
                Free Deck Roast
              </h3>
              <p className="text-xs text-[#645d54] mt-1.5 mb-6">
                Find your deck&apos;s blind spots before you waste your one shot with investors.
              </p>

              <div className="mb-6 pb-6 border-b border-[#171513]/[0.08]">
                <span className="text-4xl sm:text-5xl font-black text-[#171513]">
                  {activeCurrency === "inr" ? "₹0" : "$0"}
                </span>
                <span className="text-xs font-semibold text-[#8a8276] ml-2">
                  No credit card required
                </span>
              </div>

              <ul className="space-y-3.5 text-sm text-[#171513]">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#107e3e] shrink-0" />
                  <span>Real PDF &amp; URL Slide-by-Slide Deck Roast</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#107e3e] shrink-0" />
                  <span>AI Partner Readiness Score (0–100) + Fatal Red Flags</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#107e3e] shrink-0" />
                  <span>1st Verified Program Filing Included Free</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#107e3e] shrink-0" />
                  <span>Private workspace scorecard + shareable link</span>
                </li>
              </ul>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={onClaimFreeFiling}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-white border-2 border-[#171513] px-5 py-3.5 text-base sm:text-sm font-bold text-[#171513] hover:bg-[#171513] hover:text-white transition-all cursor-pointer"
              >
                <span>Claim 1st Filing Free</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Tier 2: Pro Investor Launch Pack (Featured) */}
          <div className="relative rounded-3xl bg-[#171513] text-white p-8 shadow-[0_20px_50px_rgba(18,15,11,0.2)] flex flex-col justify-between border-2 border-[#ff6b3d]">
            {/* Top highlight ribbon */}
            <div className="absolute -top-3.5 right-6 inline-flex items-center gap-1.5 rounded-full bg-[#ff6b3d] px-3.5 py-1 text-xs font-black uppercase tracking-wider text-white shadow-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Most Popular</span>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#ff6b3d]">
                  Pro Launch Pack
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#ff9900]">
                  <Clock className="h-3 w-3" />
                  <span>48h Filing SLA · Verified Capacity</span>
                </span>
              </div>

              <h3 className="text-2xl font-extrabold text-white">
                15 Submissions Pack
              </h3>
              <p className="text-xs text-white/70 mt-1.5 mb-6">
                Slide-by-slide teardown + 4-pillar niche matching + 15 Submitator filings with verifiable receipts.
              </p>

              <div className="mb-6 pb-6 border-b border-white/10">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl sm:text-5xl font-black text-white">
                    {proPrice}
                  </span>
                  <span className="text-xs font-semibold text-white/60">
                    one-time ({perFilingAmount} per filing)
                  </span>
                </div>
                <p className="text-[11px] text-white/50 mt-1">
                  Non-expiring credits • Zero recurring subscription
                </p>
              </div>

              <ul className="space-y-3.5 text-sm text-white/90">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#ff6b3d] shrink-0" />
                  <span className="font-semibold">Real PDF Slide-by-Slide Roast &amp; Rewrite Plan</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#ff6b3d] shrink-0" />
                  <span>4-Pillar Niche Matching (VCs, Grants, Accelerators + Startup Perks)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#ff6b3d] shrink-0" />
                  <span>15 Submitator Launch Filings + Public /proof/[docketId] Receipts</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#ff6b3d] shrink-0" />
                  <span>Partner Reply &amp; Batch Status Tracking in Central Tracker</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#ff6b3d] shrink-0" />
                  <span className="font-semibold text-[#6ee7b7] bg-[#107e3e]/25 px-2 py-0.5 rounded-md">
                    48h 100% Money-Back Guarantee: {refundAmount} refunded per unsubmitted entry
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-8">
              <Link
                href={checkoutHref}
                onClick={handleProClick}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff6b3d] px-5 py-3.5 text-base sm:text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Get 15 Filings for {proPrice}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-white/60 text-center">
                <ShieldCheck className="h-3.5 w-3.5 text-[#107e3e]" />
                <span>48h SLA money-back guarantee on every unverified submission</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
