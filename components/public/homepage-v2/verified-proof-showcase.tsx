"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Lock,
  ArrowRight,
  Maximize2,
  X,
  BadgeCheck,
  Copy,
  Check,
  ChevronRight,
  ChevronLeft,
  FileText,
  FileCheck2,
  Hash,
  Sparkles,
} from "lucide-react";
import { SPRINGS, EMIL_SPRINGS } from "./motion-primitives";
import {
  PROOF_ITEMS,
  VERIFIED_PROOF_DOCKETS,
  type ProofItem,
  type FormField,
  type AuditCheck,
} from "./proof-showcase-data";
import { getStartupProgramBrand } from "@/lib/startup-program-brands";

export { PROOF_ITEMS, VERIFIED_PROOF_DOCKETS, type ProofItem };

function BrandLogo({
  slug,
  name,
  className = "h-8 w-8",
}: {
  slug?: string;
  name: string;
  className?: string;
}) {
  const brand = getStartupProgramBrand({ slug: slug || name, name });
  const [imgError, setImgError] = useState(false);

  if (brand.assetPath && !imgError) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-[#171513]/[0.08] p-1 shrink-0 overflow-hidden ${className}`}
        style={{ backgroundColor: brand.background || "#ffffff" }}
      >
        <img
          src={brand.assetPath}
          alt={name}
          className="h-full w-full object-contain"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-center rounded-xl border border-[#171513]/[0.08] font-bold text-xs shrink-0 select-none ${className}`}
      style={{
        backgroundColor: brand.background || "#faf5ee",
        color: brand.fallbackColor,
      }}
    >
      {brand.fallbackText}
    </div>
  );
}

export function VerifiedProofShowcase() {
  const [activeModalProof, setActiveModalProof] = useState<ProofItem | null>(null);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [copiedHash, setCopiedHash] = useState(false);

  const handleOpenProof = (item: ProofItem) => {
    setActiveModalProof(item);
    setActiveStep(1);
    setCopiedHash(false);
  };

  const handleCopyHash = (hash: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(hash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2200);
    }
  };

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

        {/* Proof Showcase Cards Grid */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-5">
          {PROOF_ITEMS.map((item) => (
            <motion.div
              key={item.id}
              whileHover={{ y: -5 }}
              transition={SPRINGS.snappy}
              onClick={() => handleOpenProof(item)}
              className="group relative flex flex-col justify-between rounded-2xl bg-white p-6 shadow-[0_12px_36px_-4px_rgba(18,15,11,0.06)] border border-[#171513]/[0.08] cursor-pointer hover:border-[#171513]/[0.25] transition-all"
            >
              <div>
                {/* Category & Status Bar with Brand Logo */}
                <div className="flex items-center justify-between border-b border-[#171513]/[0.06] pb-3">
                  <div className="flex items-center gap-2.5">
                    <BrandLogo slug={item.programSlug} name={item.target} className="h-8 w-8" />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-[#faf5ee] px-2 py-0.5 text-[10px] font-bold text-[#b15d37] border border-[#b15d37]/[0.15]">
                          {item.categoryLabel}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[#171513] block mt-0.5">
                        {item.target}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#107e3e]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#107e3e] animate-pulse" />
                    <span className="hidden sm:inline">{item.statusText}</span>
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
                <span className="flex items-center gap-1.5">
                  <Maximize2 className="h-3.5 w-3.5 text-[#ff6b3d]" />
                  <span>Inspect 3-Step Proof Portal</span>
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

      {/* Interactive 3-Step Proof Portal Modal */}
      <AnimatePresence>
        {activeModalProof && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={SPRINGS.snappy}
              className="relative w-full max-w-2xl rounded-2xl bg-white p-6 sm:p-7 shadow-2xl border border-[#171513]/[0.1] max-h-[90vh] flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between border-b border-[#171513]/[0.08] pb-4">
                <div className="flex items-start gap-3">
                  <BrandLogo
                    slug={activeModalProof.programSlug}
                    name={activeModalProof.target}
                    className="h-10 w-10 mt-0.5"
                  />
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="rounded-md bg-[#faf5ee] px-2 py-0.5 text-xs font-bold text-[#b15d37] border border-[#b15d37]/[0.15]">
                        {activeModalProof.categoryLabel}
                      </span>
                      <span className="text-xs text-[#8a8276] font-mono">
                        {activeModalProof.timestamp}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#171513]">
                      {activeModalProof.target} Proof Portal Docket
                    </h3>
                    <p className="text-xs text-[#645d54] mt-0.5">
                      {activeModalProof.deliverableSummary}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveModalProof(null)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f6f1ea] text-[#171513] hover:bg-[#171513] hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 3-Step Interactive Timeline Tabs */}
              <div className="mt-4">
                <div className="relative flex rounded-xl bg-[#f6f1ea] p-1 border border-[#171513]/[0.08]">
                  {[
                    { id: 1 as const, title: "1. Tailored Form Payload", short: "1. Form Payload" },
                    { id: 2 as const, title: "2. Pre-Flight Compliance Audit", short: "2. Pre-Flight Audit" },
                    { id: 3 as const, title: "3. Cryptographic Sealed Receipt", short: "3. Sealed Receipt" },
                  ].map((step) => {
                    const isSelected = activeStep === step.id;
                    return (
                      <motion.button
                        key={step.id}
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={EMIL_SPRINGS.tactileTap}
                        onClick={() => setActiveStep(step.id)}
                        className="relative flex-1 py-2 px-2 text-xs font-semibold text-center transition-colors z-10"
                      >
                        {isSelected && (
                          <motion.div
                            layoutId="active-proof-step-pill"
                            className="absolute inset-0 rounded-lg bg-white shadow-xs border border-[#171513]/[0.08]"
                            transition={EMIL_SPRINGS.pillSnap}
                          />
                        )}
                        <span
                          className={
                            isSelected
                              ? "relative z-10 text-[#171513] font-bold"
                              : "relative z-10 text-[#8a8276] hover:text-[#171513]"
                          }
                        >
                          <span className="hidden sm:inline">{step.title}</span>
                          <span className="sm:hidden">{step.short}</span>
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Step Content Body (Scrollable) */}
              <div className="mt-4 flex-1 overflow-y-auto pr-1">
                {/* Step 1: Tailored Form Payload */}
                {activeStep === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={EMIL_SPRINGS.tactileTap}
                    className="space-y-3"
                  >
                    <div className="rounded-xl bg-[#faf7f2] p-3 border border-[#171513]/[0.06] text-xs text-[#645d54] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-[#ff6b3d]" />
                        <span>Submitted Application Payload: Real answered fields tailored to program criteria.</span>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-[#171513]">
                        {activeModalProof.formFields.length} Fields
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {activeModalProof.formFields.map((field, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-[#fcfaf7] p-3.5 border border-[#171513]/[0.07]"
                        >
                          <div className="text-xs font-bold text-[#171513] flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#ff6b3d]" />
                            {field.label}
                          </div>
                          <div className="mt-1.5 text-xs text-[#4a453e] leading-relaxed bg-white rounded-lg p-2.5 border border-[#171513]/[0.05]">
                            {field.response}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#171513]/[0.06] flex items-center justify-between">
                      <span className="text-xs text-[#8a8276]">
                        Step 1 of 3: Application Dossier
                      </span>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={EMIL_SPRINGS.tactileTap}
                        onClick={() => setActiveStep(2)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#171513] px-4 py-2 text-xs font-bold text-white hover:bg-[#2b2724] transition-colors"
                      >
                        <span>Next: 2. Pre-Flight Audit</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* Step 2: Pre-Flight Compliance Audit */}
                {activeStep === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={EMIL_SPRINGS.tactileTap}
                    className="space-y-3"
                  >
                    <div className="rounded-xl bg-[#107e3e]/[0.08] p-3 border border-[#107e3e]/[0.2] flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#107e3e]">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Pre-Flight Algorithmic Quality Score: 100% (6/6 Checks Verified)</span>
                      </div>
                      <span className="rounded-md bg-[#107e3e] px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                        PASS
                      </span>
                    </div>

                    <div className="space-y-2">
                      {activeModalProof.auditChecks.map((audit, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-3 rounded-xl bg-[#fcfaf7] p-3 border border-[#171513]/[0.06]"
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#107e3e]/[0.15] text-[#107e3e]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-[#171513]">{audit.check}</div>
                              <div className="text-[11px] text-[#645d54] mt-0.5">{audit.detail}</div>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-md bg-[#107e3e]/[0.1] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#107e3e]">
                            PASSED
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#171513]/[0.06] flex items-center justify-between">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={EMIL_SPRINGS.tactileTap}
                        onClick={() => setActiveStep(1)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#f6f1ea] px-3.5 py-2 text-xs font-semibold text-[#171513] hover:bg-[#eae3d8] transition-colors"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>Back to Form</span>
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={EMIL_SPRINGS.tactileTap}
                        onClick={() => setActiveStep(3)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#171513] px-4 py-2 text-xs font-bold text-white hover:bg-[#2b2724] transition-colors"
                      >
                        <span>Next: 3. Sealed Receipt</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* Step 3: Cryptographic Sealed Receipt */}
                {activeStep === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={EMIL_SPRINGS.tactileTap}
                    className="space-y-3"
                  >
                    {/* Simulated macOS Browser Window Chrome */}
                    <div className="rounded-xl bg-[#171513] p-4 text-white border border-[#171513]/[0.1] font-mono text-xs shadow-lg">
                      {/* Window Controls & URL bar */}
                      <div className="flex items-center justify-between border-b border-white/[0.1] pb-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
                          <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
                          <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
                        </div>
                        <div className="flex items-center gap-1.5 rounded-md bg-white/[0.1] px-3 py-1 text-[10px] text-white/[0.8] max-w-[280px] sm:max-w-[360px] truncate">
                          <Lock className="h-3 w-3 text-[#27c93f] shrink-0" />
                          <span className="truncate">
                            https://verified-portal.fundme.ai/receipts/{activeModalProof.referenceNumber}
                          </span>
                        </div>
                        <div className="text-[10px] text-white/[0.5] font-sans">SSL 256-bit</div>
                      </div>

                      {/* Official Receipt Inner Docket */}
                      <div className="mt-3.5 space-y-2 font-sans">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-white/[0.6] block">
                              Receipt Confirmation Docket
                            </span>
                            <span className="text-sm font-bold text-white">
                              {activeModalProof.confirmationTitle}
                            </span>
                          </div>
                          <span className="rounded-md bg-[#27c93f]/[0.2] border border-[#27c93f]/[0.4] px-2 py-0.5 text-[10px] font-bold text-[#27c93f] uppercase">
                            {activeModalProof.statusText}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/[0.1] text-xs font-mono">
                          <div>
                            <span className="text-white/[0.5] block text-[10px]">REFERENCE ID</span>
                            <span className="text-white font-bold">{activeModalProof.referenceNumber}</span>
                          </div>
                          <div>
                            <span className="text-white/[0.5] block text-[10px]">SUBMISSION TIMESTAMP</span>
                            <span className="text-white font-medium">{activeModalProof.timestamp}</span>
                          </div>
                        </div>

                        {/* Evidence Checklist */}
                        <div className="pt-2 border-t border-white/[0.1] space-y-1 text-xs">
                          {activeModalProof.verificationEvidence.map((ev, idx) => (
                            <div key={idx} className="flex justify-between text-white/[0.8]">
                              <span className="text-white/[0.5]">{ev.label}:</span>
                              <span className="font-medium text-white">{ev.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Cryptographic SHA-256 Seal Fingerprint */}
                    <div className="rounded-xl bg-[#fcfaf7] p-3.5 border border-[#171513]/[0.08] space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#171513]">
                          <Hash className="h-4 w-4 text-[#ff6b3d]" />
                          <span>Cryptographic SHA-256 Seal</span>
                        </div>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          transition={EMIL_SPRINGS.tactileTap}
                          onClick={() => handleCopyHash(activeModalProof.sha256Hash)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#171513] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2b2724] transition-colors"
                        >
                          {copiedHash ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#27c93f]" />
                              <span>Copied Seal!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy SHA-256</span>
                            </>
                          )}
                        </motion.button>
                      </div>
                      <div className="p-2 rounded bg-white border border-[#171513]/[0.08] font-mono text-[11px] text-[#4a453e] break-all select-all">
                        {activeModalProof.sha256Hash}
                      </div>
                    </div>

                    {/* Money-Back Guarantee Note */}
                    <div className="rounded-xl bg-[#faf7f2] p-3 border border-[#171513]/[0.06] flex items-center justify-between text-xs text-[#645d54]">
                      <div className="flex items-center gap-2">
                        <BadgeCheck className="h-4 w-4 text-[#107e3e]" />
                        <span>Contractual Guarantee: ₹200 refund per unsubmitted entry within SLA.</span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#107e3e]">100% Protected</span>
                    </div>

                    {/* Footer Controls */}
                    <div className="mt-4 pt-3 border-t border-[#171513]/[0.06] flex items-center justify-between">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={EMIL_SPRINGS.tactileTap}
                        onClick={() => setActiveStep(2)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#f6f1ea] px-3.5 py-2 text-xs font-semibold text-[#171513] hover:bg-[#eae3d8] transition-colors"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>Back to Audit</span>
                      </motion.button>
                      <button
                        type="button"
                        onClick={() => setActiveModalProof(null)}
                        className="rounded-xl bg-[#171513] px-4 py-2 text-xs font-bold text-white hover:bg-[#2b2724] transition-colors"
                      >
                        Close Receipt
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
