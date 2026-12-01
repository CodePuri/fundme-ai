"use client";

import React, { useState, useEffect } from "react";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  X,
  ShieldCheck,
  User,
  Layout,
  FileText,
  Search,
  Brain as BrainCircuit,
  RefreshCw,
  ArrowRight,
  Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EASE_OUT } from "@/lib/animations";

export function PaywallModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [isCheckoutState, setIsCheckoutState] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  // Reset state when closed
  useEffect(() => {
    if (!isOpen) {
      const timer = setTimeout(() => setIsCheckoutState(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md px-4"
          onClick={onClose}
        >
          <m.div
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 40 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="relative w-full max-w-[540px] overflow-hidden rounded-[40px] border border-white/20 bg-white shadow-[0_40px_100px_rgba(0,0,0,0.4)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Decoration */}
            <div className="h-2 w-full bg-gradient-to-r from-[#ff6b3d] via-[#ff9068] to-[#ff6b3d]" />
            
            <button
              onClick={onClose}
              className="absolute right-6 top-6 flex size-10 items-center justify-center rounded-full bg-black/[0.03] text-[#6f685f] transition-colors hover:bg-black/[0.08] hover:text-[#171513]"
            >
              <X className="size-5" />
            </button>

            <div className="p-8 sm:p-12">
              {!isCheckoutState ? (
                <>
                  <div className="text-center mb-8">
                    <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-full bg-[#fff5f0] shadow-inner">
                      <ShieldCheck className="size-10 text-[#ff6b3d]" />
                    </div>
                    
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#f6f1ea] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#8b8276] mb-4">
                      Intelligence Unlock
                    </div>
                    
                    <h2 className="text-[32px] font-bold leading-[1.05] tracking-[-0.03em] text-[#171513]">
                      Your Diagnosis is Ready.
                      <br />
                      <span className="text-[#ff6b3d]">The Fixes are Locked.</span>
                    </h2>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 mb-10">
                    {[
                      { icon: User, label: "Founder profile fixes" },
                      { icon: Layout, label: "Website positioning" },
                      { icon: FileText, label: "Pitch deck roadmap" },
                      { icon: Search, label: "Matched opportunities" },
                      { icon: BrainCircuit, label: "Application draft support" },
                      { icon: RefreshCw, label: "Weekly opportunity refresh" }
                    ].map((item, i) => (
                      <div key={i} className="flex items-center gap-3 rounded-2xl bg-[#f6f1ea]/50 p-3.5 border border-black/[0.02]">
                        <div className="flex size-8 items-center justify-center rounded-lg bg-white text-[#ff6b3d] shadow-sm">
                          <item.icon className="size-4" />
                        </div>
                        <span className="text-[13px] font-bold text-[#6f685f]">{item.label}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-4">
                    <button 
                      onClick={() => setIsCheckoutState(true)}
                      className="w-full flex h-16 items-center justify-center gap-3 rounded-full bg-[#171513] text-[16px] font-bold text-white shadow-[0_20px_40px_rgba(0,0,0,0.1)] hover:bg-black transition-all transform hover:scale-[1.02]"
                    >
                      Unlock my funding plan
                      <ArrowRight className="size-5" />
                    </button>
                    <button 
                      className="w-full h-12 text-[14px] font-bold text-[#8b8276] hover:text-[#171513] transition-colors"
                      onClick={onClose}
                    >
                      Continue with free report
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center">
                   <div className="mx-auto mb-8 flex size-24 items-center justify-center rounded-full bg-[#f6f1ea] border-2 border-dashed border-[#ff6b3d]/30">
                    <Zap className="size-10 text-[#ff6b3d]" />
                  </div>
                  <h2 className="text-[28px] font-bold leading-tight tracking-tight text-[#171513] mb-4">
                    Early Access Coming Soon
                  </h2>
                  <p className="text-[15px] leading-[1.6] text-[#6f685f] mb-10 max-w-[320px] mx-auto">
                    We're finalizing our AI matching engine. You'll be notified the moment your personalized funding plan is ready to unlock.
                  </p>
                  <button 
                    onClick={onClose}
                    className="w-full h-14 rounded-full bg-[#ff6b3d] text-[15px] font-bold text-white shadow-lg hover:bg-[#f45d2e] transition-all"
                  >
                    Got it, thanks
                  </button>
                </div>
              )}
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
