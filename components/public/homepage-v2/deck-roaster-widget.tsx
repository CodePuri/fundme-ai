"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Flame,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  FileText,
  Zap,
  Upload,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { EMIL_SPRINGS, triggerConfettiBurst } from "./motion-primitives";
import { SECTOR_ARCHETYPES, type SectorArchetype } from "./deck-roaster-archetypes";

interface DeckRoasterWidgetProps {
  onClaimFreeFiling?: () => void;
  prefilledInput?: string;
}

type LiveSlideTeardown = {
  slideIndex: number;
  title: string;
  grade: "strong" | "weak" | "fatal";
  vcCritique: string;
  rewritePrompt: string;
};

type LiveBlindSpot = {
  id: string;
  title: string;
  critique: string;
  severity: string;
};

type LiveRoastState = {
  target: string;
  startupName: string;
  persisted: boolean;
  persistenceWarning: string | null;
  claimToken: string | null;
  shareUrl: string | null;
  claimUrl: string | null;
  readinessScore: number;
  verdict: string;
  fatalBlindSpots: LiveBlindSpot[];
  slideTeardowns: LiveSlideTeardown[];
  aiModel: string;
};

function looksLikeWebsiteOrLink(raw: string): boolean {
  const trimmed = raw.trim();
  return /^https?:\/\//i.test(trimmed) || (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(trimmed) && !trimmed.includes(" "));
}

