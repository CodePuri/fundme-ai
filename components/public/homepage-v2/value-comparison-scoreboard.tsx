"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  X,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { SPRINGS } from "./motion-primitives";
import { COMPARISON_TIERS, type ComparisonTier } from "./comparison-data";

export { COMPARISON_TIERS, type ComparisonTier };

export function ValueComparisonScoreboard() {
  const fundme = COMPARISON_TIERS.find((t) => t.id === "fundme") || COMPARISON_TIERS[2];
  const vcBoom = COMPARISON_TIERS.find((t) => t.id === "vcboom") || COMPARISON_TIERS[0];
  const submitator = COMPARISON_TIERS.find((t) => t.id === "submitator") || COMPARISON_TIERS[1];

  const CRITERIA = [
    { label: "Price", key: "price" as const },
    { label: "Package Model", key: "cadence" as const },
    { label: "Target Destinations", key: "destinations" as const },
    { label: "Execution Standard", key: "executionMode" as const },
    { label: "Verified Delivery Proof", key: "proofType" as const },
    { label: "Guarantee Policy", key: "guarantee" as const },
    { label: "Free Starting Tier", key: "freeTier" as const },
  ];

  return (
    <section className="relative w-full py-16 sm:py-24 bg-[#fcfaf7]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#faf5ee] px-3 py-1 border border-[#b15d37]/[0.15] mb-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b15d37]">
              Market Scoreboard & Benchmark
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#171513]">
            Why Pay ₹25,000–₹58,000 <br />
            <span className="text-[#645d54] font-normal italic font-serif">
              just to email cold lists?
            </span>
          </h2>
          <p className="mt-3.5 text-sm sm:text-base text-[#645d54] leading-relaxed">
            VC Boom charges up to $697 for an AI deck grade and a spreadsheet of investor emails you must send yourself. Submitator only blasts directories. FundMe executes all 4 categories with verifiable portal receipts.
          </p>
        </div>

        {/* Comparison Table for Desktop, Cards for Mobile */}
        <div className="mt-12 overflow-hidden rounded-2xl bg-white shadow-[0_12px_36px_-4px_rgba(18,15,11,0.06)] border border-[#171513]/[0.08]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#171513]/[0.08] bg-[#fcfaf7]">
                  <th className="p-4 sm:p-5 text-xs font-bold uppercase tracking-wider text-[#8a8276] w-1/4">
                    Dimension
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-bold text-[#645d54] w-1/4">
                    <span className="block text-sm sm:text-base font-extrabold text-[#171513]">
                      VC Boom
                    </span>
                    <span className="text-[11px] text-[#8a8276] font-normal">vcboom.com</span>
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-bold text-[#645d54] w-1/4">
                    <span className="block text-sm sm:text-base font-extrabold text-[#171513]">
                      Submitator
                    </span>
                    <span className="text-[11px] text-[#8a8276] font-normal">submitator.com</span>
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-bold bg-[#faf5ee] border-l border-[#b15d37]/[0.15] w-1/4 relative">
                    <span className="inline-block rounded-full bg-[#ff6b3d] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white mb-1">
                      Best Value (~$35)
                    </span>
                    <span className="block text-sm sm:text-base font-extrabold text-[#171513]">
                      FundMe Launch Pack
                    </span>
                    <span className="text-[11px] text-[#b15d37] font-semibold">tryfundme.in</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171513]/[0.06] text-xs sm:text-sm">
                {CRITERIA.map((criterion, idx) => {
                  const isPriceRow = criterion.key === "price";
                  const isGuaranteeRow = criterion.key === "guarantee";

                  return (
                    <tr
                      key={criterion.key}
                      className={idx % 2 === 0 ? "bg-white" : "bg-[#fcfaf7]/[0.5]"}
                    >
                      <td className="p-4 sm:p-5 font-bold text-[#171513]">
                        {criterion.label}
                      </td>
                      <td className="p-4 sm:p-5 text-[#645d54]">
                        {isPriceRow ? (
                          <span className="font-bold text-[#171513] line-through decoration-[#b15d37]/50">
                            {vcBoom[criterion.key]}
                          </span>
                        ) : (
                          vcBoom[criterion.key]
                        )}
                      </td>
                      <td className="p-4 sm:p-5 text-[#645d54]">
                        {isPriceRow ? (
                          <span className="font-semibold text-[#171513]">
                            {submitator[criterion.key]}
                          </span>
                        ) : (
                          submitator[criterion.key]
                        )}
                      </td>
                      <td className="p-4 sm:p-5 bg-[#faf5ee]/[0.7] border-l border-[#b15d37]/[0.15] font-semibold text-[#171513]">
                        {isPriceRow ? (
                          <span className="text-base font-extrabold text-[#171513] bg-[#ff6b3d]/[0.12] px-2 py-0.5 rounded text-[#ff6b3d]">
                            {fundme[criterion.key]}
                          </span>
                        ) : isGuaranteeRow ? (
                          <span className="flex items-center gap-1.5 text-[#107e3e]">
                            <ShieldCheck className="h-4 w-4 flex-shrink-0" />
                            {fundme[criterion.key]}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-[#171513]">
                            <Check className="h-4 w-4 text-[#107e3e] flex-shrink-0" />
                            {fundme[criterion.key]}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bottom Table Summary Bar */}
          <div className="bg-[#faf5ee] p-4 sm:p-5 border-t border-[#b15d37]/[0.15] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#171513]">
              <Sparkles className="h-4 w-4 text-[#ff6b3d] flex-shrink-0" />
              <span>
                <strong>Conclusion:</strong> FundMe provides 4x broader destination coverage than Submitator at less than 15% of VC Boom&apos;s cost, backed by verified delivery proof.
              </span>
            </div>
            <Link
              href="/assessment"
              className="inline-flex items-center gap-2 rounded-xl bg-[#171513] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#2b2724] transition-all whitespace-nowrap"
            >
              <span>Get 1st Filing Free</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#ff6b3d]" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
