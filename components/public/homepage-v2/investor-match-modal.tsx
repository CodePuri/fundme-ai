"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Clock,
  Sparkles,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { EMIL_SPRINGS } from "./motion-primitives";
import { FundBrandMark } from "./venture-syndicate-matcher";
import type { SyndicateFund } from "./venture-syndicate-data";

export interface FundThesisDetail {
  thesisSummary: string;
  stageMatchNote: string;
  dealKillers: {
    flag: string;
    explanation: string;
  }[];
  winningSignals: string[];
}

export const FUND_THESIS_DETAILS: Record<string, FundThesisDetail> = {
  surge: {
    thesisSummary:
      "Peak XV Surge backs technical founders building day-one global enterprise SaaS, AI developer tooling, or infrastructure wedges from India and Southeast Asia. Partners look for deep technical architecture, proprietary software wedges, and founders who write the core codebase.",
    stageMatchNote:
      "Pre-Seed & Seed: Checks range from ₹8 Cr to ₹25 Cr ($1M – $3M). Ideal for founders with early code or initial enterprise pilot conversations.",
    dealKillers: [
      {
        flag: "Outsourced or Non-Technical Core Engineering",
        explanation:
          "Surge group partners immediately pass on founders who outsource their core MVP or cannot defend their ML pipeline / database latency.",
      },
      {
        flag: "Vanity Top-Down TAM ($85B+ Claims)",
        explanation:
          "Claiming 1% of a global market without a bottom-up serviceable beachhead and proof of customer willingness to pay.",
      },
      {
        flag: "Undifferentiated Thin Model Wrapper",
        explanation:
          "Simple prompt calls to public LLMs without proprietary telemetry loops, custom fine-tuning, or sticky workflow integrations.",
      },
    ],
    winningSignals: [
      "Sub-30 day shipping iteration cycles with live telemetry",
      "High developer engagement or active pilot usage",
      "Clean 4-year founder vesting with Delaware C-Corp or Singapore holdco",
    ],
  },
  "accel-atoms": {
    thesisSummary:
      "Accel Atoms seeks pre-seed founders building next-generation AI agents, developer tooling, or automated enterprise systems. Atoms prioritizes developer adoption, open-source pull, and rapid shipping velocity with up to $5M in cloud perks.",
    stageMatchNote:
      "Pre-Seed: Standard ₹4.2 Cr ($500k uncapped SAFE) with rolling 21-day decision SLAs.",
    dealKillers: [
      {
        flag: "Thin Wrapper Around Public APIs",
        explanation:
          "Pure UI wrappers on OpenAI without custom evaluation harnesses, caching layers, or workflow defensibility.",
      },
      {
        flag: "Cap Table Deadweight",
        explanation:
          "Over-diluted pre-seed cap table where non-operational advisors or past incubators own more than 15%.",
      },
      {
        flag: "Zero Developer Traction",
        explanation:
          "Inability to show live API calls, GitHub activity, SDK downloads, or direct quotes from pilot developers.",
      },
    ],
    winningSignals: [
      "Active open-source community or SDK integrations",
      "Founder depth in distributed systems or model optimization",
      "Clear, bottom-up developer adoption wedge",
    ],
  },
  speciale: {
    thesisSummary:
      "Speciale Invest is India's leading deep-tech and hardware venture fund, backing proprietary patents, deep science breakthroughs, robotics, and aerospace. Diligence evaluates scientific validity, patent defensibility, and disciplined hardware capex.",
    stageMatchNote:
      "Pre-Seed & Seed: Initial checks from ₹2 Cr to ₹6 Cr ($250k – $750k) with 3-4 week technical diligence cycles.",
    dealKillers: [
      {
        flag: "Commodity Component Assembly",
        explanation:
          "Off-the-shelf hardware integration without proprietary firmware, patentable claims, or novel physics.",
      },
      {
        flag: "Unrealistic Capex Milestones",
        explanation:
          "Inflated prototype budgets without clear bench-test validation gates and phased component bill-of-materials (BOM).",
      },
      {
        flag: "Unassigned Academic IP",
        explanation:
          "Core patents encumbered by university tech transfer offices or lacking clean founder IP assignment.",
      },
    ],
    winningSignals: [
      "Granted or provisional patents filed with clear freedom-to-operate",
      "Rigorous bench-test and simulation data with validation logs",
      "Capital-disciplined prototype roadmap under 12 months",
    ],
  },
  "100x": {
    thesisSummary:
      "100X.VC provides the first institutional check for fast-moving founders via iSAFE notes. Evaluates founder-market alignment, rapid execution tempo, and clean corporate governance with rapid 14-day term sheets.",
    stageMatchNote:
      "Pre-Seed: Standard ₹1.25 Cr ($150k iSAFE) check as the first institutional lead investor.",
    dealKillers: [
      {
        flag: "Sluggish Shipping Velocity",
        explanation:
          "6-month development cycles without shipping an MVP or engaging in direct customer discovery interviews.",
      },
      {
        flag: "Messy Corporate Governance",
        explanation:
          "Complex advisor equity splits, lack of unencumbered founder IP assignment, or unequal unvested founder shares.",
      },
      {
        flag: "Vanity Metrics Without Monetization",
        explanation:
          "Reporting registered users without tracking activation, pilot intent, or commercial pricing validation.",
      },
    ],
    winningSignals: [
      "Rapid MVP launches within 30 to 45 days of inception",
      "Clear founder insight into customer unit economics",
      "Clean, unencumbered cap table ready for institutional iSAFE",
    ],
  },
  blume: {
    thesisSummary:
      "Blume Ventures backs disciplined Indian founders building durable domestic moats (IndiBiz) or export-ready software targeting North America and Europe. Focuses on unit economics, retention telemetry, and long-term enterprise moats.",
    stageMatchNote:
      "Seed: Checks range from ₹4 Cr to ₹12 Cr ($500k – $1.5M) on a 2-3 week partner memo track.",
    dealKillers: [
      {
        flag: "Subsidized Growth with Negative Margins",
        explanation:
          "Burning venture dollars on customer acquisition without viable gross margin expansion (>75% for software).",
      },
      {
        flag: "Missing Cohort Retention Curves",
        explanation:
          "Inability to demonstrate logo retention, net revenue retention (NRR), or pilot-to-contract conversion telemetry.",
      },
      {
        flag: "Superficial TAM Without Local Wedge",
        explanation:
          "Relying solely on speed without defensible distribution moats, specialized data gravity, or high switching costs.",
      },
    ],
    winningSignals: [
      "Strong customer reference calls and enterprise contract pipeline",
      "Disciplined burn multiple (< 1.2x net burn to new ARR)",
      "High net revenue retention in early customer cohorts",
    ],
  },
  sisfs: {
    thesisSummary:
      "Startup India Seed Fund Scheme (SISFS) provides statutory government support to DPIIT-recognized startups through partner incubators. Grants fund Proof of Concept (PoC) prototyping and trials with 0% equity dilution.",
    stageMatchNote:
      "Non-Dilutive Grants: Up to ₹20L PoC grant / ₹50L seed debt with 30-45 day incubator panel turnaround.",
    dealKillers: [
      {
        flag: "Ineligible Overhead or Marketing Expenditure",
        explanation:
          "Budgeting grant funds for sales, general advertising, or customer onboarding (strictly disallowed under GFR 2017).",
      },
      {
        flag: "Missing DPIIT Startup Recognition",
        explanation:
          "Failure to provide valid DIPP certificate number, MCA incorporation CIN, and audited utilization plan.",
      },
      {
        flag: "Commercialized Scaling Stage",
        explanation:
          "Requesting prototype grant funds for a product that is already fully commercialized and scaling revenues.",
      },
    ],
    winningSignals: [
      "Clear, allowable R&D milestone allocation (manpower, equipment, IP)",
      "Technical prototype feasibility with measurable validation metrics",
      "Strong alignment with preferred incubator's sector focus",
    ],
  },
};

