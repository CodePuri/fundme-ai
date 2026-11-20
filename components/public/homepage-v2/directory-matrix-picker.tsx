"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Layers,
  Award,
  TrendingUp,
  Landmark,
  Clock,
  FileCheck,
  Search,
  X,
  Zap,
} from "lucide-react";
import {
  SPRINGS,
  EMIL_SPRINGS,
  calculateSavings,
  triggerConfettiBurst,
} from "./motion-primitives";
import {
  SUBMISSION_CATEGORIES,
  MATRIX_PACK_PRESETS,
  type SubmissionCategory,
  type Destination,
  type MatrixPackPreset,
} from "./matrix-picker-data";
import { ProgramMark } from "@/components/public/homepage/program-mark";

export {
  SUBMISSION_CATEGORIES,
  MATRIX_PACK_PRESETS,
  type SubmissionCategory,
  type Destination,
  type MatrixPackPreset,
};

// Curated 4 fundraising pillars: Top Accelerators, Startup Directories, Seed VCs, Government Grants
const CATEGORY_ICONS: Record<string, React.ElementType> = {
  directories: Layers,
  accelerators: Award,
  vcs: TrendingUp,
  grants: Landmark,
};

export function DirectoryMatrixPicker() {
  const [activeCategory, setActiveCategory] = useState<string>("directories");
  const [activePresetId, setActivePresetId] = useState<string | null>("seed-surge");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Initialize with the 15 destinations of the default preset
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    const defaultPreset = MATRIX_PACK_PRESETS[0];
    return new Set<string>(defaultPreset ? defaultPreset.targetIds : []);
  });

  const toggleDestination = (id: string, e?: React.MouseEvent) => {
    setActivePresetId(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
        if (next.size === 15) {
          triggerConfettiBurst(e?.clientX, e?.clientY);
        }
      }
      return next;
    });
  };

  const handleSelectPreset = (preset: MatrixPackPreset, e?: React.MouseEvent) => {
    setSelectedIds(new Set(preset.targetIds));
    setActivePresetId(preset.id);
    triggerConfettiBurst(e?.clientX, e?.clientY);
  };

  const selectAll = () => {
    setActivePresetId(null);
    const all = new Set<string>();
    SUBMISSION_CATEGORIES.forEach((cat) => {
      cat.destinations.forEach((d) => all.add(d.id));
    });
    setSelectedIds(all);
  };

  const clearAll = () => {
    setActivePresetId(null);
    setSelectedIds(new Set());
  };

  const currentCategory =
    SUBMISSION_CATEGORIES.find((c) => c.id === activeCategory) || SUBMISSION_CATEGORIES[0];

  const totalDestinationsCount = SUBMISSION_CATEGORIES.reduce(
    (acc, cat) => acc + cat.destinations.length,
    0
  );
  const selectedCount = selectedIds.size;

  // Real-time founder savings computed using standard benchmark
  const savings = calculateSavings(selectedCount);

  // Dynamic reach calculation with 450,000+ benchmark anchor
  const totalReachFormatted =
    selectedCount >= 15
      ? "450,000+ investors, angels & makers reached"
      : `${(selectedCount * 30000).toLocaleString()}+ investors, angels & makers reached`;

  const filteredDestinations = currentCategory.destinations.filter((dest) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      dest.name.toLowerCase().includes(q) ||
      dest.description.toLowerCase().includes(q) ||
      dest.tag.toLowerCase().includes(q) ||
      dest.reach.toLowerCase().includes(q)
    );
  });

  return (
    <section className="relative w-full py-16 sm:py-24 bg-[#fcfaf7]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#171513]">
            15 targets across 4 critical fundraising pillars.
          </h2>
          <p className="mt-3.5 text-sm sm:text-base text-[#645d54] leading-relaxed">
            Select your target mix. We research partner criteria, tailor your narrative, and submit directly through official portals.
          </p>
        </div>

        {/* Dynamic Value Calculator & Status Bar */}
        <div className="mt-8 rounded-2xl bg-white p-4 sm:p-5 shadow-[0_12px_36px_-4px_rgba(18,15,11,0.06)] border border-black/[0.08] flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-4 border-b border-[#171513]/[0.06] pb-4">
            {/* Live Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
              {/* Selected Portals */}
              <div className="flex items-center gap-2.5 bg-[#fcfaf7] px-3 py-2 rounded-xl border border-[#171513]/[0.05]">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#107e3e]/[0.1] text-[#107e3e] font-extrabold text-xs">
                  {selectedCount}
                </span>
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-[#8a8276]">
                    Targets Selected
                  </div>
                  <div className="text-xs font-bold text-[#171513]">
                    {selectedCount} of 15 portals selected
                  </div>
                </div>
              </div>

              {/* Total Reach */}
              <div className="flex items-center gap-2.5 bg-[#fcfaf7] px-3 py-2 rounded-xl border border-[#171513]/[0.05]">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ff6b3d]/[0.1] text-[#ff6b3d]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-[#8a8276]">
                    Verified Reach
                  </div>
                  <div className="text-xs font-bold text-[#171513] truncate max-w-[140px]">
                    {totalReachFormatted}
                  </div>
                </div>
              </div>

              {/* Hours Saved (Dynamic calculateSavings) */}
              <div className="flex items-center gap-2.5 bg-[#fcfaf7] px-3 py-2 rounded-xl border border-[#171513]/[0.05]">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3b82f6]/[0.1] text-[#3b82f6]">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-[#8a8276]">
                    Founder Time Saved
                  </div>
                  <div className="text-xs font-bold text-[#171513]">
                    {savings.hoursSaved} hours saved
                  </div>
                </div>
              </div>

              {/* Capital Saved (Dynamic calculateSavings) */}
              <div className="flex items-center gap-2.5 bg-[#fcfaf7] px-3 py-2 rounded-xl border border-[#171513]/[0.05]">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#107e3e]/[0.1] text-[#107e3e]">
                  <span className="text-xs font-bold">₹</span>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-[#8a8276]">
                    Labor Saved
                  </div>
                  <div className="text-xs font-bold text-[#107e3e]">
                    ₹{savings.capitalSavedInr.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between sm:justify-end gap-3 w-full lg:w-auto">
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={selectAll}
                  className="font-semibold text-[#645d54] hover:text-[#171513] underline transition-colors"
                >
                  Select All
                </button>
                <span className="text-[#8a8276]">•</span>
                <button
                  type="button"
                  onClick={clearAll}
                  className="font-semibold text-[#645d54] hover:text-[#171513] underline transition-colors"
                >
                  Clear
                </button>
              </div>

              <Link
                href="/assessment"
                className="inline-flex items-center gap-2 rounded-xl bg-[#171513] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#2e2a27] transition-all"
              >
                <span>Confirm 15 Targets & File</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#ff6b3d]" />
              </Link>
            </div>
          </div>

          {/* Quick Preset Bundles Selector */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 pt-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#171513]">
              <Zap className="h-3.5 w-3.5 text-[#ff6b3d]" />
              <span>Curated Pack Presets:</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {MATRIX_PACK_PRESETS.map((preset) => {
                const isActive = activePresetId === preset.id;
                return (
                  <motion.button
                    key={preset.id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    transition={EMIL_SPRINGS.tactileTap}
                    onClick={(e) => handleSelectPreset(preset, e)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all border ${
                      isActive
                        ? "bg-[#171513] text-white border-[#171513] shadow-xs"
                        : "bg-[#fcfaf7] text-[#645d54] border-black/[0.08] hover:border-[#171513]/[0.3] hover:text-[#171513]"
                    }`}
                  >
                    <span>{preset.name}</span>
                    <span
                      className={`rounded px-1.5 py-0.2 text-[10px] font-bold ${
                        isActive
                          ? "bg-[#ff6b3d] text-white"
                          : "bg-[#171513]/[0.08] text-[#8a8276]"
                      }`}
                    >
                      {preset.badge}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4 Category Matrix Tabs & Search */}
        <div className="mt-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 rounded-2xl bg-[#f6f1ea] p-1.5 border border-[#171513]/[0.06]">
            {SUBMISSION_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id] || Layers;
              const isActive = activeCategory === cat.id;
              const catSelectedCount = cat.destinations.filter((d) => selectedIds.has(d.id)).length;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`relative flex items-center justify-between rounded-xl px-3.5 py-3 text-left transition-colors ${
                    isActive ? "text-[#171513]" : "text-[#645d54] hover:text-[#171513]"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="matrix-category-tab"
                      className="absolute inset-0 bg-white rounded-xl shadow-xs border border-[#171513]/[0.07]"
                      transition={EMIL_SPRINGS.pillSnap}
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-2.5">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                        isActive
                          ? "bg-[#ff6b3d]/[0.1] text-[#ff6b3d]"
                          : "bg-[#171513]/[0.05] text-[#645d54]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="block text-xs sm:text-sm font-bold tracking-tight">
                        {cat.name}
                      </span>
                      <span className="block text-[10px] text-[#8a8276] font-medium">
                        {catSelectedCount} included
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Category Header Detail & Fast Search Box */}
          <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#171513]/[0.06] pb-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#b15d37]">
                {currentCategory.eyebrow}
              </span>
              <p className="text-xs text-[#645d54] mt-0.5">{currentCategory.summary}</p>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              {/* Search / Filter Box */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8a8276]" />
                <input
                  type="text"
                  placeholder="Filter destinations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg bg-white pl-8 pr-7 py-1.5 text-xs text-[#171513] placeholder-[#8a8276] border border-[#171513]/[0.12] focus:border-[#ff6b3d] focus:outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8a8276] hover:text-[#171513]"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs text-[#645d54] shrink-0">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#8a8276]" />
                  SLA: {currentCategory.proofSLA}
                </span>
                <span className="flex items-center gap-1 font-semibold text-[#107e3e]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Delivery Proof
                </span>
              </div>
            </div>
          </div>

          {/* Destination Cards Grid */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <AnimatePresence mode="wait">
              {filteredDestinations.length === 0 ? (
                <div className="col-span-full py-8 text-center text-xs text-[#8a8276]">
                  No target destinations match &ldquo;{searchQuery}&rdquo; in this category.
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="ml-2 font-semibold text-[#b15d37] underline"
                  >
                    Clear filter
                  </button>
                </div>
              ) : (
                filteredDestinations.map((dest) => {
                  const isSelected = selectedIds.has(dest.id);

                  return (
                    <motion.div
                      key={dest.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={EMIL_SPRINGS.tactileTap}
                      onClick={(e) => toggleDestination(dest.id, e)}
                      className={`group relative flex cursor-pointer items-start justify-between rounded-xl p-4 transition-all border ${
                        isSelected
                          ? "bg-white border-black/[0.12] shadow-xs hover:border-black/[0.24] hover:shadow-sm"
                          : "bg-[#fcfaf7] border-black/[0.05] opacity-65 hover:opacity-100"
                      }`}
                    >
                      <div className="flex items-start gap-3.5 pr-2">
                        {/* Checkbox */}
                        <button
                          type="button"
                          aria-label={`Toggle ${dest.name}`}
                          className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border transition-all ${
                            isSelected
                              ? "bg-[#171513] border-[#171513] text-white"
                              : "border-[#171513]/[0.2] bg-white group-hover:border-[#171513]/[0.4]"
                          }`}
                        >
                          {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </button>

                        <ProgramMark
                          program={{
                            id: dest.id,
                            name: dest.name,
                            slug: (dest as any).slug || dest.id,
                          }}
                          size={36}
                          className="shrink-0 rounded-xl shadow-2xs"
                        />

                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-[#171513] tracking-tight">
                              {dest.name}
                            </h4>
                            <span className="rounded-md bg-[#faf5ee] px-2 py-0.5 text-[10px] font-semibold text-[#b15d37] border border-[#b15d37]/[0.15]">
                              {dest.tag}
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-[#645d54] leading-relaxed">
                            {dest.description}
                          </p>

                          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[#8a8276]">
                            <span className="flex items-center gap-1 font-medium text-[#171513]">
                              <Sparkles className="h-3 w-3 text-[#ff6b3d]" />
                              {dest.reach}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1 text-[#107e3e]">
                              <FileCheck className="h-3 w-3" />
                              Proof: {dest.proofType}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>

          {/* Guarantee Footer Notice */}
          <div className="mt-8 rounded-xl bg-[#faf5ee] p-4 border border-[#b15d37]/[0.15] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#171513]">
              <ShieldCheck className="h-5 w-5 text-[#107e3e] flex-shrink-0" />
              <span>
                <strong>100% Delivery Proof Guarantee:</strong> If an agreed directory, accelerator, or grant is not filed with verifiable receipt within SLA, you receive an immediate refund (₹200 pro-rata per entry or 100% full refund).
              </span>
            </div>
            <Link
              href="/refunds"
              className="text-[#b15d37] font-semibold underline hover:text-[#171513] transition-colors whitespace-nowrap"
            >
              Read Guarantee SLA
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
