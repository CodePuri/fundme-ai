"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Layers,
  CheckCircle2,
  Clock,
  MessageSquare,
  FileText,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  Filter,
  Flame,
  Check,
} from "lucide-react";
import { EMIL_SPRINGS } from "./motion-primitives";
import { ProgramMark } from "@/components/public/homepage/program-mark";

export type TrackerPillar = "all" | "grants" | "accelerators" | "vcs" | "directories";

export type TrackerStatus =
  | "Pre-Flight Audit Passed"
  | "Docket Generated"
  | "Partner Awaiting Review"
  | "Partner Reply Received";

export interface TrackerItem {
  id: string;
  pillar: TrackerPillar;
  program: { id: string; name: string; slug: string };
  categoryLabel: string;
  docketNumber: string;
  sha256Hash: string;
  status: TrackerStatus;
  statusColor: string;
  submittedAt: string;
  lastReplyAt?: string;
  replySnippet?: string;
  actionRequired?: string;
}

const SAMPLE_TRACKER_ITEMS: TrackerItem[] = [
  {
    id: "surge-s11",
    pillar: "accelerators",
    program: { id: "surge", name: "Peak XV Surge", slug: "peak-xv-surge" },
    categoryLabel: "Tier-1 Accelerator",
    docketNumber: "DOCKET-FM-8492-SURGE",
    sha256Hash: "d85b1a37c4495e206013a7bcf1483f9829cf9427e04f057c2a74c7dbb1f4861a",
    status: "Partner Reply Received",
    statusColor: "#107e3e",
    submittedAt: "Nov 18, 2026",
    lastReplyAt: "Today at 11:20 AM",
    replySnippet: "Invited for 15-minute partner screening with Devika & Fintech Investment Committee. Zoom link dispatched.",
  },
  {
    id: "sisfs-thub",
    pillar: "grants",
    program: { id: "sisfs", name: "Startup India Seed Fund", slug: "startup-india-seed-fund" },
    categoryLabel: "Non-Dilutive Grant (₹20L)",
    docketNumber: "DOCKET-FM-7719-SISFS",
    sha256Hash: "4f8b2c9d1a3e5f7a0b2c4e6f8a1d3c5e7b9a0f2d4e6b8c0a2e4f6a8c0e2d4f6a",
    status: "Partner Awaiting Review",
    statusColor: "#d97706",
    submittedAt: "Nov 21, 2026",
    lastReplyAt: "Yesterday at 04:45 PM",
    replySnippet: "Incubator presentation slot scheduled with T-Hub Hyderabad Evaluation Board for next Tuesday.",
  },
  {
    id: "yc-w27",
    pillar: "accelerators",
    program: { id: "yc", name: "Y Combinator", slug: "y-combinator" },
    categoryLabel: "Global Accelerator ($500k)",
    docketNumber: "DOCKET-FM-9021-YCW27",
    sha256Hash: "9a21b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2",
    status: "Docket Generated",
    statusColor: "#ff6b3d",
    submittedAt: "Nov 23, 2026",
    replySnippet: "Turnkey Pre-Flight Dossier locked with SHA-256 seal. Ready for founder 1-click collaborator invite.",
  },
  {
    id: "blume-ventures",
    pillar: "vcs",
    program: { id: "blume", name: "Blume Ventures", slug: "blume-ventures" },
    categoryLabel: "Seed Venture Capital",
    docketNumber: "DOCKET-FM-6124-BLUME",
    sha256Hash: "3e5a7b9c1d2e4f6a8b0c2d4e6f8a1b3c5e7b9a0f2d4e6b8c0a2e4f6a8c0e2d4f",
    status: "Partner Reply Received",
    statusColor: "#107e3e",
    submittedAt: "Nov 15, 2026",
    lastReplyAt: "Nov 22, 2026",
    replySnippet: "Passed on blind spots 2 & 3. Founder submitted narrative rewrite; requested revised financial model.",
  },
  {
    id: "meity-tide",
    pillar: "grants",
    program: { id: "meity", name: "MeitY TIDE 2.0", slug: "t-hub" },
    categoryLabel: "Deep Tech Grant (₹40L)",
    docketNumber: "DOCKET-FM-5431-TIDE",
    sha256Hash: "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b",
    status: "Pre-Flight Audit Passed",
    statusColor: "#2563eb",
    submittedAt: "Nov 24, 2026",
    replySnippet: "DPR milestone expenditure validated against Ministry guidelines (zero unallowable operational heads).",
  },
  {
    id: "product-hunt",
    pillar: "directories",
    program: { id: "ph", name: "Product Hunt", slug: "500-global" },
    categoryLabel: "Launch Directory (DA 91)",
    docketNumber: "DOCKET-FM-4820-PHUNT",
    sha256Hash: "6f8a1d3c5e7b9a0f2d4e6b8c0a2e4f6a8c0e2d4f6a4f8b2c9d1a3e5f7a0b2c4e",
    status: "Partner Reply Received",
    statusColor: "#107e3e",
    submittedAt: "Nov 19, 2026",
    lastReplyAt: "Nov 23, 2026",
    replySnippet: "Teaser page scheduled for upcoming Tuesday. Maker profile confirmed with verified backlink active.",
  },
];

