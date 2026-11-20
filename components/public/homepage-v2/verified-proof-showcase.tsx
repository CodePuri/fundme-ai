"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Lock,
  FileCheck2,
  Clock,
  ArrowRight,
  Maximize2,
  X,
  BadgeCheck,
  Receipt,
  RotateCcw,
} from "lucide-react";
import { SPRINGS } from "./motion-primitives";
import { PROOF_ITEMS, type ProofItem } from "./proof-showcase-data";

export { PROOF_ITEMS, type ProofItem };

export function VerifiedProofShowcase() {
  const [activeModalProof, setActiveModalProof] = useState<ProofItem | null>(null);

  return (
    <section className="relative w-full py-16 sm:py-24 bg-[#f6f1ea] border-y border-[#171513]/[0.06]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 border border-[#171513]/[0.08] mb-3 shadow-2xs">
            <ShieldCheck className="h-4 w-4 text-[#107e3e]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#107e3e]">
              Verifiable Execution Proof
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#171513]">
            Zero Ghosting. <br />
            <span className="text-[#645d54] font-normal italic font-serif">
              Every filing backed by an immutable receipt.
            </span>
          </h2>
          <p className="mt-3.5 text-sm sm:text-base text-[#645d54] leading-relaxed">
            Other services blast low-quality email spam and disappear. We log into real portals, submit complete tailored packets, and deliver timestamped proof screenshots and direct confirmation references.
          </p>
        </div>

        {/* 4 Proof Showcase Cards Grid */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-5">
          {PROOF_ITEMS.map((item) => (
            <motion.div
              key={item.id}
              whileHover={{ y: -5 }}
              transition={SPRINGS.snappy}
              onClick={() => setActiveModalProof(item)}
              className="group relative flex flex-col justify-between rounded-2xl bg-white p-6 shadow-[0_12px_36px_-4px_rgba(18,15,11,0.06)] border border-[#171513]/[0.08] cursor-pointer hover:border-[#171513]/[0.25] transition-all"
            >
              <div>
                {/* Category & Status Bar */}
                <div className="flex items-center justify-between border-b border-[#171513]/[0.06] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#faf5ee] px-2.5 py-0.5 text-[11px] font-bold text-[#b15d37] border border-[#b15d37]/[0.15]">
                      {item.categoryLabel}
                    </span>
                    <span className="text-xs font-semibold text-[#171513]">{item.target}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#107e3e]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#107e3e] animate-pulse" />
                    <span>{item.statusText}</span>
                  </div>
                </div>

                {/* Simulated Portal Receipt Window */}
                <div className="mt-4 rounded-xl bg-[#fcfaf7] p-4 border border-[#171513]/[0.07] font-mono text-xs">
                  <div className="flex items-center justify-between text-[#8a8276] text-[10px] pb-2 border-b border-[#171513]/[0.05]">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#ff5f56]" />
                      <span className="h-2 w-2 rounded-full bg-[#ffbd2e]" />
                      <span className="h-2 w-2 rounded-full bg-[#27c93f]" />
                      <span className="ml-1.5 flex items-center gap-1 font-sans font-semibold text-[#171513]">
                        <Lock className="h-3 w-3 text-[#107e3e]" />
                        OFFICIAL CONFIRMATION
                      </span>
                    </div>
                    <span>{item.timestamp}</span>
                  </div>

                  <div className="mt-2.5 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-[#645d54]">Docket Ref:</span>
                      <span className="font-semibold text-[#171513] bg-white px-2 py-0.5 rounded border border-[#171513]/[0.08]">
                        {item.referenceNumber}
                      </span>
                    </div>
                    <div className="text-[11px] font-sans font-semibold text-[#171513] pt-1">
                      {item.confirmationTitle}
                    </div>
                  </div>
                </div>

                {/* Deliverable Explanation */}
                <p className="mt-3.5 text-xs text-[#645d54] leading-relaxed">
                  {item.deliverableSummary}
                </p>

                {/* Evidence Checklist */}
                <div className="mt-4 space-y-1.5">
                  {item.verificationEvidence.map((ev, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-[#8a8276] flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#107e3e]" />
                        {ev.label}
                      </span>
                      <span className="font-medium text-[#171513] truncate max-w-[200px]">
                        {ev.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Inspect Action Footer */}
              <div className="mt-5 pt-3 border-t border-[#171513]/[0.06] flex items-center justify-between text-xs text-[#8a8276] group-hover:text-[#171513] transition-colors">
                <span className="flex items-center gap-1">
                  <Maximize2 className="h-3 w-3" />
                  Click to inspect full receipt modal
                </span>
                <span className="font-semibold text-[#ff6b3d] flex items-center gap-1">
                  Verified Proof
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* 100% Money-Back Guarantee Hero Module */}
        <div className="mt-10 rounded-2xl bg-[#171513] text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-[#107e3e]/[0.2] border border-[#107e3e]/[0.4] text-[#107e3e]">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.1] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ff6b3d] mb-1">
                  <span>Contractual SLA</span>
                  <span>•</span>
                  <span>Zero-Risk Guarantee</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  100% Money-Back Guarantee: ₹200 Refunded Per Unsubmitted Entry
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[#f6f1ea]/[0.8] leading-relaxed max-w-2xl">
                  If an agreed portal or program is not filed with verifiable receipt within SLA, you receive an immediate refund of ₹200 pro-rata per entry, or a 100% full refund within 7 business days. Credits never expire.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
              <Link
                href="/refunds"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.1] hover:bg-white/[0.15] px-4 py-3 text-xs font-semibold text-white border border-white/[0.15] transition-colors text-center"
              >
                <span>Read SLA Terms</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/assessment"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] hover:bg-[#e85b2e] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-sm active:scale-[0.98] transition-all text-center"
              >
                <span>Claim 1st Free Filing</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Proof Lightbox Modal */}
      <AnimatePresence>
        {activeModalProof && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={SPRINGS.snappy}
              className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-[#171513]/[0.1]"
            >
              <button
                type="button"
                onClick={() => setActiveModalProof(null)}
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#f6f1ea] text-[#171513] hover:bg-[#171513] hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2 mb-2">
                <span className="rounded-md bg-[#faf5ee] px-2 py-0.5 text-xs font-bold text-[#b15d37] border border-[#b15d37]/[0.15]">
                  {activeModalProof.categoryLabel}
                </span>
                <span className="text-xs text-[#8a8276]">{activeModalProof.timestamp}</span>
              </div>

              <h3 className="text-lg font-bold text-[#171513]">
                {activeModalProof.target} Receipt Docket
              </h3>
              <p className="mt-1 text-xs text-[#645d54]">
                {activeModalProof.deliverableSummary}
              </p>

              {/* Detailed Simulated Receipt */}
              <div className="mt-4 rounded-xl bg-[#fcfaf7] p-4 border border-[#171513]/[0.08] font-mono text-xs space-y-2">
                <div className="flex justify-between border-b border-[#171513]/[0.06] pb-2 text-[#8a8276]">
                  <span>Reference ID</span>
                  <span className="font-bold text-[#171513]">{activeModalProof.referenceNumber}</span>
                </div>
                <div className="flex justify-between border-b border-[#171513]/[0.06] pb-2 text-[#8a8276]">
                  <span>Status</span>
                  <span className="font-bold text-[#107e3e] flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    {activeModalProof.statusText}
                  </span>
                </div>
                {activeModalProof.verificationEvidence.map((ev, idx) => (
                  <div key={idx} className="flex justify-between text-[#8a8276]">
                    <span>{ev.label}</span>
                    <span className="font-semibold text-[#171513] truncate max-w-[220px]">
                      {ev.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center justify-between">
                <div className="flex items-center gap-1 text-[11px] text-[#107e3e] font-medium">
                  <BadgeCheck className="h-4 w-4" />
                  Contractually Guaranteed Verification
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModalProof(null)}
                  className="rounded-xl bg-[#171513] px-4 py-2 text-xs font-bold text-white hover:bg-[#2b2724] transition-colors"
                >
                  Close Receipt
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
