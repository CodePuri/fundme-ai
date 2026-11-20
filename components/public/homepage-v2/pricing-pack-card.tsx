"use client";

import React from "react";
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
} from "lucide-react";
import { SPRINGS } from "./motion-primitives";

export function PricingPackCard() {
  const PACK_BENEFITS = [
    "15 Verified Submissions across 4 core categories",
    "Directories: Product Hunt, BetaList, SaaSHub (Instant DA Backlinks)",
    "Accelerators: Y Combinator, Techstars, 500 Global, Antler",
    "Seed VCs: Blume Ventures, 100X.VC, Peak XV Surge, Speciale Invest",
    "Government Grants: Startup India Seed Fund, MeitY TIDE 2.0, BIRAC BIG",
    "Cryptographic Delivery Proof: Portal confirmation receipts & tracking references",
    "Non-Expiring Credits: Use 3 now, save 12 for your next product sprint",
    "100% Money-Back Guarantee: ₹200 refunded per unsubmitted entry within 7-day SLA",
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
            ₹3,000 One-Time. <br />
            <span className="text-[#645d54] font-normal italic font-serif">
              15 Submissions. Non-expiring.
            </span>
          </h2>
          <p className="mt-3.5 text-sm sm:text-base text-[#645d54] leading-relaxed">
            No recurring monthly subscriptions. No hidden retainers. Just 15 high-conviction filings with verifiable receipts and an ironclad money-back guarantee.
          </p>
        </div>

        {/* Pricing Card */}
        <div className="mt-12 max-w-3xl mx-auto rounded-3xl bg-white p-6 sm:p-10 shadow-[0_20px_50px_-6px_rgba(18,15,11,0.09)] border border-[#171513]/[0.1] relative">
          {/* Popular / ROI Pill */}
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-[#ff6b3d] px-4 py-1 text-xs font-black uppercase tracking-wider text-white shadow-sm flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Launch Pack • 1st Filing Free</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left: Pricing Big Number & Guarantee Badge */}
            <div className="md:col-span-5 text-center md:text-left border-b md:border-b-0 md:border-r border-[#171513]/[0.08] pb-6 md:pb-0 md:pr-8">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8a8276]">
                FundMe Launch Pack
              </span>
              <div className="mt-2 flex items-baseline justify-center md:justify-start gap-1">
                <span className="text-4xl sm:text-5xl font-black text-[#171513] tracking-tight">
                  ₹3,000
                </span>
                <span className="text-sm font-semibold text-[#8a8276]">
                  one-time
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#645d54]">
                Equals ₹200 per verified submission (~$35 total)
              </p>

              {/* Guarantee Box */}
              <div className="mt-6 rounded-2xl bg-[#faf5ee] p-4 border border-[#b15d37]/[0.15] text-left">
                <div className="flex items-center gap-2 text-xs font-bold text-[#171513]">
                  <ShieldCheck className="h-4 w-4 text-[#107e3e] flex-shrink-0" />
                  <span>100% Money-Back Guarantee</span>
                </div>
                <p className="mt-1 text-[11px] text-[#645d54] leading-relaxed">
                  Every unsubmitted entry refunded pro-rata at ₹200/entry or 100% full refund within 7 business days.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 space-y-2.5">
                <Link
                  href="/assessment"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#e85b2e] active:scale-[0.98] transition-all text-center"
                >
                  <span>Start With 1st Free Filing</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/assessment"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#171513] px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#2b2724] transition-all text-center"
                >
                  <span>Get 15-Submission Pack (₹3,000)</span>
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
              Automated pro-rata ₹200 refund on any unsubmitted entry within 7-day SLA.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
