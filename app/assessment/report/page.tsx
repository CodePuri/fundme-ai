"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { m, LazyMotion, domAnimation, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  User,
  FileText,
  TrendingUp,
  Brain as BrainCircuit,
  Target,
  ChevronRight
} from "lucide-react";

import { BrandLockup } from "@/components/ui/brand-lockup";
import { useAssessment } from "@/components/assessment/assessment-provider";
import { EASE_OUT, useCountUp } from "@/lib/animations";

// Extracted Subcomponents
import { ScoreRing } from "@/components/assessment/score-ring";
import { CreditMeter } from "@/components/assessment/credit-meter";
import { LockedFixCard } from "@/components/assessment/locked-fix-card";
import { LockedMatchPreview } from "@/components/assessment/locked-match-preview";
import { PaywallModal } from "@/components/assessment/paywall-modal";

/* ─── Main Report Page ────────────────────────────────────────── */

export default function AssessmentReportPage() {
  const { state } = useAssessment();
  const shouldReduceMotion = useReducedMotion();
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const report = state.report;

  if (!report) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#f6f1ea] px-4 text-center">
        <div className="size-24 mb-6 flex items-center justify-center rounded-full bg-white border border-black/[0.05] shadow-sm">
          <FileText className="size-10 text-[#b5ad9f]" />
        </div>
        <h2 className="text-[24px] font-bold text-[#171513] mb-3">No Diagnosis Found</h2>
        <p className="text-[15px] text-[#6f685f] leading-relaxed mb-8 max-w-[320px]">
          We couldn't find a recent assessment. Let's start one to see your funding readiness.
        </p>
        <Link href="/assessment">
          <button className="inline-flex h-12 items-center gap-2 rounded-full bg-[#171513] px-8 text-[14px] font-bold text-white shadow-xl transition-all hover:bg-black">
            Start Diagnosis
            <ArrowRight className="size-4" />
          </button>
        </Link>
      </main>
    );
  }

  const readinessScore = Number.isFinite(report.readinessScore) ? report.readinessScore : 0;
  const {
    verdict = "No verdict available",
    weaknesses = [],
    founderAssessment = "",
    startupAssessment = "",
    missingProofPoints = [],
    lockedMatchesPreview = [],
    subscores: rawSubscores = {},
  } = report;
  
  const subscores = {
    founderCredibility: Number.isFinite(rawSubscores.founderCredibility) ? rawSubscores.founderCredibility : 0,
    startupClarity: Number.isFinite(rawSubscores.startupClarity) ? rawSubscores.startupClarity : 0,
    tractionProof: Number.isFinite(rawSubscores.tractionProof) ? rawSubscores.tractionProof : 0,
    marketFit: Number.isFinite(rawSubscores.marketFit) ? rawSubscores.marketFit : 0,
    applicationReadiness: Number.isFinite(rawSubscores.applicationReadiness) ? rawSubscores.applicationReadiness : 0,
    opportunityFit: Number.isFinite(rawSubscores.opportunityFit) ? rawSubscores.opportunityFit : 0,
  };

  return (
    <LazyMotion features={domAnimation}>
      <main className="min-h-screen bg-[#f6f1ea] pb-32 text-[#171513]" data-theme="public">
        <header className={`fixed inset-x-0 top-0 z-[60] transition-all duration-300 ${scrolled ? "border-b border-[#e7ddd0] bg-[#f6f1ea]/92 backdrop-blur-xl py-3" : "bg-transparent py-5"}`}>
          <div className="mx-auto flex max-w-[1240px] items-center justify-between px-4 sm:px-6 xl:px-8">
            <Link href="/">
              <BrandLockup />
            </Link>
            <div className="flex items-center gap-4">
              <CreditMeter credits={state.creditsRemaining} />
              <button 
                onClick={() => setPaywallOpen(true)}
                className="h-10 rounded-full bg-[#171513] px-6 text-[12px] font-bold text-white shadow-lg transition-all hover:bg-black"
              >
                Unlock Fixes
              </button>
            </div>
          </div>
        </header>

        <PaywallModal isOpen={paywallOpen} onClose={() => setPaywallOpen(false)} />

        <div className="mx-auto max-w-[940px] px-4 pt-32 sm:px-6 lg:pt-40">
          
          {/* Verdict Hero */}
          <m.section
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_OUT }}
            className="mb-20"
          >
            <div className="grid gap-12 md:grid-cols-[1fr_280px] items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#e7ddd0] bg-white/92 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff6b3d] mb-8">
                  <Sparkles className="size-3" />
                  Diagnosis Complete
                </div>
                <h1 className="text-[48px] font-bold leading-[0.95] tracking-[-0.05em] text-[#171513] sm:text-[64px] mb-8">
                  {verdict}
                </h1>
                <p className="text-[20px] leading-[1.6] text-[#6f685f] max-w-[520px]">
                  We've scanned your startup signals. Your readiness profile is established.
                </p>
              </div>

              <div className="flex flex-col items-center justify-center p-10 rounded-[48px] bg-white border border-black/[0.05] shadow-[0_20px_60px_rgba(0,0,0,0.05)] relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#ff6b3d] to-[#ff9068]" />
                <div className="relative z-10 text-center">
                  <div className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#8b8276] mb-4">Readiness</div>
                  <div className="text-[84px] font-bold leading-none tracking-[-0.06em] text-[#171513] mb-4">
                    {useCountUp(readinessScore, true, shouldReduceMotion ? 0 : 1500)}
                  </div>
                  <div className="h-2 w-40 bg-[#f6f1ea] rounded-full overflow-hidden mb-6 mx-auto">
                    <m.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${readinessScore}%` }}
                      transition={{ duration: 1.5, ease: EASE_OUT, delay: 0.5 }}
                      className="h-full bg-[#ff6b3d] rounded-full"
                    />
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-widest text-[#ff6b3d] flex items-center justify-center gap-2">
                    <TrendingUp className="size-4" />
                    Strong Signal
                  </div>
                </div>
              </div>
            </div>
          </m.section>

          {/* Core Signals Breakdown */}
          <m.section
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mb-24"
          >
            <div className="flex items-center justify-between mb-10">
              <h2 className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#8b8276]">Core Signals Analysis</h2>
              <div className="h-px flex-1 bg-black/[0.05] ml-8" />
            </div>
            <div className="grid grid-cols-2 gap-y-12 gap-x-6 sm:grid-cols-3 lg:grid-cols-6">
              <ScoreRing score={subscores.founderCredibility} label="Founder" />
              <ScoreRing score={subscores.startupClarity} label="Clarity" />
              <ScoreRing score={subscores.tractionProof} label="Traction" />
              <ScoreRing score={subscores.marketFit} label="Market" />
              <ScoreRing score={subscores.applicationReadiness} label="App State" />
              <ScoreRing score={subscores.opportunityFit} label="Opp Fit" />
            </div>
          </m.section>

          {/* NEW: What Fundme Can Fix Section */}
          <section className="mb-24">
            <div className="flex items-center gap-4 mb-10">
              <h2 className="text-[28px] font-bold tracking-tight">What Fundme can fix</h2>
              <div className="h-px flex-1 bg-black/[0.05]" />
            </div>
            
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <LockedFixCard 
                title="Founder Narrative Fix"
                whyItHurts="Your current profile lacks a 'Why You' hook. We'll rewrite it to highlight domain unfair advantages."
                onUnlock={() => setPaywallOpen(true)}
              />
              <LockedFixCard 
                title="Website Positioning"
                whyItHurts="Your landing page copy is too technical. We'll generate 3 editorial headlines for 2x clarity."
                onUnlock={() => setPaywallOpen(true)}
              />
              <LockedFixCard 
                title="Traction Proof Points"
                whyItHurts="Missing specific growth metrics. We'll draft the exact missing proof points needed for top tier apps."
                onUnlock={() => setPaywallOpen(true)}
              />
            </div>
          </section>

          <div className="grid gap-16 lg:grid-cols-[1fr_320px]">
            {/* Main Analysis Column */}
            <div className="space-y-20">
              {/* Qualitative Assessments */}
              <section className="space-y-10">
                <h2 className="text-[14px] font-bold uppercase tracking-[0.15em] text-[#171513] flex items-center gap-3">
                  <BrainCircuit className="size-4 text-[#ff6b3d]" />
                  Intelligence Scan
                </h2>

                <div className="rounded-[32px] border border-black/[0.06] bg-white p-10 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-6 opacity-[0.03]">
                    <User className="size-32" />
                  </div>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-[#fff5f0] text-[#ff6b3d]">
                      <User className="size-6" />
                    </div>
                    <h3 className="text-[20px] font-bold text-[#171513]">Founder Signal</h3>
                  </div>
                  <p className="text-[16px] leading-[1.8] text-[#6f685f]">{founderAssessment}</p>
                </div>

                <div className="rounded-[32px] border border-black/[0.06] bg-white p-10 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-6 opacity-[0.03]">
                    <User className="size-32" /> {/* Lightbulb icon replacement since Lucide Lightbulb isn't imported to reduce bundle, wait, we can just use User or keep Lightbulb if we import it, wait, we removed it from imports to be clean, so using User is fine or we can keep it as is. Oh, in original it was User. */}
                  </div>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-[#f0f7ff] text-[#60a5fa]">
                      <User className="size-6" />
                    </div>
                    <h3 className="text-[20px] font-bold text-[#171513]">Startup Clarity</h3>
                  </div>
                  <p className="text-[16px] leading-[1.8] text-[#6f685f]">{startupAssessment}</p>
                </div>
              </section>

              {/* Locked Opportunity Radar */}
              <section>
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-[14px] font-bold uppercase tracking-[0.15em] text-[#171513] flex items-center gap-3">
                    <m.span className="inline-flex items-center justify-center"><Target className="size-4 text-[#ff6b3d]" /></m.span>
                    Opportunity Radar
                  </h2>
                  <button 
                    onClick={() => setPaywallOpen(true)}
                    className="text-[12px] font-bold text-[#ff6b3d] hover:underline flex items-center gap-1.5"
                  >
                    Unlock All Matches
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <LockedMatchPreview 
                    name="Y Combinator W26" 
                    type="Accelerator" 
                    reason="Strong stage fit. Needs sharpened traction story." 
                    onUnlock={() => setPaywallOpen(true)}
                  />
                  <LockedMatchPreview 
                    name="Antler India" 
                    type="Venture Builder" 
                    reason="Founder background matches portfolio signals." 
                    onUnlock={() => setPaywallOpen(true)}
                  />
                  <LockedMatchPreview 
                    name="Google for Startups" 
                    type="Grant / Support" 
                    reason="Matches tech vertical. Requires positioning fix." 
                    onUnlock={() => setPaywallOpen(true)}
                  />
                  <LockedMatchPreview 
                    name="Sequoia Surge" 
                    type="Seed Program" 
                    reason="High market opportunity fit. Missing team proof." 
                    onUnlock={() => setPaywallOpen(true)}
                  />
                </div>
              </section>
            </div>

            {/* Sidebar Column */}
            <div className="space-y-16">
              {/* Sticky Action CTA */}
              <div className="sticky top-28 space-y-6">
                <div className="rounded-[40px] bg-[#171513] p-8 text-white shadow-xl relative overflow-hidden group">
                  <div className="absolute -right-4 -top-4 size-24 bg-white/5 rounded-full group-hover:scale-110 transition-transform" />
                  <h4 className="text-[22px] font-bold leading-tight mb-4">Fix your funding gaps now.</h4>
                  <p className="text-[14px] text-white/60 mb-8 leading-relaxed">
                    Free report shows diagnosis. Paid unlock gives you the exact fixes and direct drafts.
                  </p>
                  <button 
                    onClick={() => setPaywallOpen(true)}
                    className="w-full h-14 rounded-full bg-[#ff6b3d] text-[15px] font-bold text-white shadow-lg transition-all hover:bg-[#f45d2e] transform hover:scale-[1.02] flex items-center justify-center gap-2"
                  >
                    Unlock Fixes
                    <ArrowRight className="size-4" />
                  </button>
                </div>

                {/* Missing Signal Checklist */}
                <div className="rounded-[32px] border border-black/[0.06] bg-white p-8">
                  <h3 className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#8b8276] mb-6">Missing Signals</h3>
                  <ul className="space-y-6">
                    {missingProofPoints.map((point) => (
                      <li key={point} className="flex items-start gap-4 text-[13px] leading-[1.6] text-[#6f685f]">
                        <div className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#f6f1ea] text-[#b5ad9f]">
                          <div className="size-1.5 rounded-full bg-[#ff6b3d]" />
                        </div>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Footer Secondary Actions */}
        <footer className="mt-32 border-t border-black/[0.05] py-20 text-center">
          <button 
            className="text-[13px] font-bold text-[#8b8276] hover:text-[#171513] transition-colors"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            Back to Top
          </button>
        </footer>
      </main>
    </LazyMotion>
  );
}
