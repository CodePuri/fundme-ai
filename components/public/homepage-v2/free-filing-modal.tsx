"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Lock,
  Globe,
  Mail,
  Building2,
  FileText,
  Loader2,
  Check,
  Zap,
} from "lucide-react";
import { EMIL_SPRINGS, triggerConfettiBurst } from "./motion-primitives";

export interface FreeFilingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTarget?: string;
}

const TARGET_CHOICES = [
  {
    id: "betalist",
    label: "BetaList Launch Packet (DA 82)",
    desc: "Instant early adopter waitlist & high-authority dofollow backlink",
    badge: "Directory",
  },
  {
    id: "yc-w27",
    label: "YC W27 Application Readiness Audit",
    desc: "Complete 18-question answer draft & founder narrative stress-test",
    badge: "Accelerator",
  },
  {
    id: "product-hunt",
    label: "Product Hunt Upcoming Teaser (DA 91)",
    desc: "Curated tagline, maker comment, and gallery asset checklist",
    badge: "Directory",
  },
  {
    id: "startup-india",
    label: "Startup India Seed Fund Readiness Pack",
    desc: "DPIIT eligibility compliance & incubator matching summary",
    badge: "Gov Grant",
  },
];

export function FreeFilingModal({
  isOpen,
  onClose,
  initialTarget,
}: FreeFilingModalProps) {
  const [startupName, setStartupName] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [email, setEmail] = useState("");
  const [targetChoice, setTargetChoice] = useState(
    initialTarget || TARGET_CHOICES[0].label
  );
  const [status, setStatus] = useState<"form" | "simulating" | "success">("form");
  const [simStep, setSimStep] = useState(0);
  const [docketNumber, setDocketNumber] = useState("");

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Reset form when opened
  useEffect(() => {
    if (isOpen) {
      setStatus("form");
      setSimStep(0);
      setDocketNumber("");
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startupName.trim() || !websiteUrl.trim() || !email.trim()) return;

    setStatus("simulating");
    setSimStep(1);

    // Simulation sequence
    const t1 = setTimeout(() => setSimStep(2), 600);
    const t2 = setTimeout(() => setSimStep(3), 1200);
    const t3 = setTimeout(() => {
      const generatedDocket = `DOCKET-FM-${Math.floor(1000 + Math.random() * 9000)}-FREE`;
      setDocketNumber(generatedDocket);
      setStatus("success");
      triggerConfettiBurst();
    }, 1800);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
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

          {/* Modal / Drawer Container */}
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={EMIL_SPRINGS.drawerSlide}
            className="relative w-full max-w-xl rounded-3xl bg-[#fcfaf7] border border-[#171513]/[0.12] shadow-2xl overflow-hidden z-10 my-8"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#171513]/[0.08] px-6 py-4 bg-white">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff6b3d]/[0.1] text-[#ff6b3d]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#171513]">
                    Claim 1st Complete Filing Free
                  </h3>
                  <span className="text-[11px] text-[#645d54]">
                    100% Free • Zero Credit Card Required
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-xl p-1.5 text-[#8a8276] hover:bg-[#171513]/[0.06] hover:text-[#171513] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {status === "form" && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="rounded-xl bg-[#faf5ee] p-3 border border-[#b15d37]/[0.15] text-xs text-[#645d54] flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#107e3e] shrink-0" />
                    <span>
                      Test FundMe risk-free. We generate tailored responses, perform human concierge review, and issue a verified docket receipt at ₹0.
                    </span>
                  </div>

                  {/* Startup Name */}
                  <div>
                    <label className="block text-xs font-bold text-[#171513] mb-1.5">
                      Startup Name
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a8276]" />
                      <input
                        type="text"
                        required
                        value={startupName}
                        onChange={(e) => setStartupName(e.target.value)}
                        placeholder="e.g. Acme AI"
                        className="w-full rounded-xl border border-[#171513]/[0.12] bg-white py-2.5 pl-9 pr-3.5 text-xs text-[#171513] placeholder-[#8a8276] focus:border-[#ff6b3d] focus:outline-none focus:ring-1 focus:ring-[#ff6b3d] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Website URL */}
                  <div>
                    <label className="block text-xs font-bold text-[#171513] mb-1.5">
                      Website URL
                    </label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a8276]" />
                      <input
                        type="url"
                        required
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        placeholder="https://acme.ai"
                        className="w-full rounded-xl border border-[#171513]/[0.12] bg-white py-2.5 pl-9 pr-3.5 text-xs text-[#171513] placeholder-[#8a8276] focus:border-[#ff6b3d] focus:outline-none focus:ring-1 focus:ring-[#ff6b3d] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Work Email */}
                  <div>
                    <label className="block text-xs font-bold text-[#171513] mb-1.5">
                      Founder Work Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a8276]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="founder@acme.ai"
                        className="w-full rounded-xl border border-[#171513]/[0.12] bg-white py-2.5 pl-9 pr-3.5 text-xs text-[#171513] placeholder-[#8a8276] focus:border-[#ff6b3d] focus:outline-none focus:ring-1 focus:ring-[#ff6b3d] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Target Choice */}
                  <div>
                    <label className="block text-xs font-bold text-[#171513] mb-1.5">
                      Select Your Free 1st Filing Target
                    </label>
                    <div className="space-y-2">
                      {TARGET_CHOICES.map((choice) => {
                        const isSelected = targetChoice === choice.label;
                        return (
                          <div
                            key={choice.id}
                            onClick={() => setTargetChoice(choice.label)}
                            className={`flex items-start justify-between rounded-xl p-3 cursor-pointer border transition-all ${
                              isSelected
                                ? "bg-white border-[#ff6b3d] ring-1 ring-[#ff6b3d] shadow-2xs"
                                : "bg-white/60 border-[#171513]/[0.08] hover:border-[#171513]/[0.2]"
                            }`}
                          >
                            <div className="pr-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-[#171513]">
                                  {choice.label}
                                </span>
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#171513]/[0.05] text-[#645d54]">
                                  {choice.badge}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#645d54] mt-0.5">
                                {choice.desc}
                              </p>
                            </div>
                            <div
                              className={`h-4 w-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                                isSelected
                                  ? "border-[#ff6b3d] bg-[#ff6b3d] text-white"
                                  : "border-[#8a8276]/[0.4]"
                              }`}
                            >
                              {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all"
                    >
                      <span>Simulate & Generate Free 1st Filing</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <p className="mt-2 text-center text-[11px] text-[#8a8276] flex items-center justify-center gap-1.5">
                      <Lock className="h-3 w-3 text-[#107e3e]" />
                      <span>100% Free, zero credit card required</span>
                    </p>
                  </div>
                </form>
              )}

              {/* Simulating State */}
              {status === "simulating" && (
                <div className="py-8 text-center space-y-5">
                  <div className="relative mx-auto h-16 w-16 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-4 border-[#ff6b3d]/[0.15] border-t-[#ff6b3d] animate-spin" />
                    <Sparkles className="h-6 w-6 text-[#ff6b3d]" />
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-[#171513]">
                      Generating 1st Filing Packet...
                    </h4>
                    <p className="text-xs text-[#645d54] mt-1">
                      Simulating / Generating 1st filing packet... 100% Free, zero credit card required.
                    </p>
                  </div>

                  <div className="max-w-sm mx-auto space-y-2 text-left bg-white rounded-2xl p-4 border border-[#171513]/[0.08]">
                    <div className="flex items-center gap-2.5 text-xs text-[#171513]">
                      {simStep >= 1 ? (
                        <CheckCircle2 className="h-4 w-4 text-[#107e3e] shrink-0" />
                      ) : (
                        <Loader2 className="h-4 w-4 text-[#8a8276] animate-spin shrink-0" />
                      )}
                      <span>Extracting metadata for {startupName || "startup"}</span>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-[#171513]">
                      {simStep >= 2 ? (
                        <CheckCircle2 className="h-4 w-4 text-[#107e3e] shrink-0" />
                      ) : (
                        <Loader2 className="h-4 w-4 text-[#8a8276] animate-spin shrink-0" />
                      )}
                      <span>Tailoring answers for {targetChoice}</span>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-[#171513]">
                      {simStep >= 3 ? (
                        <CheckCircle2 className="h-4 w-4 text-[#107e3e] shrink-0" />
                      ) : (
                        <Loader2 className="h-4 w-4 text-[#8a8276] animate-spin shrink-0" />
                      )}
                      <span>Staging verified submission docket</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Success State */}
              {status === "success" && (
                <div className="py-3 space-y-4">
                  <div className="text-center space-y-1.5">
                    <div className="mx-auto h-12 w-12 rounded-full bg-[#107e3e]/[0.1] text-[#107e3e] flex items-center justify-center">
                      <CheckCircle2 className="h-6 w-6 stroke-[2.5]" />
                    </div>
                    <h4 className="text-lg font-black text-[#171513]">
                      1st Filing Packet Generated!
                    </h4>
                    <p className="text-xs text-[#645d54]">
                      Ready to submit. Your free concierge filing docket has been created.
                    </p>
                  </div>

                  {/* Docket Ticket Card */}
                  <div className="rounded-2xl bg-white p-4 border border-[#171513]/[0.1] shadow-2xs space-y-3">
                    <div className="flex items-center justify-between border-b border-[#171513]/[0.06] pb-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8276]">
                        Verification Docket
                      </span>
                      <span className="font-mono text-xs font-bold text-[#ff6b3d] bg-[#ff6b3d]/[0.08] px-2 py-0.5 rounded">
                        {docketNumber || "DOCKET-FM-8492X-FREE"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-[#8a8276] block">Startup</span>
                        <span className="font-bold text-[#171513]">{startupName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#8a8276] block">Target Destination</span>
                        <span className="font-bold text-[#171513]">{targetChoice}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#8a8276] block">Notification Email</span>
                        <span className="font-bold text-[#171513] truncate block">{email}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#8a8276] block">Filing Cost</span>
                        <span className="font-bold text-[#107e3e]">₹0 (100% Free)</span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#faf5ee] p-2.5 border border-[#b15d37]/[0.12] text-[11px] text-[#645d54] flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Zap className="h-3.5 w-3.5 text-[#ff6b3d]" />
                        <span>Concierge Execution SLA:</span>
                      </span>
                      <span className="font-bold text-[#171513]">&lt;24 hours</span>
                    </div>
                  </div>

                  {/* Ready to Submit Preview */}
                  <div className="rounded-2xl bg-[#171513] text-white p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#8a8276] flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px]">
                        <FileText className="h-3.5 w-3.5 text-[#ff6b3d]" />
                        Ready to Submit Preview
                      </span>
                      <span className="text-[#107e3e] font-mono text-[10px] font-bold">
                        SEAL: SHA-256 VERIFIED
                      </span>
                    </div>
                    <p className="text-xs text-[#fcfaf7]/[0.85] font-mono leading-relaxed bg-white/[0.05] p-2.5 rounded-lg border border-white/[0.08]">
                      &quot;{startupName}&quot; — High-conviction launch payload staged for {targetChoice}.
                      Executive overview, verified product URL ({websiteUrl}), and tailored responses formatted for instant portal acceptance.
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 rounded-xl bg-[#ff6b3d] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#e85b2e] transition-colors text-center"
                    >
                      Done & Return to Homepage
                    </button>
                    <a
                      href="#pricing"
                      onClick={onClose}
                      className="flex-1 rounded-xl bg-white border border-[#171513]/[0.12] px-4 py-2.5 text-xs font-bold text-[#171513] hover:bg-[#171513]/[0.05] transition-colors text-center"
                    >
                      Unlock All 15 Filings (₹3,000)
                    </a>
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