export function DeckRoasterWidget({
  onClaimFreeFiling,
  prefilledInput,
}: DeckRoasterWidgetProps) {
  const shouldReduceMotion = useSafeReducedMotion();
  const [selectedSector, setSelectedSector] = useState<SectorArchetype["id"]>("b2b-saas");
  const [activeSlideId, setActiveSlideId] = useState<string>("problem");
  const [fixedSlides, setFixedSlides] = useState<Record<string, boolean>>({});
  const [scannedKey, setScannedKey] = useState<string>("");
  const [retryNonce, setRetryNonce] = useState<number>(0);
  const [liveRoast, setLiveRoast] = useState<LiveRoastState | null>(null);
  const [liveError, setLiveError] = useState<{ message: string; requiresVerification: boolean } | null>(null);
  const [activeLiveSlideIndex, setActiveLiveSlideIndex] = useState<number>(0);
  const lastAttemptKeyRef = useRef<string>("");

  const trimmedPrefill = (prefilledInput || "").trim();
  const activeAttemptKey = trimmedPrefill ? `${trimmedPrefill}::${retryNonce}` : "";
  const isScanning = Boolean(activeAttemptKey && scannedKey !== activeAttemptKey);

  useEffect(() => {
    const trimmed = (prefilledInput || "").trim();
    if (!trimmed) return;
    const attemptKey = `${trimmed}::${retryNonce}`;
    if (lastAttemptKeyRef.current === attemptKey) return;
    lastAttemptKeyRef.current = attemptKey;

    let cancelled = false;

    const payload = looksLikeWebsiteOrLink(trimmed)
      ? { websiteUrl: trimmed, sector: selectedSector }
      : { startupSummary: trimmed, sector: selectedSector };

    const roastPromise = fetch("/api/roast", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then(async (res) => {
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        const message = data?.error || "Could not analyze that startup link.";
        const err = new Error(message) as Error & { requiresVerification?: boolean };
        err.requiresVerification = res.status === 400 && /verification/i.test(message);
        throw err;
      }
      return data;
    });

    toast.promise(roastPromise, {
      id: "inline-deck-roast",
      loading: "Auditing website and pitch narrative...",
      success: (data) => `Roast ready: ${data.readinessScore}/100 (${data.verdict})`,
      error: (err) => (err instanceof Error ? err.message : "Could not analyze that startup link."),
    });

    roastPromise
      .then((data) => {
        if (cancelled) return;
        setLiveError(null);
        setLiveRoast({
          target: data.target || trimmed,
          startupName: data.startupName || trimmed,
          persisted: data.persisted !== false,
          persistenceWarning: data.persistenceWarning || null,
          claimToken: data.claimToken ?? null,
          shareUrl: data.shareUrl ?? null,
          claimUrl: data.claimUrl ?? null,
          readinessScore: data.readinessScore,
          verdict: data.verdict,
          fatalBlindSpots: Array.isArray(data.fatalBlindSpots) ? data.fatalBlindSpots : [],
          slideTeardowns: Array.isArray(data.slideTeardowns) ? data.slideTeardowns : [],
          aiModel: data.aiModel || "deterministic-baseline",
        });
        setActiveLiveSlideIndex(0);
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Unable to roast that input.";
        const requiresVerification = Boolean((err as { requiresVerification?: boolean })?.requiresVerification);
        setLiveRoast(null);
        setLiveError({ message, requiresVerification });
        if (requiresVerification) {
          onClaimFreeFiling?.();
        }
      })
      .finally(() => {
        if (!cancelled) setScannedKey(attemptKey);
      });

    return () => {
      cancelled = true;
    };
  }, [prefilledInput, retryNonce, selectedSector, onClaimFreeFiling]);

  const currentArchetype =
    SECTOR_ARCHETYPES.find((a) => a.id === selectedSector) ?? SECTOR_ARCHETYPES[0];
  const activeSlides = currentArchetype.slides;
  const activeSlide =
    activeSlides.find((s) => s.id === activeSlideId) ?? activeSlides[0];

  const baseScore = 44;
  const fixedBonus = Object.entries(fixedSlides).reduce((sum, [id, isFixed]) => {
    if (!isFixed) return sum;
    const slide = activeSlides.find((s) => s.id === id);
    return sum + (slide ? slide.scoreBonus : 0);
  }, 0);
  const simulatedScore = Math.min(100, baseScore + fixedBonus);
  const currentScore = liveRoast ? liveRoast.readinessScore : liveError ? 0 : simulatedScore;
  const appliedFixCount = Object.values(fixedSlides).filter(Boolean).length;
  const remainingBlindspots = Math.max(0, activeSlides.length - appliedFixCount);

  const handleSectorChange = (sectorId: SectorArchetype["id"]) => {
    setSelectedSector(sectorId);
    setFixedSlides({});
    const arch = SECTOR_ARCHETYPES.find((a) => a.id === sectorId);
    if (arch) {
      setActiveSlideId(arch.slides[0].id);
      toast.success(`Switched to ${arch.name} teardown benchmark`, {
        id: "sector-benchmark-switch",
        description: arch.tagline,
      });
    }
  };

  const toggleFix = (slideId: string) => {
    const nextState = !fixedSlides[slideId];
    setFixedSlides((prev) => ({ ...prev, [slideId]: nextState }));

    if (nextState) {
      triggerConfettiBurst();
      toast.success(`Slide ${activeSlide.slideNumber} rewritten!`, {
        id: `slide-rewrite-${activeSlide.id}`,
        description: `Readiness score increased to ${Math.min(
          100,
          baseScore + fixedBonus + activeSlide.scoreBonus
        )}/100.`,
      });
    } else {
      toast("Reverted to unedited founder pitch.", {
        id: `slide-rewrite-${activeSlide.id}`,
      });
    }
  };

  const activeLiveSlide = liveRoast?.slideTeardowns[activeLiveSlideIndex] ?? null;

  return (
    <section id="roast" className="py-20 sm:py-28 bg-[#fcfaf7] border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Section Heading */}
        <div className="mx-auto max-w-3xl text-center mb-10 sm:mb-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ff6b3d]/20 bg-[#ff6b3d]/[0.08] px-3.5 py-1 text-xs font-bold text-[#ff6b3d] mb-4">
            <Flame className="h-3.5 w-3.5" />
            <span>{liveRoast ? "Live Partner Teardown" : "Interactive Teardown Benchmark"}</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            See what VCs think in the first 60 seconds.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            Every day, good startups get rejected because their deck triggers fatal investor red flags. Click through the 5 critical slides below or upload your PDF deck for a live slide-by-slide teardown.
          </p>
        </div>

        {/* Prefilled input banner if founder submitted from hero */}
        {trimmedPrefill && (
          <div className="mb-8 mx-auto max-w-2xl rounded-2xl bg-white border border-[#ff6b3d]/30 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ff6b3d]/10 text-[#ff6b3d] shrink-0">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#8a8276] block">
                  Active Analysis Target
                </span>
                <span className="text-xs sm:text-sm font-mono font-bold text-[#171513] truncate block">
                  {trimmedPrefill}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isScanning ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff6b3d]/10 px-3 py-1 text-xs font-bold text-[#ff6b3d]">
                  <Sparkles className="h-3.5 w-3.5 animate-spin" />
                  <span>Analyzing...</span>
                </span>
              ) : liveError ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e84b3c]/10 px-3 py-1 text-xs font-bold text-[#e84b3c]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>{liveError.requiresVerification ? "Verification Required" : "Could Not Read URL"}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#107e3e]/10 px-3 py-1 text-xs font-bold text-[#107e3e]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Live Teardown Ready</span>
                </span>
              )}
            </div>
          </div>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Sector Archetype Segmented Control */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 rounded-2xl bg-white border border-[#171513]/[0.08] shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8a8276] px-2">
                Sector Teardown Archetype:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {SECTOR_ARCHETYPES.map((arch) => {
                  const isSelected = selectedSector === arch.id && !liveRoast && !liveError;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => handleSectorChange(arch.id)}
                      className={`relative min-h-11 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#171513] text-white shadow-xs"
                          : "text-[#645d54] hover:text-[#171513] hover:bg-[#171513]/[0.04]"
                      }`}
                    >
                      {arch.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {liveError ? (
              <div
                role="alert"
                className="rounded-3xl bg-white border border-[#e84b3c]/30 p-6 sm:p-8 shadow-[0_16px_40px_rgba(18,15,11,0.06)] space-y-5"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e84b3c]/10 text-[#e84b3c] shrink-0">
                    <AlertTriangle className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#171513]">
                      {liveError.requiresVerification
                        ? "Complete Bot Verification to Roast Live URLs"
                        : "Could Not Extract Content From That Link"}
                    </h3>
                    <p className="mt-1 text-sm text-[#645d54] leading-relaxed">
                      {liveError.message}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClaimFreeFiling}
                    className="min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff6b3d] px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] transition-all cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Upload PDF Pitch Deck</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRetryNonce((n) => n + 1)}
                    className="min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl border border-[#171513]/[0.15] bg-white px-4 py-3 text-xs font-bold text-[#171513] hover:bg-[#171513]/[0.04] transition-all cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Retry URL</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveError(null)}
                    className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-3 text-xs font-semibold text-[#645d54] hover:text-[#171513] transition-colors cursor-pointer"
                  >
                    <span>View Benchmark Examples</span>
                  </button>
                </div>
              </div>
            ) : liveRoast && activeLiveSlide ? (
              <>
                {/* Live Slide Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                  {liveRoast.slideTeardowns.map((slide, idx) => {
                    const isActive = idx === activeLiveSlideIndex;
                    return (
                      <button
                        key={`${slide.slideIndex}-${idx}`}
                        type="button"
                        onClick={() => setActiveLiveSlideIndex(idx)}
                        className={`relative min-h-11 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                          isActive
                            ? "bg-[#171513] text-white shadow-sm"
                            : "bg-white text-[#645d54] border border-[#171513]/[0.08] hover:border-[#171513]/[0.2] hover:text-[#171513]"
                        }`}
                      >
                        <span>Slide {slide.slideIndex}: {slide.title}</span>
                        <span
                          className={`h-2 w-2 rounded-full ${
                            slide.grade === "strong"
                              ? "bg-[#107e3e]"
                              : slide.grade === "fatal"
                                ? "bg-[#e84b3c]"
                                : "bg-[#ff6b3d]"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Live Teardown Card */}
                <div className="rounded-3xl bg-white border border-[#171513]/[0.09] p-6 sm:p-8 shadow-[0_16px_40px_rgba(18,15,11,0.06)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#171513]/[0.08]">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff6b3d]/10 text-xs font-bold text-[#ff6b3d]">
                        #{activeLiveSlide.slideIndex}
                      </span>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-[#171513]">
                          {activeLiveSlide.title}
                        </h3>
                        <p className="text-xs text-[#8a8276] font-medium">
                          {liveRoast.startupName} • Model: {liveRoast.aiModel}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${
                          activeLiveSlide.grade === "strong"
                            ? "bg-[#107e3e]/10 text-[#107e3e]"
                            : activeLiveSlide.grade === "fatal"
                              ? "bg-[#e84b3c]/10 text-[#e84b3c]"
                              : "bg-[#ff6b3d]/10 text-[#ff6b3d]"
                        }`}
                      >
                        {activeLiveSlide.grade}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLiveRoast(null)}
                        className="text-xs font-semibold text-[#645d54] hover:text-[#171513] underline cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 space-y-5">
                    <div className="rounded-2xl bg-[#fff7f5] border border-[#ff6b3d]/20 p-5">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[#ff6b3d] mb-2 uppercase tracking-wider">
                        <Flame className="h-4 w-4" />
                        <span>Partner Critique</span>
                      </div>
                      <p className="text-sm sm:text-base text-[#171513] leading-relaxed">
                        {activeLiveSlide.vcCritique}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f5fff7] border border-[#107e3e]/20 p-5">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[#107e3e] mb-2 uppercase tracking-wider">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Recommended Fix</span>
                      </div>
                      <p className="text-sm sm:text-base text-[#171513] leading-relaxed font-medium">
                        {activeLiveSlide.rewritePrompt}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Slide Navigation Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                  {activeSlides.map((slide) => {
                    const isActive = slide.id === activeSlideId;
                    const isFixed = !!fixedSlides[slide.id];
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActiveSlideId(slide.id)}
                        className={`relative min-h-11 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                          isActive
                            ? "bg-[#171513] text-white shadow-sm"
                            : "bg-white text-[#645d54] border border-[#171513]/[0.08] hover:border-[#171513]/[0.2] hover:text-[#171513]"
                        }`}
                      >
                        <span>Slide {slide.slideNumber}: {slide.title}</span>
                        {isFixed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#107e3e]" />
                        ) : (
                          <span className="h-2 w-2 rounded-full bg-[#ff6b3d]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Benchmark Teardown Card */}
                <div className="rounded-3xl bg-white border border-[#171513]/[0.09] p-6 sm:p-8 shadow-[0_16px_40px_rgba(18,15,11,0.06)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#171513]/[0.08]">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff6b3d]/10 text-xs font-bold text-[#ff6b3d]">
                        #{activeSlide.slideNumber}
                      </span>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-[#171513]">
                          {activeSlide.title}
                        </h3>
                        <p className="text-xs text-[#8a8276] font-medium">
                          Category: {activeSlide.category} • {currentArchetype.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#e84b3c]/10 px-2.5 py-1 text-[11px] font-bold text-[#e84b3c]">
                        <AlertTriangle className="h-3 w-3" />
                        {activeSlide.redFlagCount} Red Flags
                      </span>
                    </div>
                  </div>

                  {isScanning && (
                    <div className="mt-4 rounded-xl bg-[#ff6b3d]/10 border border-[#ff6b3d]/20 p-3 text-center">
                      <span className="text-xs font-bold text-[#ff6b3d] flex items-center justify-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 animate-spin" />
                        Analyzing pitch narrative against partner evaluation rubric...
                      </span>
                    </div>
                  )}

                  <div className="mt-6 space-y-6">
                    <div className="rounded-2xl bg-[#fcfaf7] border border-[#171513]/[0.06] p-5">
                      <div className="flex items-center justify-between text-xs font-bold text-[#8a8276] mb-2 uppercase tracking-wider">
                        <span>What You Wrote in the Deck</span>
                        <span className="text-[#e84b3c]">Wishful Thinking</span>
                      </div>
                      <p className="text-sm sm:text-base font-semibold text-[#171513] italic">
                        &ldquo;{activeSlide.founderClaim}&rdquo;
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#fff7f5] border border-[#ff6b3d]/20 p-5">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[#ff6b3d] mb-2 uppercase tracking-wider">
                        <Flame className="h-4 w-4" />
                        <span>What VCs Say Behind Closed Doors</span>
                      </div>
                      <p className="text-sm sm:text-base text-[#171513] leading-relaxed">
                        {activeSlide.partnerRoast}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f5fff7] border border-[#107e3e]/20 p-5">
                      <div className="flex items-center justify-between text-xs font-extrabold text-[#107e3e] mb-2 uppercase tracking-wider">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" />
                          The Fix That Gets Term Sheets
                        </span>
                        <span>+{activeSlide.scoreBonus}% Score</span>
                      </div>
                      <p className="text-sm sm:text-base text-[#171513] leading-relaxed font-medium">
                        {activeSlide.highConvictionFix}
                      </p>

                      <div className="mt-4 pt-3 border-t border-[#107e3e]/15 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-[#645d54]">
                          {fixedSlides[activeSlide.id]
                            ? "Fix currently applied in simulation"
                            : "Test how this fix elevates your score"}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleFix(activeSlide.id)}
                          className={`min-h-11 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                            fixedSlides[activeSlide.id]
                              ? "bg-[#107e3e] text-white shadow-xs"
                              : "bg-white text-[#107e3e] border border-[#107e3e]/30 hover:bg-[#107e3e]/10"
                          }`}
                        >
                          {fixedSlides[activeSlide.id] ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Applied (+{activeSlide.scoreBonus} pts)</span>
                            </>
                          ) : (
                            <>
                              <Zap className="h-3.5 w-3.5" />
                              <span>Apply Fix (+{activeSlide.scoreBonus} pts)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Column (4 cols): Dynamic Partner Readiness Dial & Direct Action */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl bg-white border border-[#171513]/[0.09] p-6 sm:p-7 shadow-[0_16px_40px_rgba(18,15,11,0.06)] text-center">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a8276] block mb-2">
                {liveRoast ? "Live Partner Score" : liveError ? "Submission Blocked" : "Benchmark Partner Score"}
              </span>
              <h4 className="text-xl font-extrabold text-[#171513]">
                {liveRoast
                  ? liveRoast.verdict
                  : liveError
                    ? "PDF Deck or Summary Needed"
                    : "Partner Memo Readiness"}
              </h4>

              {/* Radial Gauge */}
              <div className="relative mx-auto my-6 flex h-40 w-40 items-center justify-center">
                <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#f1ede7"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke={
                      liveError
                        ? "#e84b3c"
                        : currentScore >= 80
                          ? "#107e3e"
                          : currentScore >= 65
                            ? "#ff9900"
                            : "#ff6b3d"
                    }
                    strokeWidth="8"
                    strokeDasharray={251.2}
                    fill="transparent"
                    strokeLinecap="round"
                    initial={{ strokeDashoffset: 251.2 }}
                    animate={{
                      strokeDashoffset: 251.2 - (251.2 * currentScore) / 100,
                    }}
                    transition={shouldReduceMotion ? { duration: 0 } : EMIL_SPRINGS.gaugeSpring}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-extrabold tracking-tight text-[#171513]">
                    {liveError ? "--" : currentScore}
                  </span>
                  <span className="text-[11px] font-bold uppercase text-[#8a8276]">
                    / 100 pts
                  </span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="mb-6">
                {liveError ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e84b3c]/10 px-3.5 py-1 text-xs font-bold text-[#e84b3c]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{liveError.requiresVerification ? "Bot Check Required" : "Unreadable URL"}</span>
                  </div>
                ) : liveRoast ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ff6b3d]/10 px-3.5 py-1 text-xs font-bold text-[#ff6b3d]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{liveRoast.fatalBlindSpots.length} Gaps Identified</span>
                  </div>
                ) : currentScore >= 80 ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#107e3e]/10 px-3.5 py-1 text-xs font-bold text-[#107e3e]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Partner Meeting Ready</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ff6b3d]/10 px-3.5 py-1 text-xs font-bold text-[#ff6b3d]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{remainingBlindspots} Critical Blindspots Remain</span>
                  </div>
                )}
              </div>

              {liveRoast ? (
                <div className="space-y-3 text-left mb-6">
                  {liveRoast.fatalBlindSpots.slice(0, 3).map((spot) => (
                    <div
                      key={spot.id}
                      className="rounded-xl bg-[#fff7f5] border border-[#ff6b3d]/20 p-3 text-xs text-[#171513]"
                    >
                      <strong className="block text-[#e84b3c] mb-0.5">{spot.title}</strong>
                      <span className="text-[#645d54]">{spot.critique}</span>
                    </div>
                  ))}
                  {!liveRoast.persisted && liveRoast.persistenceWarning && (
                    <p className="text-[11px] text-[#8a8276]">{liveRoast.persistenceWarning}</p>
                  )}
                </div>
              ) : liveError ? (
                <p className="text-xs text-[#645d54] leading-relaxed mb-6">
                  {liveError.message}
                </p>
              ) : (
                <p className="text-xs text-[#645d54] leading-relaxed mb-6">
                  {currentScore >= 80
                    ? "Your narrative meets the institutional bar. Investors pass the memo to investment committee."
                    : "Decks scoring under 75 get passed on within 2 minutes. Fix the red flags to unlock partner intros."}
                </p>
              )}

              {/* Primary CTA */}
              {liveRoast ? (
                <div className="space-y-2.5">
                  <Link
                    href={liveRoast.claimUrl || "/sign-up?redirect_url=%2Fapp%2Fpreview"}
                    className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff6b3d] px-5 py-3.5 text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all"
                  >
                    <span>Claim Full Report &amp; Matches</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={onClaimFreeFiling}
                    className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl border border-[#171513]/[0.15] bg-white px-4 py-2.5 text-xs font-bold text-[#171513] hover:bg-[#171513]/[0.04] transition-all cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload PDF Deck for Slide Roast</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onClaimFreeFiling}
                  className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff6b3d] px-5 py-3.5 text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>Upload PDF &amp; Grill Entire Deck</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              <span className="block mt-3 text-[11px] text-[#8a8276]">
                100% Free • No credit card required • NDA protected
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