export interface InvestorMatchModalProps {
  isOpen: boolean;
  fund: SyndicateFund | null;
  onClose: () => void;
  onRoastForFund?: (fund: SyndicateFund) => void;
  currency?: "inr" | "usd";
}

export function InvestorMatchModal({
  isOpen,
  fund,
  onClose,
  onRoastForFund,
  currency = "inr",
}: InvestorMatchModalProps) {
  // ESC key handler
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

  if (!fund) return null;

  const detail =
    FUND_THESIS_DETAILS[fund.id] ||
    FUND_THESIS_DETAILS.surge;

  const checkAmount = currency === "inr" ? fund.checkInr : fund.checkUsd;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
          />

          {/* Modal Card */}
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={EMIL_SPRINGS.drawerSlide}
            className="relative z-10 w-full max-w-2xl rounded-3xl bg-[#fcfaf7] border border-black/[0.1] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col my-8"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[#171513]/[0.08] p-6 bg-white shrink-0">
              <div className="flex items-start gap-4">
                <FundBrandMark fundId={fund.id} size={48} />
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="rounded-md bg-[#faf5ee] px-2.5 py-0.5 text-[10px] font-bold text-[#b15d37] border border-[#b15d37]/[0.15]">
                      {fund.badge}
                    </span>
                    <span className="text-xs font-bold text-[#107e3e] flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {fund.decisionSla}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-[#171513] tracking-tight">
                    {fund.name}
                  </h3>
                  <div className="mt-1 flex items-center gap-3 text-xs text-[#645d54]">
                    <span>
                      Check Size: <strong className="text-[#171513] font-mono">{checkAmount}</strong>
                    </span>
                    <span>•</span>
                    <span className="text-[#8a8276]">{fund.portfolioCount}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-xl p-1.5 text-[#8a8276] hover:bg-[#171513]/[0.06] hover:text-[#171513] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Partner Investment Thesis & Stage Match */}
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <Sparkles className="h-4 w-4 text-[#ff6b3d]" />
                  <h4 className="text-sm font-bold text-[#171513] uppercase tracking-wider">
                    Partner Investment Thesis & Stage Match
                  </h4>
                </div>
                <div className="rounded-2xl bg-white p-4 border border-[#171513]/[0.08] shadow-2xs space-y-3">
                  <p className="text-xs sm:text-sm text-[#4a453e] leading-relaxed">
                    {detail.thesisSummary}
                  </p>
                  <div className="rounded-xl bg-[#faf5ee] p-3 text-xs text-[#645d54] border border-[#b15d37]/[0.15]">
                    <strong className="text-[#b15d37]">Stage Alignment: </strong>
                    {detail.stageMatchNote}
                  </div>
                </div>
              </div>

              {/* Deal Killers & Fatal Red Flags */}
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <AlertTriangle className="h-4 w-4 text-[#e11d48]" />
                  <h4 className="text-sm font-bold text-[#171513] uppercase tracking-wider">
                    Deal Killers & Fatal Red Flags
                  </h4>
                </div>
                <div className="space-y-2.5">
                  {detail.dealKillers.map((dk, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-white p-3.5 border border-[#e11d48]/[0.18] shadow-2xs"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-[#e11d48] mb-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#e11d48]" />
                        <span>{dk.flag}</span>
                      </div>
                      <p className="text-xs text-[#645d54] leading-relaxed pl-3.5">
                        {dk.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Key Winning Signals */}
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#107e3e]" />
                  <h4 className="text-sm font-bold text-[#171513] uppercase tracking-wider">
                    High-Conviction Winning Signals
                  </h4>
                </div>
                <div className="rounded-2xl bg-white p-4 border border-[#171513]/[0.08] shadow-2xs">
                  <ul className="space-y-2">
                    {detail.winningSignals.map((signal, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs text-[#171513]"
                      >
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#107e3e]/10 text-[#107e3e] mt-0.5">
                          ✓
                        </span>
                        <span>{signal}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Modal Footer CTA */}
            <div className="border-t border-[#171513]/[0.08] p-5 bg-white shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-center sm:text-left">
                <span className="block text-xs font-bold text-[#171513]">
                  100% Free Partner Readiness Check
                </span>
                <span className="block text-[11px] text-[#8a8276]">
                  Evaluates your deck against {fund.name}&apos;s partner rubric. Zero credit card.
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onRoastForFund) {
                    onRoastForFund(fund);
                  }
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <span>Roast My Deck for {fund.name}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
