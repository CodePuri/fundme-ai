"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Layers,
  Award,
  TrendingUp,
  Landmark,
  CheckCircle2,
  Clock,
  FileCheck,
} from "lucide-react";
import { SPRINGS } from "./motion-primitives";
import {
  SUBMISSION_CATEGORIES,
  type SubmissionCategory,
  type Destination,
} from "./matrix-picker-data";

export { SUBMISSION_CATEGORIES, type SubmissionCategory, type Destination };

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  directories: Layers,
  accelerators: Award,
  vcs: TrendingUp,
  grants: Landmark,
};

export function DirectoryMatrixPicker() {
  const [activeCategory, setActiveCategory] = useState<string>("directories");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    const all = new Set<string>();
    SUBMISSION_CATEGORIES.forEach((cat) => {
      cat.destinations.forEach((d) => all.add(d.id));
    });
    return all;
  });

  const toggleDestination = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    const all = new Set<string>();
    SUBMISSION_CATEGORIES.forEach((cat) => {
      cat.destinations.forEach((d) => all.add(d.id));
    });
    setSelectedIds(all);
  };

  const clearAll = () => {
    setSelectedIds(new Set());
  };

  const currentCategory =
    SUBMISSION_CATEGORIES.find((c) => c.id === activeCategory) || SUBMISSION_CATEGORIES[0];

  const totalDestinationsCount = SUBMISSION_CATEGORIES.reduce(
    (acc, cat) => acc + cat.destinations.length,
    0
  );
  const selectedCount = selectedIds.size;

  return (
    <section className="relative w-full py-16 sm:py-24 bg-[#fcfaf7]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#faf5ee] px-3 py-1 border border-[#b15d37]/[0.15] mb-3">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff6b3d]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b15d37]">
              Submitator-Style Matrix Control
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#171513]">
            Curate 15 Target Portals. <br />
            <span className="text-[#645d54] font-normal italic font-serif">
              We execute every single filing with proof.
            </span>
          </h2>
          <p className="mt-3.5 text-sm sm:text-base text-[#645d54] leading-relaxed">
            Unlike generic automated spam, our concierge crafts tailored, high-conviction application dossiers across directories, accelerators, leading seed VCs, and government grants.
          </p>
        </div>

        {/* Live Selection & Reach Floating Status Bar */}
        <div className="mt-8 rounded-2xl bg-white p-4 sm:p-5 shadow-[0_12px_36px_-4px_rgba(18,15,11,0.06)] border border-[#171513]/[0.08] flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#107e3e]/[0.1] text-[#107e3e] font-bold text-xs">
                {selectedCount}
              </span>
              <span className="font-bold text-[#171513]">
                {selectedCount} of {totalDestinationsCount} Submissions Selected
              </span>
            </div>

            <div className="hidden sm:block h-4 w-[1px] bg-[#171513]/[0.1]" />

            <div className="flex items-center gap-1.5 text-[#645d54]">
              <Sparkles className="h-4 w-4 text-[#ff6b3d]" />
              <span>
                Total Estimated Reach:{" "}
                <strong className="text-[#171513] font-bold">450,000+ Founders & Investors</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={selectAll}
              className="text-xs font-semibold text-[#645d54] hover:text-[#171513] underline transition-colors"
            >
              Select All
            </button>
            <span className="text-[#8a8276] text-xs">•</span>
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-semibold text-[#645d54] hover:text-[#171513] underline transition-colors"
            >
              Clear
            </button>
            <Link
              href="/assessment"
              className="inline-flex items-center gap-2 rounded-xl bg-[#171513] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#2e2a27] transition-all"
            >
              <span>Activate ₹3,000 Pack</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#ff6b3d]" />
            </Link>
          </div>
        </div>

        {/* 4 Category Matrix Tabs */}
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
                      layoutId="activeCategoryTab"
                      className="absolute inset-0 bg-white rounded-xl shadow-xs border border-[#171513]/[0.07]"
                      transition={SPRINGS.snappy}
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

          {/* Active Category Header Detail */}
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#171513]/[0.06] pb-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#b15d37]">
                {currentCategory.eyebrow}
              </span>
              <p className="text-xs text-[#645d54] mt-0.5">{currentCategory.summary}</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#645d54]">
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

          {/* Destination Cards Grid */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <AnimatePresence mode="wait">
              {currentCategory.destinations.map((dest) => {
                const isSelected = selectedIds.has(dest.id);

                return (
                  <motion.div
                    key={dest.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={SPRINGS.snappy}
                    onClick={() => toggleDestination(dest.id)}
                    className={`group relative flex cursor-pointer items-start justify-between rounded-xl p-4 transition-all border ${
                      isSelected
                        ? "bg-white border-[#171513]/[0.15] shadow-xs hover:border-[#171513]/[0.3]"
                        : "bg-[#fcfaf7] border-[#171513]/[0.05] opacity-60 hover:opacity-100"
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
              })}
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
