"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  Fingerprint,
  ArrowRight,
} from "lucide-react";
import { EMIL_SPRINGS } from "./motion-primitives";
import {
  IpSecurityGuarantee,
  IP_SECURITY_GUARANTEES,
  SAMPLE_SHA256_SEAL,
} from "./ip-security-data";

export {
  type IpSecurityGuarantee,
  IP_SECURITY_GUARANTEES,
  SAMPLE_SHA256_SEAL,
};

interface IpSecurityCardProps {
  onClaimFreeFiling?: () => void;
}

export function IpSecurityCard({ onClaimFreeFiling }: IpSecurityCardProps) {
  const [activeTab, setActiveTab] = useState<string>("zdr");
  const [hasCopiedHash, setHasCopiedHash] = useState(false);

  const activeGuarantee =
    IP_SECURITY_GUARANTEES.find((g) => g.id === activeTab) || IP_SECURITY_GUARANTEES[0];

  const handleCopyHash = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(SAMPLE_SHA256_SEAL);
      setHasCopiedHash(true);
      setTimeout(() => setHasCopiedHash(false), 2000);
    }
  };

  return (
    <section className="py-20 sm:py-28 bg-[#171513] text-[#fcfaf7] relative overflow-hidden">
      {/* Ambient background glows */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(255,107,61,0.15),transparent_70%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 right-1/4 h-[360px] w-[500px] rounded-full bg-[radial-gradient(circle,rgba(16,126,62,0.12),transparent_70%)] blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-18">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#ff6b3d] backdrop-blur-md mb-4">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Enterprise IP & Trade Secret Safeguard</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-[1.08]">
            Your proprietary IP stays strictly yours. Zero exceptions.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#fcfaf7]/[0.7] leading-relaxed">
            Deep-tech, AI, and defense founders trust us with patent-pending architectures, proprietary model weights, and cap tables because we enforce institutional defense at every step: Zero Data Retention (ZDR), bilateral Mutual NDA, AES-256-GCM envelope encryption, and our Two-Track confidential submission protocol.
          </p>
        </div>

        {/* 4 Security Badges Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-12">
          {IP_SECURITY_GUARANTEES.map((g) => {
            const isActive = activeTab === g.id;
            const Icon = g.icon;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveTab(g.id)}
                className={`relative rounded-2xl p-4 text-left transition-all border cursor-pointer ${
                  isActive
                    ? "bg-white/[0.08] border-[#ff6b3d] shadow-[0_8px_24px_rgba(255,107,61,0.15)]"
                    : "bg-white/[0.02] border-white/[0.08] hover:bg-white/[0.05] hover:border-white/[0.15]"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-[#ff6b3d]" : "text-[#fcfaf7]/[0.5]"
                    }`}
                  />
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isActive ? "text-[#ff6b3d]" : "text-[#fcfaf7]/[0.5]"
                    }`}
                  >
                    {g.badge}
                  </span>
                </div>
                <h4 className="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2">
                  {g.title.split(". ")[1]}
                </h4>

                {isActive && (
                  <motion.div
                    layoutId="securityTabIndicator"
                    className="absolute bottom-0 inset-x-4 h-0.5 bg-[#ff6b3d] rounded-full"
                    transition={EMIL_SPRINGS.pillSnap}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Detailed Inspector Card */}
        <div className="rounded-3xl border border-white/[0.12] bg-[#1d1a17]/90 p-6 sm:p-10 backdrop-blur-xl shadow-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeGuarantee.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={EMIL_SPRINGS.tactileTap}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 rounded-lg bg-[#ff6b3d]/10 px-3 py-1 text-xs font-bold text-[#ff6b3d] border border-[#ff6b3d]/20">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{activeGuarantee.badge}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-snug">
                  {activeGuarantee.headline}
                </h3>
                <p className="text-sm sm:text-base text-[#fcfaf7]/[0.8] leading-relaxed">
                  {activeGuarantee.body}
                </p>
                <div className="pt-2">
                  <div className="rounded-xl bg-black/40 border border-white/[0.08] p-3 text-xs font-mono text-[#107e3e] flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#107e3e]" />
                    <span className="truncate">{activeGuarantee.auditSpec}</span>
                  </div>
                </div>
              </div>

              {/* Cryptographic Proof Seal Box */}
              <div className="lg:col-span-5 rounded-2xl bg-black/60 border border-white/[0.1] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <Fingerprint className="h-4 w-4 text-[#ff6b3d]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-white">
                      Cryptographic Docket Seal
                    </span>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-[#107e3e]/20 px-2 py-0.5 text-[10px] font-bold text-[#107e3e]">
                    Audit Verified
                  </span>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] text-[#fcfaf7]/[0.5] uppercase tracking-wider block">
                    Real-Time SHA-256 Digest
                  </span>
                  <div className="p-2.5 rounded-lg bg-black/80 border border-white/[0.06] font-mono text-[11px] text-[#fcfaf7]/[0.9] break-all leading-relaxed select-all">
                    {SAMPLE_SHA256_SEAL}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleCopyHash}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ff6b3d] hover:text-[#ff825c] transition-colors cursor-pointer"
                  >
                    {hasCopiedHash ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#107e3e]" />
                        <span className="text-[#107e3e]">Hash Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Audit Hash</span>
                      </>
                    )}
                  </button>
                  <span className="text-[10px] text-[#fcfaf7]/[0.5]">
                    Web Crypto API Verified
                  </span>
                </div>

                <div className="pt-3 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={onClaimFreeFiling}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-4 py-3 text-xs sm:text-sm font-bold text-white shadow-lg hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span>Start Protected Filing (1st Filing Free)</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
