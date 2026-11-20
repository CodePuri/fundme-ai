"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Globe,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  RotateCcw,
  UploadCloud,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { SPRINGS, getSafeSpring, calculateTilt } from "./motion-primitives";
import { DIMENSIONS, type EvaluationDimension } from "./simulator-data";

export { DIMENSIONS, type EvaluationDimension };

const PRESET_SAMPLES = [
  { label: "tryfundme.in (FinTech)", url: "https://tryfundme.in", score: 86 },
  { label: "hyperagent.ai (B2B AI)", url: "https://hyperagent.ai", score: 84 },
  { label: "solardrive.io (Climate)", url: "https://solardrive.io", score: 79 },
];

export function InteractiveHeroSimulator() {
  const [activeTab, setActiveTab] = useState<"url" | "deck">("url");
  const [inputUrl, setInputUrl] = useState("https://tryfundme.in");
  const [stage, setStage] = useState<"idle" | "analyzing" | "diagnosed">("diagnosed");
  const [analysisProgress, setAnalysisProgress] = useState(100);
  const [displayScore, setDisplayScore] = useState(86);
  const [selectedDimension, setSelectedDimension] = useState<string>("economics");

  const runSimulation = (sampleUrl?: string) => {
    if (sampleUrl) {
      setInputUrl(sampleUrl);
    }
    setStage("analyzing");
    setAnalysisProgress(15);
    setDisplayScore(0);

    const step1 = setTimeout(() => setAnalysisProgress(45), 250);
    const step2 = setTimeout(() => setAnalysisProgress(80), 550);
    const step3 = setTimeout(() => {
      setAnalysisProgress(100);
      setStage("diagnosed");
      setDisplayScore(86);
    }, 850);

    return () => {
      clearTimeout(step1);
      clearTimeout(step2);
      clearTimeout(step3);
    };
  };

  // Animated score counter when entering diagnosed stage
  useEffect(() => {
    if (stage !== "diagnosed") return;
    let current = 0;
    const target = 86;
    const interval = setInterval(() => {
      current += 2;
      if (current >= target) {
        setDisplayScore(target);
        clearInterval(interval);
      } else {
        setDisplayScore(current);
      }
    }, 20);
    return () => clearInterval(interval);
  }, [stage]);

  const activeDimObj = DIMENSIONS.find((d) => d.id === selectedDimension) || DIMENSIONS[3];
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (cardRef.current && window.innerWidth >= 768) {
      setTilt(calculateTilt(e, cardRef.current, 3));
    }
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{ rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
      transition={SPRINGS.micro}
      style={{ transformStyle: "preserve-3d" }}
      className="w-full rounded-2xl bg-white p-5 sm:p-7 shadow-[0_12px_36px_-4px_rgba(18,15,11,0.07)] border border-[#171513]/[0.08]"
    >
      {/* Simulator Control Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#171513]/[0.06] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-[#107e3e] animate-pulse" />
            <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#b15d37]">
              VC Boom Dimension Simulator
            </span>
          </div>
          <h3 className="mt-0.5 text-base sm:text-lg font-bold text-[#171513] tracking-tight">
            Instant 7-Dimension VC Readiness Diagnosis
          </h3>
        </div>

        {/* Input Format Selector */}
        <div className="flex items-center rounded-xl bg-[#f6f1ea] p-1 border border-[#171513]/[0.05] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("url")}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === "url" ? "text-[#171513]" : "text-[#645d54] hover:text-[#171513]"
            }`}
          >
            {activeTab === "url" && (
              <motion.div
                layoutId="simulatorTabIndicator"
                className="absolute inset-0 bg-white rounded-lg shadow-sm border border-[#171513]/[0.06]"
                transition={SPRINGS.snappy}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" />
              Website URL
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("deck")}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === "deck" ? "text-[#171513]" : "text-[#645d54] hover:text-[#171513]"
            }`}
          >
            {activeTab === "deck" && (
              <motion.div
                layoutId="simulatorTabIndicator"
                className="absolute inset-0 bg-white rounded-lg shadow-sm border border-[#171513]/[0.06]"
                transition={SPRINGS.snappy}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              Pitch Deck PDF
            </span>
          </button>
        </div>
      </div>

      {/* Input Action Bar */}
      <div className="mt-4">
        {activeTab === "url" ? (
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                placeholder="https://yourstartup.com"
                className="w-full rounded-xl border border-[#171513]/[0.12] bg-[#fcfaf7] px-3.5 py-2.5 text-sm font-medium text-[#171513] placeholder:text-[#8a8276] focus:border-[#ff6b3d] focus:outline-none focus:ring-2 focus:ring-[#ff6b3d]/20 transition-all"
              />
            </div>
            <button
              type="button"
              onClick={() => runSimulation()}
              disabled={stage === "analyzing"}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#171513] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-[#2b2724] active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {stage === "analyzing" ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin" />
                  Evaluating...
                </>
              ) : (
                <>
                  <span>Simulate VC Diagnosis</span>
                  <ArrowRight className="h-4 w-4 text-[#ff6b3d]" />
                </>
              )}
            </button>
          </div>
        ) : (
          <div
            onClick={() => runSimulation()}
            className="group flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#171513]/[0.14] bg-[#fcfaf7] p-5 text-center cursor-pointer hover:border-[#ff6b3d]/50 hover:bg-[#fff9f6] transition-all"
          >
            <UploadCloud className="h-6 w-6 text-[#8a8276] group-hover:text-[#ff6b3d] transition-colors" />
            <p className="mt-2 text-xs sm:text-sm font-semibold text-[#171513]">
              Drag and drop pitch deck (PDF) or click to browse
            </p>
            <p className="mt-0.5 text-[11px] text-[#8a8276]">
              Simulates parsing 10-15 slides across team, traction, and unit metrics
            </p>
          </div>
        )}

        {/* Quick sample pills */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-[#645d54]">
          <span className="text-[11px] text-[#8a8276]">Try preset:</span>
          {PRESET_SAMPLES.map((sample) => (
            <button
              key={sample.url}
              type="button"
              onClick={() => runSimulation(sample.url)}
              className="rounded-md border border-[#171513]/[0.08] bg-[#f6f1ea] px-2 py-0.5 text-[11px] font-medium text-[#171513] hover:border-[#171513]/[0.2] transition-colors"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      {/* Analysis Progress State */}
      {stage === "analyzing" && (
        <div className="mt-6 rounded-xl bg-[#f6f1ea] p-6 text-center border border-[#171513]/[0.06]">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm border border-[#171513]/[0.08]">
            <Sparkles className="h-5 w-5 text-[#ff6b3d] animate-pulse" />
          </div>
          <h4 className="mt-3 text-sm font-bold text-[#171513]">
            Cross-Referencing Against 7 VC Investor Pillars
          </h4>
          <p className="mt-1 text-xs text-[#645d54]">
            Evaluating team proof, market expansion, wedge velocity & defensibility
          </p>
          <div className="mx-auto mt-4 max-w-xs overflow-hidden rounded-full bg-[#171513]/[0.08] h-2">
            <motion.div
              className="h-full bg-[#ff6b3d]"
              initial={{ width: 0 }}
              animate={{ width: `${analysisProgress}%` }}
              transition={{ ease: "easeOut", duration: 0.3 }}
            />
          </div>
        </div>
      )}

      {/* Diagnosed State Breakdown */}
      {stage === "diagnosed" && (
        <div className="mt-5 space-y-4">
          {/* Top Score Banner & Radial Meter */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 rounded-xl bg-[#faf5ee] p-4 sm:p-5 border border-[#b15d37]/[0.15]">
            <div className="sm:col-span-4 flex items-center justify-center sm:justify-start gap-4">
              {/* Radial Meter SVG */}
              <div className="relative h-20 w-20 flex-shrink-0">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                  {/* Background Track */}
                  <path
                    className="text-[#171513]/[0.08]"
                    strokeWidth="3.2"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  {/* Animated Score Progress */}
                  <motion.path
                    className="text-[#ff6b3d]"
                    strokeWidth="3.2"
                    strokeDasharray="100, 100"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    initial={{ strokeDashoffset: 100 }}
                    animate={{ strokeDashoffset: 100 - displayScore }}
                    transition={SPRINGS.gentle}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-extrabold text-[#171513] tracking-tight leading-none">
                    {displayScore}
                  </span>
                  <span className="text-[9px] font-semibold text-[#8a8276] uppercase tracking-wider">
                    /100
                  </span>
                </div>
              </div>

              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-[#107e3e]/[0.1] px-2 py-0.5 text-[10px] font-bold text-[#107e3e]">
                  <ShieldCheck className="h-3 w-3" />
                  Submission Ready
                </div>
                <h4 className="mt-1 text-sm font-bold text-[#171513]">Top 8% VC Readiness</h4>
                <p className="text-[11px] text-[#645d54]">
                  Exceeds tier-1 accelerator threshold
                </p>
              </div>
            </div>

            {/* Quick Strengths & Gap Box */}
            <div className="sm:col-span-8 flex flex-col justify-center gap-1.5 border-t sm:border-t-0 sm:border-l border-[#171513]/[0.08] sm:pl-4 pt-3 sm:pt-0">
              <div className="flex items-start gap-2 text-xs text-[#171513]">
                <CheckCircle2 className="h-4 w-4 text-[#107e3e] flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="font-semibold">Strength:</strong> Team Credibility (92/100) & Wedge Velocity (88/100) indicate immediate accelerator eligibility.
                </span>
              </div>
              <div className="flex items-start gap-2 text-xs text-[#171513]">
                <AlertTriangle className="h-4 w-4 text-[#b15d37] flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="font-semibold text-[#b15d37]">Pre-Filing Fix:</strong> Unit Economics (72/100) lacks customer payback evidence. Fix this before filing VC decks.
                </span>
              </div>
            </div>
          </div>

          {/* 7 Dimensions Interactive Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#645d54]">
                7 VC Evaluation Pillars
              </span>
              <span className="text-[11px] text-[#8a8276]">
                Click any pillar to inspect VC rationale
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DIMENSIONS.map((dim) => {
                const isSelected = dim.id === selectedDimension;
                return (
                  <button
                    key={dim.id}
                    type="button"
                    onClick={() => setSelectedDimension(dim.id)}
                    className={`flex items-center justify-between rounded-xl p-2.5 text-left transition-all border ${
                      isSelected
                        ? "border-[#171513] bg-[#f6f1ea] shadow-xs"
                        : "border-[#171513]/[0.06] bg-[#fcfaf7] hover:border-[#171513]/[0.15] hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={`h-2 w-2 rounded-full ${
                          dim.verdict === "Strong"
                            ? "bg-[#107e3e]"
                            : dim.verdict === "Ready"
                            ? "bg-[#ff6b3d]"
                            : "bg-[#b15d37]"
                        }`}
                      />
                      <span className="text-xs font-semibold text-[#171513]">{dim.name}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-[#171513]">{dim.score}/100</span>
                      <span
                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                          dim.verdict === "Strong"
                            ? "bg-[#107e3e]/[0.1] text-[#107e3e]"
                            : dim.verdict === "Ready"
                            ? "bg-[#ff6b3d]/[0.1] text-[#ff6b3d]"
                            : "bg-[#b15d37]/[0.1] text-[#b15d37]"
                        }`}
                      >
                        {dim.verdict}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Dimension Detail Inspector */}
          <div className="rounded-xl border border-[#171513]/[0.08] bg-[#fcfaf7] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#171513] flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 text-[#ff6b3d]" />
                {activeDimObj.name} Deep Dive
              </span>
              <span className="text-[11px] font-semibold text-[#8a8276]">
                Benchmark: {activeDimObj.benchmark}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#645d54]">{activeDimObj.detail}</p>
          </div>

          {/* Action Row */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => runSimulation()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#645d54] hover:text-[#171513] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Re-run Simulation
            </button>

            <Link
              href="/assessment"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[#e85b2e] active:scale-[0.98] transition-all"
            >
              <span>Get Full Deterministic Report (1st Filing Free)</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </motion.div>
  );
}
