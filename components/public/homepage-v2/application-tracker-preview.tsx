"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Layers,
  Clock,
  MessageSquare,
  FileText,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { EMIL_SPRINGS } from "./motion-primitives";
import { ProgramMark } from "@/components/public/homepage/program-mark";
import type { ApplicationSummary } from "@/lib/applications/contract";
import type { PartnerReplyRecord, SubmitatorDocket } from "@/lib/applications/submitator";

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
  href: string;
  status: TrackerStatus;
  statusColor: string;
  submittedAt: string;
  lastReplyAt?: string;
  replySnippet?: string;
}

type TrackerSummaryResponse = {
  ok: boolean;
  authenticated?: boolean;
  isSampleBenchmark?: boolean;
  totalApplications?: number;
  stats?: {
    preFlightPassed: number;
    docketsGenerated: number;
    awaitingReview: number;
    repliesReceived: number;
  };
  applications?: ApplicationSummary[];
  dockets?: SubmitatorDocket[];
  replies?: PartnerReplyRecord[];
};

const SAMPLE_TRACKER_ITEMS: TrackerItem[] = [
  {
    id: "surge-s11",
    pillar: "accelerators",
    program: { id: "surge", name: "Peak XV Surge", slug: "peak-xv-surge" },
    categoryLabel: "Sample · Tier-1 Accelerator",
    docketNumber: "SAMPLE-SURGE-S11",
    href: "/app/tracker",
    status: "Partner Reply Received",
    statusColor: "#107e3e",
    submittedAt: "Benchmark Example",
    lastReplyAt: "Sample Thread",
    replySnippet: "Invited for 15-minute partner screening with Fintech Investment Committee.",
  },
  {
    id: "sisfs-thub",
    pillar: "grants",
    program: { id: "nidhi", name: "DST NIDHI PRAYAS", slug: "nidhi-prayas" },
    categoryLabel: "Sample · Non-Dilutive Grant",
    docketNumber: "SAMPLE-NIDHI-PRAYAS",
    href: "/app/tracker",
    status: "Partner Awaiting Review",
    statusColor: "#d97706",
    submittedAt: "Benchmark Example",
    replySnippet: "Incubator presentation slot scheduled with evaluation committee.",
  },
  {
    id: "yc-w27",
    pillar: "accelerators",
    program: { id: "yc", name: "Y Combinator", slug: "y-combinator" },
    categoryLabel: "Sample · Global Accelerator ($500k)",
    docketNumber: "SAMPLE-YC-BATCH",
    href: "/app/tracker",
    status: "Docket Generated",
    statusColor: "#ff6b3d",
    submittedAt: "Benchmark Example",
    replySnippet: "Turnkey pre-flight dossier prepared and queued for batch submission.",
  },
  {
    id: "blume-ventures",
    pillar: "vcs",
    program: { id: "blume", name: "Blume Ventures", slug: "blume-ventures" },
    categoryLabel: "Sample · Seed Venture Capital",
    docketNumber: "SAMPLE-BLUME-VC",
    href: "/app/tracker",
    status: "Partner Reply Received",
    statusColor: "#107e3e",
    submittedAt: "Benchmark Example",
    replySnippet: "Partner requested revised financial model following deck teardown fixes.",
  },
  {
    id: "meity-tide",
    pillar: "grants",
    program: { id: "meity", name: "MeitY TIDE 2.0", slug: "meity-tide-iiith" },
    categoryLabel: "Sample · Deep Tech Grant",
    docketNumber: "SAMPLE-MEITY-TIDE",
    href: "/app/tracker",
    status: "Pre-Flight Audit Passed",
    statusColor: "#2563eb",
    submittedAt: "Benchmark Example",
    replySnippet: "Milestone expenditure validated against ministry guidelines.",
  },
  {
    id: "product-hunt",
    pillar: "directories",
    program: { id: "product-hunt", name: "Product Hunt", slug: "product-hunt" },
    categoryLabel: "Sample · Launch Directory (DR 91)",
    docketNumber: "SAMPLE-PHUNT-DIR",
    href: "/app/tracker",
    status: "Partner Reply Received",
    statusColor: "#107e3e",
    submittedAt: "Benchmark Example",
    replySnippet: "Launch teaser page queued with verified public proof receipt.",
  },
];

