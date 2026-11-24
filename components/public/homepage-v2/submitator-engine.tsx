"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  Layers,
  FileCheck2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { EMIL_SPRINGS } from "./motion-primitives";
import { DIRECTORY_PLATFORMS, SUBMITATOR_PROMISE, type DirectoryPlatform } from "./submitator-data";

interface SubmitatorEngineProps {
  currency?: "inr" | "usd";
  onClaimFreeFiling?: () => void;
}

export function SubmitatorEngine({ currency = "inr", onClaimFreeFiling }: SubmitatorEngineProps) {
  const shouldReduceMotion = useSafeReducedMotion();
  const [activePlatform, setActivePlatform] = useState<DirectoryPlatform>(DIRECTORY_PLATFORMS[0]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [docketGenerated, setDocketGenerated] = useState<boolean>(false);

  const handleSimulateBatchFiling = () => {
    setIsSubmitting(true);
    toast.loading("Automating pre-flight payloads across 100+ directory endpoints...", {
      id: "submitator-batch-toast",
    });

    setTimeout(() => {
      setIsSubmitting(false);
      setDocketGenerated(true);
      toast.success("Verified Submission Docket #FD-SUB-9402 Generated!", {
        id: "submitator-batch-toast",
        description: "100+ startup directories queued with verified proof links and 48-hour delivery guarantee.",
      });
    }, 700);
  };

  return (
    <section id="directory-engine" className="py-20 sm:py-28 bg-white border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#171513]/[0.08] bg-[#fcfaf7] px-3.5 py-1 text-xs font-bold text-[#171513] shadow-2xs mb-4">
            <Send className="h-3.5 w-3.5 text-[#ff6b3d]" />
            <span>Turnkey Distribution Engine</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            Turnkey Directory & Accelerator Submissions.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            Fill out your startup profile once. Our automated submission concierge formats, validates, and files your startup across 100+ verified startup directories, accelerator portals, and startup databases—delivering SEO backlinks, domain authority, and early users with zero manual friction.
          </p>
        </div>

        {/* 100% Money-Back Guarantee Banner */}
        <div className="mb-12 p-6 sm:p-8 rounded-3xl bg-[#fffaf5] border border-[#ff6b3d]/30 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-[#ff6b3d] text-white shrink-0">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#ff6b3d] mb-1">
                Risk Reversal Invariant
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-[#171513]">
                100% Money-Back Guarantee
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#645d54] leading-relaxed max-w-2xl">
                If our concierge does not submit your startup to every agreed directory with verifiable proof dockets and tracking links within 48 hours, 100% of your payment is refunded immediately with no questions asked.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClaimFreeFiling}
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff6b3d] px-6 py-3.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer shrink-0"
          >
            <span>{currency === "inr" ? "Start at ₹3,000" : "Start at $35"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Main Grid: Directory Matrix on Left, Live Proof Docket on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: 100+ Directory Network */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#8a8276]">
                Supported High-DR Directories
              </span>
              <span className="text-xs font-bold text-[#ff6b3d]">
                100+ Startup Directories Supported
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DIRECTORY_PLATFORMS.map((platform) => {
                const isSelected = activePlatform.id === platform.id;
                return (
                  <div
                    key={platform.id}
                    onClick={() => setActivePlatform(platform)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer text-left ${
                      isSelected
                        ? "bg-[#fcfaf7] border-[#ff6b3d] shadow-xs ring-1 ring-[#ff6b3d]"
                        : "bg-white border-[#171513]/[0.08] hover:border-[#171513]/[0.18]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-extrabold text-sm text-[#171513]">{platform.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#107e3e]/10 text-[#107e3e]">
                        DR {platform.domainRating}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8a8276] mb-2">{platform.category}</div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#645d54]">
                      <span>{platform.monthlyVisitors} visits</span>
                      <span className="text-[#171513]">{platform.backlinkType}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Manual vs FundMe Comparison Metric */}
            <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#171513]/[0.08] flex items-center justify-between text-xs">
              <div>
                <span className="text-[#8a8276] block">Manual Founder Effort:</span>
                <span className="font-extrabold text-red-600 line-through">42 Hours of Form Typing</span>
              </div>
              <div className="text-right">
                <span className="text-[#8a8276] block">FundMe Concierge Effort:</span>
                <span className="font-extrabold text-[#107e3e]">3 Minutes Single Intake</span>
              </div>
            </div>
          </div>

          {/* Right Column: Verified Submission Docket Preview */}
          <div className="lg:col-span-6 bg-[#fcfaf7] rounded-3xl border border-[#171513]/[0.08] p-6 sm:p-8 shadow-xs text-left">
            <div className="flex items-center justify-between gap-4 border-b border-[#171513]/[0.08] pb-4 mb-6">
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="h-5 w-5 text-[#107e3e]" />
                <div>
                  <span className="text-xs font-bold text-[#8a8276] block uppercase tracking-wider">
                    Official Proof Engine
                  </span>
                  <h4 className="text-base sm:text-lg font-extrabold text-[#171513]">
                    Verified Submission Docket
                  </h4>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#107e3e]/10 text-[#107e3e]">
                Live Status: Verified
              </span>
            </div>

            {/* Docket Specifications */}
            <div className="space-y-3.5 mb-6 text-xs sm:text-sm">
              <div className="flex items-center justify-between border-b border-[#171513]/[0.06] pb-2">
                <span className="text-[#645d54]">Platform Destination:</span>
                <strong className="text-[#171513]">{activePlatform.name} ({activePlatform.category})</strong>
              </div>
              <div className="flex items-center justify-between border-b border-[#171513]/[0.06] pb-2">
                <span className="text-[#645d54]">Authority & Backlink:</span>
                <strong className="text-[#107e3e]">DR {activePlatform.domainRating} • {activePlatform.backlinkType}</strong>
              </div>
              <div className="flex items-center justify-between border-b border-[#171513]/[0.06] pb-2">
                <span className="text-[#645d54]">Delivery SLA:</span>
                <strong className="text-[#171513]">{activePlatform.turnaroundTime}</strong>
              </div>
              <div className="flex items-center justify-between border-b border-[#171513]/[0.06] pb-2">
                <span className="text-[#645d54]">Docket Proof ID:</span>
                <strong className="font-mono text-xs text-[#ff6b3d]">FD-SUB-9402-DIR</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#645d54]">Permanent Proof Link:</span>
                <span className="inline-flex items-center gap-1 text-[#ff6b3d] font-bold text-xs">
                  tryfundme.in/proof/FD-SUB-9402 <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            </div>

            {/* Interactive Simulation Action */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleSimulateBatchFiling}
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#171513] px-5 py-3.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-black active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4 text-[#ff6b3d]" />
                <span>{isSubmitting ? "Automating 100+ Submissions..." : "Generate Test Submission Docket"}</span>
              </button>
            </div>

            {docketGenerated && (
              <div className="mt-4 p-4 rounded-xl bg-white border border-[#107e3e]/30 shadow-2xs animate-in fade-in duration-300">
                <div className="flex items-center gap-2 text-xs font-bold text-[#107e3e] mb-1">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Docket #FD-SUB-9402 Successfully Staged</span>
                </div>
                <p className="text-[11px] text-[#645d54]">
                  Payload mapped across 100+ directory forms. Ready for instantaneous concierge execution upon checkout.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
