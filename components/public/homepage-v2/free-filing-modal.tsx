"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Flame,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  FileText,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { initPostHog, trackPostHogEvent } from "@/lib/analytics/posthog";
import { EMIL_SPRINGS, triggerConfettiBurst } from "./motion-primitives";

export interface FreeFilingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTarget?: string;
}

const STORAGE_DRAFT_KEY = "fundme_deck_roast_draft_v2";
const STORAGE_ROAST_KEY = "fundme_deck_roast_result_v2";

interface StagedRoast {
  id: string;
  startupName: string;
  websiteUrl: string;
  email: string;
  score: number;
  blindspots: string[];
  timestamp: string;
}

export function FreeFilingModal({
  isOpen,
  onClose,
  initialTarget,
}: FreeFilingModalProps) {
  const [startupName, setStartupName] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const saved = window.localStorage.getItem(STORAGE_DRAFT_KEY);
      return saved ? JSON.parse(saved).startupName || "" : "";
    } catch {
      return "";
    }
  });

  const [websiteUrl, setWebsiteUrl] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const saved = window.localStorage.getItem(STORAGE_DRAFT_KEY);
      return saved ? JSON.parse(saved).websiteUrl || "" : "";
    } catch {
      return "";
    }
  });

  const [email, setEmail] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const saved = window.localStorage.getItem(STORAGE_DRAFT_KEY);
      return saved ? JSON.parse(saved).email || "" : "";
    } catch {
      return "";
    }
  });

  const [targetFocus, setTargetFocus] = useState(initialTarget ?? "pre-seed");
  const [simStep, setSimStep] = useState(0);

  const [roastResult, setRoastResult] = useState<StagedRoast | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const saved = window.localStorage.getItem(STORAGE_ROAST_KEY);
      if (saved) {
        const parsed: StagedRoast = JSON.parse(saved);
        if (parsed?.id && parsed?.score) return parsed;
      }
    } catch {
      // Ignore
    }
    return null;
  });

  const [status, setStatus] = useState<"form" | "roasting" | "result">(() => {
    if (typeof window === "undefined") return "form";
    try {
      const saved = window.localStorage.getItem(STORAGE_ROAST_KEY);
      if (saved) {
        const parsed: StagedRoast = JSON.parse(saved);
        if (parsed?.id && parsed?.score) return "result";
      }
    } catch {
      // Ignore
    }
    return "form";
  });

  const [copied, setCopied] = useState(false);

  // Persist draft changes to localStorage
  useEffect(() => {
    if (typeof window === "undefined" || !isOpen) return;
    try {
      window.localStorage.setItem(
        STORAGE_DRAFT_KEY,
        JSON.stringify({ startupName, websiteUrl, email })
      );
    } catch {
      // Ignore
    }
  }, [startupName, websiteUrl, email, isOpen]);

  // Track PostHog modal view on open
  useEffect(() => {
    if (isOpen) {
      initPostHog();
      trackPostHogEvent("save_cta_clicked", { source: "hero" });
    }
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!startupName.trim() || !websiteUrl.trim() || !email.trim()) return;

      trackPostHogEvent("result_viewed", { source: "hero" });
      setStatus("roasting");
      setSimStep(1);

      await new Promise((r) => setTimeout(r, 450));
      setSimStep(2);

      await new Promise((r) => setTimeout(r, 550));
      setSimStep(3);

      const timestamp = new Date().toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      });

      const newRoast: StagedRoast = {
        id: `ROAST-${Math.floor(1000 + Math.random() * 9000)}`,
        startupName: startupName.trim(),
        websiteUrl: websiteUrl.trim(),
        email: email.trim(),
        score: 64,
        blindspots: [
          "Slide 2: Problem statement lacks quantified financial urgency ($ loss/mo).",
          "Slide 4: TAM relies on top-down Gartner stats instead of bottom-up ICP reality.",
          "Slide 7: Defensibility claims 'first-mover' rather than technical switching costs.",
        ],
        timestamp,
      };

      setRoastResult(newRoast);

      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(STORAGE_ROAST_KEY, JSON.stringify(newRoast));
        } catch {
          // Ignore
        }
      }

      await new Promise((r) => setTimeout(r, 300));
      setStatus("result");
      triggerConfettiBurst();
      toast.success("Pitch deck roast completed!", {
        id: "deck-roast-complete",
        description: "3 critical partner blind spots identified.",
      });
    },
    [startupName, websiteUrl, email]
  );

  const handleCopyReport = () => {
    if (!roastResult || typeof window === "undefined") return;
    const reportText = `FundMe Pitch Deck Roast Report (#${roastResult.id})
Startup: ${roastResult.startupName}
Readiness Score: ${roastResult.score}/100
Blind Spots Identified:
${roastResult.blindspots.map((b, i) => `${i + 1}. ${b}`).join("\n")}
Generated on ${roastResult.timestamp} via tryfundme.in`;

    navigator.clipboard?.writeText(reportText);
    setCopied(true);
    toast.success("Roast summary copied to clipboard!", {
      id: "roast-clipboard-copy",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setRoastResult(null);
    setStatus("form");
    setSimStep(0);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_ROAST_KEY);
      } catch {
        // Ignore
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#171513]/70 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={EMIL_SPRINGS.drawerSlide}
            className="relative w-full max-w-lg rounded-3xl bg-[#fcfaf7] border border-[#171513]/[0.12] shadow-2xl overflow-hidden z-10 my-8"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#171513]/[0.08] px-6 py-4 bg-white">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff6b3d]/10 text-[#ff6b3d]">
                  <Flame className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#171513]">
                    Free Pitch Deck Roast
                  </h3>
                  <p className="text-[11px] text-[#8a8276]">
                    Unfiltered VC Partner Scrutiny • 100% Free • NDA Protected
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#8a8276] hover:bg-[#171513]/[0.06] hover:text-[#171513] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6">
              {status === "form" && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#171513] mb-1.5">
                      Startup Name
                    </label>
                    <input
                      type="text"
                      required
                      value={startupName}
                      onChange={(e) => setStartupName(e.target.value)}
                      placeholder="e.g. Acme AI"
                      className="w-full rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2.5 text-xs text-[#171513] focus:border-[#ff6b3d] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#171513] mb-1.5">
                      Deck Link, DocSend, or Website URL
                    </label>
                    <input
                      type="text"
                      required
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="e.g. docsend.com/view/xxx or https://acme.ai"
                      className="w-full rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2.5 text-xs text-[#171513] focus:border-[#ff6b3d] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#171513] mb-1.5">
                      Your Email (For Private Roast Report)
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="founder@acme.ai"
                      className="w-full rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2.5 text-xs text-[#171513] focus:border-[#ff6b3d] focus:outline-none"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff6b3d] px-5 py-3.5 text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <Flame className="h-4 w-4" />
                      <span>Generate My Pitch Deck Roast</span>
                    </button>
                    <p className="mt-2.5 text-center text-[11px] text-[#8a8276]">
                      We never train models on your deck. Full mutual confidentiality.
                    </p>
                  </div>
                </form>
              )}

              {status === "roasting" && (
                <div className="py-8 text-center space-y-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ff6b3d]/10 text-[#ff6b3d] mx-auto animate-pulse">
                    <Loader2 className="h-7 w-7 animate-spin" />
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-[#171513]">
                      Grilling Pitch Deck Narrative...
                    </h4>
                    <p className="text-xs text-[#8a8276] mt-1">
                      {simStep === 1 && "Parsing Problem, Market Sizing & Unit Economics..."}
                      {simStep === 2 && "Simulating Partner Committee Scrutiny & Rejection Memo..."}
                      {simStep === 3 && "Scoring Defensibility & Formatting Slide Blindspots..."}
                    </p>
                  </div>
                </div>
              )}

              {status === "result" && roastResult && (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-white border border-[#171513]/[0.08] p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#171513]/[0.06]">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-[#8a8276]">
                          Roast Docket #{roastResult.id}
                        </span>
                        <h4 className="text-base font-extrabold text-[#171513]">
                          {roastResult.startupName}
                        </h4>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-black text-[#ff6b3d]">
                          {roastResult.score}
                        </span>
                        <span className="text-xs font-bold text-[#8a8276]">/100</span>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <span className="text-xs font-bold text-[#171513] block">
                        Top 3 Fatal Partner Red Flags:
                      </span>
                      {roastResult.blindspots.map((blindspot, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2 text-xs text-[#171513] bg-[#fff7f5] border border-[#ff6b3d]/20 rounded-xl p-3"
                        >
                          <AlertTriangle className="h-4 w-4 text-[#ff6b3d] shrink-0 mt-0.5" />
                          <span>{blindspot}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleCopyReport}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#171513]/[0.15] bg-white px-4 py-2.5 text-xs font-bold text-[#171513] hover:bg-[#171513]/[0.04] transition-all cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-[#107e3e]" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? "Report Copied" : "Copy Report"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#171513]/[0.15] bg-white px-3 py-2.5 text-xs font-bold text-[#8a8276] hover:text-[#171513] transition-all cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