function inferPillarFromKindOrSlug(kindOrSlug: string): TrackerPillar {
  const value = kindOrSlug.toLowerCase();
  if (value.includes("grant") || value.includes("nidhi") || value.includes("meity") || value.includes("birac") || value.includes("idex")) {
    return "grants";
  }
  if (value.includes("accelerator") || value.includes("incubator") || value.includes("yc") || value.includes("surge") || value.includes("techstars")) {
    return "accelerators";
  }
  if (value.includes("venture") || value.includes("vc") || value.includes("blume") || value.includes("100x")) {
    return "vcs";
  }
  return "directories";
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function mapLiveSummaryToItems(data: TrackerSummaryResponse): TrackerItem[] {
  const replies = Array.isArray(data.replies) ? data.replies : [];
  const dockets = Array.isArray(data.dockets) ? data.dockets : [];
  const apps = Array.isArray(data.applications) ? data.applications : [];

  const docketItems: TrackerItem[] = dockets.map((docket) => {
    const reply = replies.find((r) => r.docketId === docket.id || r.docketCode === docket.docketCode);
    let status: TrackerStatus = "Pre-Flight Audit Passed";
    let statusColor = "#2563eb";
    if (reply) {
      status = "Partner Reply Received";
      statusColor = "#107e3e";
    } else if (docket.status === "submitted" || docket.status === "action_needed") {
      status = "Partner Awaiting Review";
      statusColor = "#d97706";
    } else if (docket.status === "processing" || docket.status === "delivery_verified") {
      status = "Docket Generated";
      statusColor = docket.status === "delivery_verified" ? "#107e3e" : "#ff6b3d";
    }

    return {
      id: `docket-${docket.id}`,
      pillar: inferPillarFromKindOrSlug(docket.targetKind || docket.targetSlug),
      program: { id: docket.targetSlug, name: docket.targetName, slug: docket.targetSlug },
      categoryLabel: `${docket.targetKind.replace(/_/g, " ")} · ${docket.status.replace(/_/g, " ")}`,
      docketNumber: docket.docketCode,
      href: docket.proofUrl || `/proof/${docket.docketCode}`,
      status,
      statusColor,
      submittedAt: formatShortDate(docket.createdAt),
      lastReplyAt: reply ? formatShortDate(reply.receivedAt) : undefined,
      replySnippet: reply
        ? `${reply.subject ? `${reply.subject}: ` : ""}${reply.snippet}`
        : `48h Money-Back SLA (${docket.guaranteeStatus ?? "active"}) — live public verification receipt ready.`,
    };
  });

  const appItems: TrackerItem[] = apps.map((app) => {
    const reply = replies.find((r) => r.applicationId === app.id);
    let status: TrackerStatus = "Pre-Flight Audit Passed";
    let statusColor = "#2563eb";
    if (reply || app.status === "delivery_verified") {
      status = "Partner Reply Received";
      statusColor = "#107e3e";
    } else if (app.status === "founder_reported") {
      status = "Partner Awaiting Review";
      statusColor = "#d97706";
    } else if (app.status === "founder_action_required") {
      status = "Docket Generated";
      statusColor = "#ff6b3d";
    }

    return {
      id: `app-${app.id}`,
      pillar: inferPillarFromKindOrSlug(app.opportunity_slug),
      program: { id: app.opportunity_slug, name: app.opportunity_name, slug: app.opportunity_slug },
      categoryLabel: `Direct Filing · v${app.packet_version}`,
      docketNumber: `APP-${app.id.slice(0, 8).toUpperCase()}`,
      href: `/app/applications/${app.id}`,
      status,
      statusColor,
      submittedAt: formatShortDate(app.updated_at),
      lastReplyAt: reply ? formatShortDate(reply.receivedAt) : undefined,
      replySnippet: reply ? `${reply.subject ? `${reply.subject}: ` : ""}${reply.snippet}` : undefined,
    };
  });

  return [...docketItems, ...appItems];
}

export function ApplicationTrackerPreview() {
  const [selectedPillar, setSelectedPillar] = useState<TrackerPillar>("all");
  const [summary, setSummary] = useState<TrackerSummaryResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/applications/tracker-summary", { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: TrackerSummaryResponse | null) => {
        if (!controller.signal.aborted && data?.ok) {
          setSummary(data);
        }
      })
      .catch(() => {
        // Fallback to illustrative benchmark preview if summary API is unreachable
      });
    return () => controller.abort();
  }, []);

  const isAuthenticated = Boolean(summary?.authenticated);
  const items = useMemo(() => {
    if (isAuthenticated && summary) {
      return mapLiveSummaryToItems(summary);
    }
    return SAMPLE_TRACKER_ITEMS;
  }, [isAuthenticated, summary]);

  const counts = useMemo(() => ({
    all: items.length,
    grants: items.filter((i) => i.pillar === "grants").length,
    accelerators: items.filter((i) => i.pillar === "accelerators").length,
    vcs: items.filter((i) => i.pillar === "vcs").length,
    directories: items.filter((i) => i.pillar === "directories").length,
  }), [items]);

  const pillarFilters: { id: TrackerPillar; label: string }[] = [
    { id: "all", label: `All Filings (${counts.all})` },
    { id: "grants", label: `Government Grants (${counts.grants})` },
    { id: "accelerators", label: `Accelerators (${counts.accelerators})` },
    { id: "vcs", label: `Seed VCs (${counts.vcs})` },
    { id: "directories", label: `Launch Directories (${counts.directories})` },
  ];

  const filteredItems = items.filter((item) => selectedPillar === "all" || item.pillar === selectedPillar);

  return (
    <section id="tracker" className="py-20 sm:py-28 bg-[#fcfaf7] border-t border-[#171513]/[0.08]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#107e3e]/20 bg-[#107e3e]/[0.08] px-3.5 py-1 text-xs font-bold text-[#107e3e] mb-4">
            <Layers className="h-3.5 w-3.5" />
            <span>
              {isAuthenticated
                ? "Live Workspace Sync Active"
                : "Illustrative Institutional Benchmark Example"}
            </span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            Unified Application Tracker
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#5e5750] leading-relaxed">
            Stop tracking fundraising across 15 spreadsheets, Gmail inboxes, and portal logins. FundMe unifies every application, pre-flight audit, submission docket, and partner reply into one live dashboard.
          </p>
        </div>

        {/* Live Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-[#171513]/[0.08] shadow-2xs">
            {pillarFilters.map((f) => {
              const isSelected = selectedPillar === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedPillar(f.id)}
                  className={`min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#171513] text-white shadow-xs"
                      : "text-[#5e5750] hover:text-[#171513] hover:bg-[#171513]/[0.04]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#746b61]">
              <span className={`h-2 w-2 rounded-full ${isAuthenticated ? "bg-[#107e3e]" : "bg-[#ff6b3d]"}`} />
              {isAuthenticated
                ? `Live Account: ${summary?.stats?.docketsGenerated ?? 0} dockets · ${summary?.stats?.repliesReceived ?? 0} replies`
                : "Sample Benchmark View"}
            </span>
            <Link
              href="/app/tracker"
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl bg-[#ff6b3d] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all"
            >
              <span>Open Live Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Empty State for Signed-In Founders With Zero Filings Yet */}
        {isAuthenticated && filteredItems.length === 0 ? (
          <div className="rounded-3xl border border-[#171513]/[0.09] bg-white p-8 text-center shadow-xs">
            <h3 className="text-lg font-bold text-[#171513]">No filings or Submitator dockets queued yet</h3>
            <p className="mt-2 text-sm text-[#5e5750] max-w-lg mx-auto">
              Queue your first verified directory batch above or open your matched investors and grants to prepare an application packet.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a
                href="#directory-engine"
                className="min-h-11 inline-flex items-center gap-1.5 rounded-xl bg-[#171513] px-4 py-2 text-xs font-bold text-white"
              >
                <span>Queue Submitator Batch</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/app/matches"
                className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-[#171513]/15 bg-white px-4 py-2 text-xs font-bold text-[#171513]"
              >
                <span>Browse Matched Funds</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Tracker Cards */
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
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#171513]/[0.05] text-[#5e5750]">
                            {item.categoryLabel}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#746b61] mt-1 font-mono">
                          <span className="text-[#ff6b3d] font-bold">
                            {item.docketNumber}
                          </span>
                          <span>•</span>
                          <span>{item.submittedAt}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Status Pill & Verification Link */}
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
                          <Clock className="h-3.5 w-3.5" />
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
                        href={item.href}
                        className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-[#5e5750] hover:text-[#ff6b3d] transition-colors"
                      >
                        <span>{item.href.startsWith("/proof/") ? "Verify Docket Proof" : "View Docket Thread"}</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  {item.replySnippet && (
                    <div className="mt-4 pt-3.5 border-t border-[#171513]/[0.06] flex items-start gap-2.5">
                      <div className="mt-0.5 h-4 w-4 rounded-full bg-[#ff6b3d]/10 text-[#ff6b3d] flex items-center justify-center shrink-0">
                        <MessageSquare className="h-2.5 w-2.5" />
                      </div>
                      <div className="text-xs text-[#5e5750] leading-relaxed">
                        <strong className="text-[#171513] font-semibold">Latest Update: </strong>
                        {item.replySnippet}
                        {item.lastReplyAt && (
                          <span className="text-[#746b61] ml-2 text-[11px]">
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
        )}

        {/* Bottom Banner */}
        <div className="mt-8 rounded-2xl bg-white border border-[#171513]/[0.09] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-[#5e5750]">
            <ShieldCheck className="h-5 w-5 text-[#107e3e] shrink-0" />
            <span>
              <strong>Zero Ghost Guarantee:</strong> Every submission batch issues verifiable <span className="font-mono">/proof/[docketId]</span> receipts and logs inbound partner replies in one workspace.
            </span>
          </div>
          <Link
            href="/app/tracker"
            className="min-h-11 inline-flex items-center gap-1 text-xs font-bold text-[#ff6b3d] hover:text-[#e85b2e] shrink-0"
          >
            <span>Launch Full Application Workspace</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
