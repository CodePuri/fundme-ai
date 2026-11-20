"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Zap,
  RotateCcw,
  Clock,
  Layers,
  Award,
  FileCheck,
  Users,
  Flame,
} from "lucide-react";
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
  const [internalCurrency, setInternalCurrency] = useState<"inr" | "usd">("inr");
  const activeCurrency = propsCurrency ?? internalCurrency;
  const setCurrency = onCurrencyChange ?? setInternalCurrency;

  const priceAmount = activeCurrency === "inr" ? "₹3,000" : "$35";
  const perFilingAmount = activeCurrency === "inr" ? "₹200" : "$2.30";
  const refundText = activeCurrency === "inr" ? "₹200" : "$2.30";

  const PACK_BENEFITS = [
    "15 Verified Submissions across 4 core categories",
    "Directories: Product Hunt, BetaList, SaaSHub (Instant DA Backlinks)",
    "Accelerators: Y Combinator, Techstars, 500 Global, Antler",
    "Seed VCs: Blume Ventures, 100X.VC, Peak XV Surge, Speciale Invest",
    "Government Grants: Startup India Seed Fund, MeitY TIDE 2.0, BIRAC BIG",
    "Cryptographic Delivery Proof: Portal confirmation receipts & tracking references",
    "Non-Expiring Credits: Use 3 now, save 12 for your next product sprint",
    `100% Money-Back Guarantee: ${refundText} refunded per unsubmitted entry within 7-day SLA`,
  ];

  return (
    <section className="relative w-full py-16 sm:py-24 bg-[#fcfaf7]">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#faf5ee] px-3 py-1 border border-[#b15d37]/[0.15] mb-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b15d37]">
              Simple, Transparent Pricing
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#171513]">
            {priceAmount} One-Time. <br />
            <span className="text-[#645d54] font-normal italic font-serif">
              15 Submissions. Non-expiring.
            </span>
          </h2>
          <p className="mt-3.5 text-sm sm:text-base text-[#645d54] leading-relaxed">
            No recurring monthly subscriptions. No hidden retainers. Just 15 high-conviction filings with verifiable receipts and an ironclad money-back guarantee.
          </p>

          {/* Currency Toggle */}
          <div className="mt-5 inline-flex items-center gap-2">
            <div className="relative inline-flex items-center rounded-xl bg-white p-1 border border-[#171513]/[0.1] shadow-2xs">
              <button
                type="button"
                onClick={() => setCurrency("inr")}
                className={`relative z-10 px-3.5 py-1 text-xs font-bold transition-colors ${
                  activeCurrency === "inr" ? "text-white" : "text-[#645d54] hover:text-[#171513]"
                }`}
              >
                ₹ INR
              </button>
              <button
                type="button"
                onClick={() => setCurrency("usd")}
                className={`relative z-10 px-3.5 py-1 text-xs font-bold transition-colors ${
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

        {/* Pricing Card */}
        <div className="mt-12 max-w-3xl mx-auto rounded-3xl bg-white p-6 sm:p-10 shadow-[0_20px_50px_-6px_rgba(18,15,11,0.09)] border border-[#171513]/[0.1] relative">
          {/* Top Cohort Urgency Pill */}
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-[#ff6b3d] px-4 py-1 text-xs font-black uppercase tracking-wider text-white shadow-sm flex items-center gap-1.5 whitespace-nowrap">
            <Flame className="h-3.5 w-3.5 text-white" />
            <span>Cohort Capacity: 4/15 slots remaining</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left: Pricing Big Number & Guarantee Badge */}
            <div className="md:col-span-5 text-center md:text-left border-b md:border-b-0 md:border-r border-[#171513]/[0.08] pb-6 md:pb-0 md:pr-8">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8a8276]">
                FundMe Launch Pack
              </span>
              <div className="mt-2 flex items-baseline justify-center md:justify-start gap-1">
                <span className="text-4xl sm:text-5xl font-black text-[#171513] tracking-tight font-mono">
                  {priceAmount}
                </span>
                <span className="text-sm font-semibold text-[#8a8276]">
                  one-time
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#645d54]">
                Equals {perFilingAmount} per verified submission (15 Submissions)
              </p>

              {/* Urgency Progress Bar */}
              <div className="mt-4 rounded-xl bg-[#faf5ee] p-3 border border-[#b15d37]/[0.12]">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#171513] mb-1.5">
                  <span className="flex items-center gap-1 text-[#b15d37]">
                    <Users className="h-3 w-3" />
                    <span>Current Concierge Capacity</span>
                  </span>
                  <span className="text-[#ff6b3d] font-mono">11/15 filled (73%)</span>
                </div>
                <div className="w-full bg-[#f0ebe3] rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-[#ff6b3d] h-1.5 rounded-full transition-all duration-500"
                    style={{ width: "73.3%" }}
                  />
                </div>
                <p className="mt-1.5 text-[10px] text-[#8a8276]">
                  Only 4/15 slots remaining for this intake cycle to maintain our 7-day verification SLA.
                </p>
              </div>

              {/* Guarantee Box */}
              <div className="mt-4 rounded-2xl bg-[#faf5ee] p-4 border border-[#b15d37]/[0.15] text-left">
                <div className="flex items-center gap-2 text-xs font-bold text-[#171513]">
                  <ShieldCheck className="h-4 w-4 text-[#107e3e] flex-shrink-0" />
                  <span>100% Money-Back Guarantee</span>
                </div>
                <p className="mt-1 text-[11px] text-[#645d54] leading-relaxed">
                  Every unsubmitted entry refunded pro-rata at {refundText}/entry or 100% full refund within 7-day SLA.
                </p>
              </div>

              {/* High-Converting Action Buttons */}
              <div className="mt-6 space-y-2.5">
                {onClaimFreeFiling ? (
                  <button
                    type="button"
                    onClick={onClaimFreeFiling}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#e85b2e] active:scale-[0.98] transition-all text-center"
                  >
                    <span>Claim 1st Filing Free</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <Link
                    href="/assessment"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#e85b2e] active:scale-[0.98] transition-all text-center"
                  >
                    <span>Claim 1st Filing Free</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href="/assessment"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#171513] px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#2b2724] active:scale-[0.98] transition-all text-center"
                >
                  <span>Get 15 Filings for {priceAmount}</span>
                </Link>
              </div>
            </div>

            {/* Right: What's Included */}
            <div className="md:col-span-7 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#171513] block">
                Everything Included In The Pack:
              </span>
              <ul className="space-y-2.5">
                {PACK_BENEFITS.map((benefit, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#171513]">
                    <div className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-[#107e3e]/[0.1] text-[#107e3e]">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </div>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* FAQ Micro Accordion or Trust Badges */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="rounded-xl bg-white p-4 border border-[#171513]/[0.06] shadow-2xs">
            <Clock className="h-5 w-5 text-[#ff6b3d] mx-auto mb-1.5" />
            <h4 className="text-xs font-bold text-[#171513]">Credits Never Expire</h4>
            <p className="text-[11px] text-[#645d54] mt-0.5">
              Use submissions whenever you are ready for your next round or launch.
            </p>
          </div>
          <div className="rounded-xl bg-white p-4 border border-[#171513]/[0.06] shadow-2xs">
            <FileCheck className="h-5 w-5 text-[#107e3e] mx-auto mb-1.5" />
            <h4 className="text-xs font-bold text-[#171513]">100% Verified Receipts</h4>
            <p className="text-[11px] text-[#645d54] mt-0.5">
              Direct screenshots, confirmation numbers, and portal references for every filing.
            </p>
          </div>
          <div className="rounded-xl bg-white p-4 border border-[#171513]/[0.06] shadow-2xs">
            <RotateCcw className="h-5 w-5 text-[#b15d37] mx-auto mb-1.5" />
            <h4 className="text-xs font-bold text-[#171513]">Zero-Friction Refunds</h4>
            <p className="text-[11px] text-[#645d54] mt-0.5">
              Automated pro-rata {refundText} refund on any unsubmitted entry within 7-day SLA.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