const PILLAR_FILTERS: { id: TrackerPillar; label: string }[] = [
  { id: "all", label: "All Filings (6)" },
  { id: "grants", label: "Government Grants (2)" },
  { id: "accelerators", label: "Accelerators (2)" },
  { id: "vcs", label: "Seed VCs (1)" },
  { id: "directories", label: "Launch Directories (1)" },
];

export function ApplicationTrackerPreview() {
  const [selectedPillar, setSelectedPillar] = useState<TrackerPillar>("all");

  const filteredItems = SAMPLE_TRACKER_ITEMS.filter((item) => {
    if (selectedPillar === "all") return true;
    return item.pillar === selectedPillar;
  });

  return (
    <section id="tracker" className="py-20 sm:py-28 bg-[#fcfaf7] border-t border-[#171513]/[0.08]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#107e3e]/20 bg-[#107e3e]/[0.08] px-3.5 py-1 text-xs font-bold text-[#107e3e] mb-4">
            <Layers className="h-3.5 w-3.5" />
            <span>Central Live Command Center</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            Unified Application Tracker
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#645d54] leading-relaxed">
            Stop tracking fundraising across 15 spreadsheets, Gmail inboxes, and portal logins. FundMe unifies every application, pre-flight audit, submission docket, and partner reply into one live dashboard.
          </p>
        </div>

        {/* Live Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-[#171513]/[0.08] shadow-2xs">
            {PILLAR_FILTERS.map((f) => {
              const isSelected = selectedPillar === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedPillar(f.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#171513] text-white shadow-xs"
                      : "text-[#645d54] hover:text-[#171513] hover:bg-[#171513]/[0.04]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#8a8276]">
              <span className="h-2 w-2 rounded-full bg-[#107e3e] animate-pulse" />
              Live Sync: 6 Active Channels
            </span>
            <Link
              href="/app/tracker"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff6b3d] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Open Live Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Tracker Table / Cards */}
        <div className="space-y-3.5">
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={EMIL_SPRINGS.pillSnap}
                className="rounded-2xl bg-white border border-[#171513]/[0.09] p-5 sm:p-6 shadow-[0_4px_20px_rgba(18,15,11,0.03)] hover:border-[#171513]/[0.2] transition-all"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Program Branding & Docket Info */}
                  <div className="flex items-start gap-4">
                    <div className="mt-0.5 shrink-0">
                      <ProgramMark
                        program={{
                          id: item.program.id,
                          name: item.program.name,
                          slug: item.program.slug,
                        }}
                        size={40}
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#171513]">
                          {item.program.name}
                        </h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#171513]/[0.05] text-[#645d54]">
                          {item.categoryLabel}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#8a8276] mt-1 font-mono">
                        <span className="text-[#ff6b3d] font-bold">
                          {item.docketNumber}
                        </span>
                        <span>•</span>
                        <span>Submitted {item.submittedAt}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Status Pill & Reply Thread */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: `${item.statusColor}15`,
                        color: item.statusColor,
                      }}
                    >
                      {item.status === "Partner Reply Received" && (
                        <MessageSquare className="h-3.5 w-3.5" />
                      )}
                      {item.status === "Partner Awaiting Review" && (
                        <Clock className="h-3.5 w-3.5 animate-spin" />
                      )}
                      {item.status === "Docket Generated" && (
                        <FileText className="h-3.5 w-3.5" />
                      )}
                      {item.status === "Pre-Flight Audit Passed" && (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      )}
                      <span>{item.status}</span>
                    </span>

                    <Link
                      href="/app/tracker"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#645d54] hover:text-[#ff6b3d] transition-colors"
                    >
                      <span>View Docket Thread</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>

                {/* Reply Snippet Callout */}
                {item.replySnippet && (
                  <div className="mt-4 pt-3.5 border-t border-[#171513]/[0.06] flex items-start gap-2.5">
                    <div className="mt-0.5 h-4 w-4 rounded-full bg-[#ff6b3d]/10 text-[#ff6b3d] flex items-center justify-center shrink-0">
                      <MessageSquare className="h-2.5 w-2.5" />
                    </div>
                    <div className="text-xs text-[#645d54] leading-relaxed">
                      <strong className="text-[#171513] font-semibold">Latest Thread: </strong>
                      &ldquo;{item.replySnippet}&rdquo;
                      {item.lastReplyAt && (
                        <span className="text-[#8a8276] ml-2 text-[11px]">
                          ({item.lastReplyAt})
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Bottom Banner */}
        <div className="mt-8 rounded-2xl bg-white border border-[#171513]/[0.09] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-[#645d54]">
            <ShieldCheck className="h-5 w-5 text-[#107e3e] shrink-0" />
            <span>
              <strong>Zero Ghost Guarantee:</strong> Every application is accompanied by timestamped portal confirmation receipts and logged partner communications.
            </span>
          </div>
          <Link
            href="/app/tracker"
            className="text-xs font-bold text-[#ff6b3d] hover:text-[#e85b2e] flex items-center gap-1 shrink-0"
          >
            <span>Launch Full Application Workspace</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
