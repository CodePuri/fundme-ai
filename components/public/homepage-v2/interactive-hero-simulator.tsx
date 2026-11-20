"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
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
  Sliders,
  Layers,
  TrendingUp,
} from "lucide-react";
import { SPRINGS, EMIL_SPRINGS, calculateTilt } from "./motion-primitives";
import {
  DIMENSIONS,
  type EvaluationDimension,
  PITCH_DECK_SLIDES,
  type PitchDeckSlide,
  STAGE_PRESETS,
  type StagePreset,
  DEFAULT_DIMENSIONS,
  type InvestorDimension,
} from "./simulator-data";

export {
  DIMENSIONS,
  type EvaluationDimension,
  PITCH_DECK_SLIDES,
  type PitchDeckSlide,
  STAGE_PRESETS,
  type StagePreset,
  DEFAULT_DIMENSIONS,
  type InvestorDimension,
};

const PRESET_SAMPLES = [
  { label: "tryfundme.in (FinTech)", url: "https://tryfundme.in", score: 86 },
  { label: "hyperagent.ai (B2B AI)", url: "https://hyperagent.ai", score: 84 },
  { label: "solardrive.io (Climate)", url: "https://solardrive.io", score: 79 },
];

export function InteractiveHeroSimulator() {
  const [activeTab, setActiveTab] = useState<"deck" | "url">("deck");
  const [inputUrl, setInputUrl] = useState("https://tryfundme.in");
  const [stage, setStage] = useState<"idle" | "analyzing" | "diagnosed">("diagnosed");
  const [analysisProgress, setAnalysisProgress] = useState(100);

  // Stage switcher state
  const [activeStage, setActiveStage] = useState<string>("pre-seed");

  // Pitch deck scrubber state
  const [activeSlide, setActiveSlide] = useState<number>(1);

  // Dynamic dimensions for live slider calibration
  const [dimensions, setDimensions] = useState<InvestorDimension[]>(DEFAULT_DIMENSIONS);
  const [selectedDimension, setSelectedDimension] = useState<string>("thesis");

  // Calculate overall weighted score reactively
  const computedScore = useMemo(() => {
    const totalWeight = dimensions.reduce((acc, d) => acc + (parseFloat(d.weight) || 15), 0);
    const weightedSum = dimensions.reduce(
      (acc, d) => acc + d.score * (parseFloat(d.weight) || 15),
      0
    );
    return Math.round(weightedSum / (totalWeight || 100));
  }, [dimensions]);

  const [displayScore, setDisplayScore] = useState<number>(computedScore);

  useEffect(() => {
    if (stage === "diagnosed") {
      setDisplayScore(computedScore);
    }
  }, [computedScore, stage]);

  const handleSlideSelect = (slideId: number) => {
    setActiveSlide(slideId);
  };

  const handleStageChange = (stageId: string) => {
    setActiveStage(stageId);
    const preset = STAGE_PRESETS.find((s) => s.id === stageId);
    if (!preset) return;

    // ponytail: stage baseline shifts applied with proportional delta, upgrade to ML series when batch > 1000
    const delta = preset.baseScore - 88;
    setDimensions((prev) =>
      prev.map((dim) => {
        const adjusted = Math.max(65, Math.min(99, dim.score + Math.round(delta * 0.35)));
        return { ...dim, score: adjusted };
      })
    );
  };

  const handleDimensionScoreChange = (dimId: string, val: number) => {
    setDimensions((prev) =>
      prev.map((d) => (d.id === dimId ? { ...d, score: val } : d))
    );
  };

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
      setDisplayScore(computedScore);
    }, 850);

    return () => {
      clearTimeout(step1);
      clearTimeout(step2);
      clearTimeout(step3);
    };
  };

  const currentStagePreset =
    STAGE_PRESETS.find((s) => s.id === activeStage) || STAGE_PRESETS[0];
  const activeSlideData =
    PITCH_DECK_SLIDES.find((s) => s.id === activeSlide) || PITCH_DECK_SLIDES[0];
  const activeDimObj =
    DIMENSIONS.find((d) => d.id === selectedDimension) || DIMENSIONS[0];

  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (cardRef.current && typeof window !== "undefined" && window.innerWidth >= 768) {
      setTilt(calculateTilt(e, cardRef.current, 2.5));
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
            onClick={() => setActiveTab("deck")}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === "deck" ? "text-[#171513]" : "text-[#645d54] hover:text-[#171513]"
            }`}
          >
            {activeTab === "deck" && (
              <motion.div
                layoutId="simulatorTabIndicator"
                className="absolute inset-0 bg-white rounded-lg shadow-xs border border-[#171513]/[0.06]"
                transition={EMIL_SPRINGS.pillSnap}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-[#ff6b3d]" />
              Pitch Deck Scrubber
            </span>
          </button>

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
                className="absolute inset-0 bg-white rounded-lg shadow-xs border border-[#171513]/[0.06]"
                transition={EMIL_SPRINGS.pillSnap}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" />
              Website URL
            </span>
          </button>
        </div>
      </div>

      {/* Target Stage Switcher Bar */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#faf5ee] p-3 border border-[#b15d37]/[0.12]">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#ff6b3d] flex-shrink-0" />
          <div>
            <span className="text-xs font-bold text-[#171513]">Target Funding Stage:</span>
            <span className="ml-1.5 text-xs font-medium text-[#645d54]">
              {currentStagePreset.label} • Target {currentStagePreset.targetRaise}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-white p-0.5 border border-[#171513]/[0.06]">
          {STAGE_PRESETS.map((preset) => {
            const isSelected = preset.id === activeStage;
            return (
              <motion.button
                key={preset.id}
                type="button"
                onClick={() => handleStageChange(preset.id)}
                whileTap={{ scale: 0.96 }}
                transition={EMIL_SPRINGS.tactileTap}
                className={`relative px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                  isSelected ? "text-[#171513]" : "text-[#645d54] hover:text-[#171513]"
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId="stagePresetIndicator"
                    className="absolute inset-0 bg-[#f6f1ea] rounded-md border border-[#171513]/[0.08]"
                    transition={EMIL_SPRINGS.pillSnap}
                  />
                )}
                <span className="relative z-10">{preset.label.split(" ")[0]}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Input Action Bar for URL mode */}
      {activeTab === "url" && (
        <div className="mt-4">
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
            <motion.button
              type="button"
              onClick={() => runSimulation()}
              disabled={stage === "analyzing"}
              whileTap={{ scale: 0.98 }}
              transition={EMIL_SPRINGS.tactileTap}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#171513] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#2b2724] transition-all disabled:opacity-50"
            >
              {stage === "analyzing" ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin text-[#ff6b3d]" />
                  <span>Evaluating...</span>
                </>
              ) : (
                <>
                  <span>Simulate VC Diagnosis</span>
                  <ArrowRight className="h-4 w-4 text-[#ff6b3d]" />
                </>
              )}
            </motion.button>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-[#645d54]">
            <span className="text-[11px] text-[#8a8276]">Try preset:</span>
            {PRESET_SAMPLES.map((sample) => (
              <motion.button
                key={sample.url}
                type="button"
                onClick={() => runSimulation(sample.url)}
                whileTap={{ scale: 0.96 }}
                transition={EMIL_SPRINGS.tactileTap}
                className="rounded-md border border-[#171513]/[0.08] bg-[#f6f1ea] px-2 py-0.5 text-[11px] font-medium text-[#171513] hover:border-[#171513]/[0.2] transition-colors"
              >
                {sample.label}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Analysis Progress State */}
      {stage === "analyzing" && (
        <div className="mt-6 rounded-xl bg-[#f6f1ea] p-6 text-center border border-[#171513]/[0.06]">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-xs border border-[#171513]/[0.08]">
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

      {/* Diagnosed Simulator Body */}
      {stage === "diagnosed" && (
        <div className="mt-5 space-y-4">
          {/* Top Score Banner & Reactive Radial Meter */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 rounded-xl bg-[#faf5ee] p-4 sm:p-5 border border-[#b15d37]/[0.15]">
            <div className="sm:col-span-4 flex items-center justify-center sm:justify-start gap-4">
              {/* Radial Meter SVG with Emil Springs */}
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
                  {/* Animated Score Progress via EMIL_SPRINGS.gaugeSpring */}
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
                    transition={EMIL_SPRINGS.gaugeSpring}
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
                  {displayScore >= 90
                    ? "Top 3% Tier-1 Ready"
                    : displayScore >= 80
                    ? "Submission Ready"
                    : "Needs Calibration"}
                </div>
                <h4 className="mt-1 text-sm font-bold text-[#171513]">
                  {displayScore >= 90
                    ? "Tier-1 Partner Syndicate"
                    : displayScore >= 80
                    ? "Top 8% VC Readiness"
                    : "Pre-Filing Optimization"}
                </h4>
                <p className="text-[11px] text-[#645d54]">
                  {displayScore >= 80
                    ? "Exceeds tier-1 accelerator threshold"
                    : "Adjust slides below to boost signal"}
                </p>
              </div>
            </div>

            {/* Quick Strengths & Gap Box */}
            <div className="sm:col-span-8 flex flex-col justify-center gap-1.5 border-t sm:border-t-0 sm:border-l border-[#171513]/[0.08] sm:pl-4 pt-3 sm:pt-0">
              <div className="flex items-start gap-2 text-xs text-[#171513]">
                <CheckCircle2 className="h-4 w-4 text-[#107e3e] flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="font-semibold">Key Strengths:</strong>{" "}
                  {currentStagePreset.strengths.join(", ")} align with top-quartile filings.
                </span>
              </div>
              <div className="flex items-start gap-2 text-xs text-[#171513]">
                <AlertTriangle className="h-4 w-4 text-[#b15d37] flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="font-semibold text-[#b15d37]">Pre-Filing Check:</strong>{" "}
                  {displayScore < 85
                    ? "Unit Economics & Customer Payback evidence need concrete verified metric tables before partner submission."
                    : "All 5 core deck pillars satisfy YC, Surge, and Techstars compliance benchmarks."}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Pitch Deck Scrubber Section */}
          <div className="space-y-2.5 rounded-xl border border-[#171513]/[0.08] bg-[#fcfaf7] p-3.5 sm:p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#ff6b3d]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#171513]">
                  Pitch Deck Scrubber (Slide {activeSlide} of 5)
                </span>
              </div>
              <span className="text-[11px] text-[#8a8276] hidden sm:inline">
                Click slides to scrub VC inspection
              </span>
            </div>

            {/* 5 Slide Scrubber Bar */}
            <div className="grid grid-cols-5 gap-1.5 p-1 rounded-xl bg-[#f6f1ea] border border-[#171513]/[0.05]">
              {PITCH_DECK_SLIDES.map((slide) => {
                const isCurrent = slide.id === activeSlide;
                return (
                  <motion.button
                    key={slide.id}
                    type="button"
                    onClick={() => handleSlideSelect(slide.id)}
                    whileTap={{ scale: 0.96 }}
                    transition={EMIL_SPRINGS.tactileTap}
                    className={`relative rounded-lg px-1.5 py-1.5 text-center transition-all ${
                      isCurrent
                        ? "bg-white shadow-xs text-[#171513] font-bold border border-[#171513]/[0.08]"
                        : "text-[#645d54] hover:text-[#171513] hover:bg-white/60 font-medium"
                    }`}
                  >
                    <div className="text-[10px] sm:text-[11px] tracking-tight truncate">
                      {slide.title.replace(/^\d+\.\s*/, "")}
                    </div>
                    <div className="text-[8px] sm:text-[9px] font-semibold text-[#8a8276] uppercase">
                      {slide.category}
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Active Slide Inspection Card */}
            <motion.div
              key={activeSlideData.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRINGS.snappy}
              className="rounded-lg border border-[#171513]/[0.08] bg-white p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#171513] text-white px-2 py-0.5 text-[10px] font-bold">
                    Slide {activeSlideData.id}
                  </span>
                  <span className="text-xs font-bold text-[#171513]">
                    {activeSlideData.category}
                  </span>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    activeSlideData.investorSignal === "Exceptional"
                      ? "bg-[#107e3e]/[0.12] text-[#107e3e]"
                      : activeSlideData.investorSignal === "High"
                      ? "bg-[#ff6b3d]/[0.12] text-[#ff6b3d]"
                      : "bg-[#b15d37]/[0.12] text-[#b15d37]"
                  }`}
                >
                  Signal: {activeSlideData.investorSignal}
                </span>
              </div>

              <h4 className="text-xs sm:text-sm font-bold text-[#171513] tracking-tight">
                {activeSlideData.headline}
              </h4>

              <p className="text-xs text-[#645d54] leading-relaxed">
                {activeSlideData.snippet}
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-[#171513]/[0.06]">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm sm:text-base font-extrabold text-[#171513]">
                    {activeSlideData.keyMetric}
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-[#8a8276]">
                    {activeSlideData.metricLabel}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium text-[#107e3e]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Audited Metric</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Dynamic Dimension Calibration Sliders */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#ff6b3d]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#645d54]">
                  Interactive Dimension Sliders
                </span>
              </div>
              <span className="text-[11px] text-[#8a8276]">
                Drag sliders to simulate score shift
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {dimensions.slice(0, 4).map((dim) => (
                <div
                  key={dim.id}
                  className="rounded-xl border border-[#171513]/[0.06] bg-[#fcfaf7] p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#171513]">{dim.name}</span>
                    <span className="font-bold text-[#ff6b3d]">{dim.score}/100</span>
                  </div>
                  <input
                    type="range"
                    min="60"
                    max="100"
                    value={dim.score}
                    onChange={(e) => handleDimensionScoreChange(dim.id, Number(e.target.value))}
                    className="w-full accent-[#ff6b3d] cursor-pointer h-1.5 bg-[#171513]/[0.08] rounded-lg"
                  />
                  <div className="flex items-center justify-between text-[10px] text-[#8a8276]">
                    <span>Weight: {dim.weight}</span>
                    <span className="truncate max-w-[150px]">{dim.verdict}</span>
                  </div>
                </div>
              ))}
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
                  <motion.button
                    key={dim.id}
                    type="button"
                    onClick={() => setSelectedDimension(dim.id)}
                    whileTap={{ scale: 0.98 }}
                    transition={EMIL_SPRINGS.tactileTap}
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
                  </motion.button>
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
            <motion.button
              type="button"
              onClick={() => runSimulation()}
              whileTap={{ scale: 0.97 }}
              transition={EMIL_SPRINGS.tactileTap}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#645d54] hover:text-[#171513] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Re-run Simulation
            </motion.button>

            <Link
              href="/assessment"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all"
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
