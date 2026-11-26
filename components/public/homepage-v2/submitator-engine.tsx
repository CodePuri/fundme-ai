"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import {
  Send,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  FileCheck2,
  Sparkles,
  Check,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { initPostHog, trackPostHogEvent } from "@/lib/analytics/posthog";
import type { SubmitatorDocket } from "@/lib/applications/submitator";
import { DIRECTORY_PLATFORMS, type DirectoryPlatform } from "./submitator-data";

interface SubmitatorEngineProps {
  currency?: "inr" | "usd";
  onClaimFreeFiling?: () => void;
}

const DEFAULT_SELECTED = DIRECTORY_PLATFORMS.slice(0, 1).map((d) => d.id);

export function SubmitatorEngine({ currency = "inr", onClaimFreeFiling }: SubmitatorEngineProps) {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();

  const [activePlatform, setActivePlatform] = useState<DirectoryPlatform>(DIRECTORY_PLATFORMS[0]);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(DEFAULT_SELECTED);
  const [companyName, setCompanyName] = useState("");
  const [tagline, setTagline] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [category, setCategory] = useState("B2B SaaS & AI");
  const [description, setDescription] = useState("");
  const [tailorWithAi, setTailorWithAi] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [insufficientCreditsUrl, setInsufficientCreditsUrl] = useState<string | null>(null);
  const [createdBatch, setCreatedBatch] = useState<{
    batchId: string;
    slaDeadlineAt: string;
    creditsUsed: number;
    freeCreditUsed: boolean;
    dockets: SubmitatorDocket[];
  } | null>(null);

  const togglePlatform = (platform: DirectoryPlatform) => {
    setActivePlatform(platform);
    setSelectedSlugs((prev) => {
      if (prev.includes(platform.id)) {
        return prev.length > 1 ? prev.filter((slug) => slug !== platform.id) : prev;
      }
      return [...prev, platform.id];
    });
  };

  const handleSelectAll = () => {
    setSelectedSlugs(DIRECTORY_PLATFORMS.map((p) => p.id));
  };

  const handleSelectSingleFree = () => {
    setSelectedSlugs([activePlatform.id]);
  };

  const signUpLaunchUrl = `/sign-up?redirect_url=${encodeURIComponent("/app/matches?launch=submitator")}`;
  const checkoutUrl = `/app/settings?checkout=pack&currency=${currency}`;

  const handleBatchSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setInsufficientCreditsUrl(null);

    if (isLoaded && !isSignedIn) {
      initPostHog();
      trackPostHogEvent("signup_started", { source: "hero" });
      toast.info("Create your founder account to queue your Submitator batch", {
        id: "submitator-batch-toast",
        description: "Your 1st verified submission is free, with live /proof dockets dispatched by email.",
      });
      router.push(signUpLaunchUrl);
      return;
    }

    const cleanCompany = companyName.trim();
    const cleanTagline = tagline.trim();
    const cleanWebsite = websiteUrl.trim();
    const cleanDesc = description.trim();

    if (!cleanCompany || cleanCompany.length < 2) {
      setFormError("Enter your startup name (at least 2 characters).");
      return;
    }
    if (!cleanTagline || cleanTagline.length > 60) {
      setFormError("Enter a concise tagline (1–60 characters).");
      return;
    }
    if (!cleanWebsite) {
      setFormError("Enter your startup website URL.");
      return;
    }
    if (cleanDesc.length < 10) {
      setFormError("Enter a short product description (at least 10 characters).");
      return;
    }

    setIsSubmitting(true);
    initPostHog();
    trackPostHogEvent("save_cta_clicked", { source: "hero" });

    const requestId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : undefined;

    const submitPromise = fetch("/api/applications/submit-batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyName: cleanCompany,
        tagline: cleanTagline,
        websiteUrl: cleanWebsite,
        category,
        description: cleanDesc,
        targetSlugs: selectedSlugs,
        tailorWithAi,
        requestId,
      }),
    }).then(async (res) => {
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        const error = new Error(data?.error || "Could not queue submission batch.") as Error & {
          status?: number;
          code?: string;
          checkoutUrl?: string;
          signUpUrl?: string;
        };
        error.status = res.status;
        error.code = data?.code;
        error.checkoutUrl = data?.checkoutUrl;
        error.signUpUrl = data?.signUpUrl;
        throw error;
      }
      return data;
    });

    toast.promise(submitPromise, {
      id: "submitator-batch-toast",
      loading: `Queueing ${selectedSlugs.length} verified submission docket${selectedSlugs.length === 1 ? "" : "s"}...`,
      success: (data) => ({
        message: `${data.dockets?.length ?? selectedSlugs.length} Submission Docket${(data.dockets?.length ?? 1) === 1 ? "" : "s"} Queued!`,
        description: "48-hour delivery guarantee started. Click any docket to verify live proof.",
      }),
      error: (err) => (err instanceof Error ? err.message : "Could not queue submission batch."),
    });

    try {
      const data = await submitPromise;
      setCreatedBatch({
        batchId: data.batchId,
        slaDeadlineAt: data.slaDeadlineAt,
        creditsUsed: data.creditsUsed ?? 0,
        freeCreditUsed: Boolean(data.freeCreditUsed),
        dockets: Array.isArray(data.dockets) ? data.dockets : [],
      });
    } catch (err) {
      const typedErr = err as Error & { status?: number; code?: string; checkoutUrl?: string; signUpUrl?: string };
      if (typedErr.status === 401) {
        router.push(typedErr.signUpUrl || signUpLaunchUrl);
        return;
      }
      if (typedErr.code === "INSUFFICIENT_CREDITS") {
        setInsufficientCreditsUrl(typedErr.checkoutUrl || checkoutUrl);
      }
      setFormError(typedErr.message || "Could not queue submission batch.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="directory-engine" className="py-20 sm:py-28 bg-white border-t border-[#171513]/[0.06]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#171513]/[0.08] bg-[#fcfaf7] px-3.5 py-1 text-xs font-bold text-[#171513] shadow-2xs mb-4">
            <Send className="h-3.5 w-3.5 text-[#ff6b3d]" />
            <span>Turnkey Distribution Engine</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#171513] leading-tight">
            Turnkey Directory & Accelerator Submissions.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#5e5750] leading-relaxed">
            Fill out your startup profile once. Our submission concierge validates, formats, and files your startup across verified startup directories, accelerator portals, and grants—delivering verifiable docket proof within 48 hours.
          </p>
        </div>

        {/* 100% Money-Back Guarantee Banner */}
        <div className="mb-12 p-6 sm:p-8 rounded-3xl bg-[#fffaf5] border border-[#ff6b3d]/30 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-[#ff6b3d] text-white shrink-0">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-[#171513]">
                100% Money-Back Guarantee
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#5e5750] leading-relaxed max-w-2xl">
                If our concierge does not submit your startup to every agreed target with verifiable proof dockets and tracking links within 48 hours, 100% of your payment is flagged for immediate refund with no questions asked.
              </p>
            </div>
          </div>
          {isLoaded && isSignedIn ? (
            <Link
              href={checkoutUrl}
              className="w-full md:w-auto min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff6b3d] px-6 py-3.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all shrink-0"
            >
              <span>{currency === "inr" ? "Unlock 15 Credits (₹3,000)" : "Unlock 15 Credits ($35)"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={onClaimFreeFiling}
              className="w-full md:w-auto min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff6b3d] px-6 py-3.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <span>{currency === "inr" ? "Start Free or ₹3,000 Pack" : "Start Free or $35 Pack"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Main Grid: Directory Network on Left, Live Submission Docket Form on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Verified Directory Network */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#746b61]">
                Verified Directory Targets ({selectedSlugs.length} selected)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectSingleFree}
                  className="min-h-11 px-3 py-1.5 rounded-xl border border-[#171513]/[0.12] bg-[#fcfaf7] text-xs font-bold text-[#171513] hover:bg-[#171513]/[0.05] transition-colors cursor-pointer"
                >
                  1st Free Target
                </button>
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="min-h-11 px-3 py-1.5 rounded-xl border border-[#ff6b3d]/30 bg-[#fffaf5] text-xs font-bold text-[#b1421f] hover:bg-[#ff6b3d]/10 transition-colors cursor-pointer"
                >
                  Select All ({DIRECTORY_PLATFORMS.length})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DIRECTORY_PLATFORMS.map((platform) => {
                const isInspected = activePlatform.id === platform.id;
                const isSelected = selectedSlugs.includes(platform.id);
                return (
                  <button
                    key={platform.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => togglePlatform(platform)}
                    className={`min-h-11 w-full p-4 rounded-2xl border transition-all cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bd4e28] ${
                      isSelected
                        ? "bg-[#fcfaf7] border-[#ff6b3d] shadow-xs ring-1 ring-[#ff6b3d]"
                        : isInspected
                          ? "bg-white border-[#171513]/30"
                          : "bg-white border-[#171513]/[0.08] hover:border-[#171513]/[0.2]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-extrabold text-sm text-[#171513] flex items-center gap-1.5">
                        {isSelected && <Check className="h-3.5 w-3.5 text-[#ff6b3d] shrink-0" />}
                        <span>{platform.name}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#107e3e]/10 text-[#107e3e]">
                        DR {platform.domainRating}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#746b61] mb-2">{platform.category}</div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#5e5750]">
                      <span>{platform.monthlyVisitors} visits</span>
                      <span className="text-[#171513]">{platform.backlinkType}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Manual vs FundMe Comparison Metric */}
            <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#171513]/[0.08] flex items-center justify-between text-xs">
              <div>
                <span className="text-[#746b61] block">Manual Founder Effort:</span>
                <span className="font-extrabold text-[#a33b1d] line-through">42 Hours of Form Typing</span>
              </div>
              <div className="text-right">
                <span className="text-[#746b61] block">FundMe Concierge Effort:</span>
                <span className="font-extrabold text-[#107e3e]">3 Minutes Single Intake</span>
              </div>
            </div>
          </div>

          {/* Right Column: Verified Submission Docket & Real Batch Execution */}
          <div className="lg:col-span-6 bg-[#fcfaf7] rounded-3xl border border-[#171513]/[0.08] p-6 sm:p-8 shadow-xs text-left">
            <div className="flex items-center justify-between gap-4 border-b border-[#171513]/[0.08] pb-4 mb-5">
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="h-5 w-5 text-[#107e3e]" />
                <div>
                  <h4 className="text-base sm:text-lg font-extrabold text-[#171513]">
                    Verified Submission Docket
                  </h4>
                  <p className="text-xs text-[#5e5750]">
                    {activePlatform.name} · DR {activePlatform.domainRating} · {activePlatform.turnaroundTime}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#171513]/[0.06] text-[#171513]">
                <Clock className="h-3 w-3 text-[#ff6b3d]" />
                <span>48h SLA</span>
              </span>
            </div>

            {/* Active Target Spec Summary */}
            <div className="mb-5 rounded-2xl border border-[#171513]/[0.08] bg-white p-3.5 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#5e5750]">Inspected Portal:</span>
                <a
                  href={activePlatform.submissionUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#171513] hover:text-[#ff6b3d] underline underline-offset-2"
                >
                  <span>{activePlatform.name}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#5e5750]">Selected Batch Targets:</span>
                <strong className="text-[#171513]">{selectedSlugs.length} verified portal{selectedSlugs.length === 1 ? "" : "s"}</strong>
              </div>
            </div>

            <form onSubmit={handleBatchSubmit} className="space-y-3.5">
              {formError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-[#e84b3c]/30 bg-[#fff7f5] p-3 text-xs font-medium text-[#a33b1d]"
                >
                  <p>{formError}</p>
                  {insufficientCreditsUrl && (
                    <Link
                      href={insufficientCreditsUrl}
                      className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#ff6b3d] px-4 py-2 text-xs font-bold text-white hover:bg-[#e85b2e] transition-colors"
                    >
                      <span>Unlock 15 Submission Credits</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sub-company" className="block text-xs font-bold text-[#171513] mb-1">
                    Startup Name
                  </label>
                  <input
                    id="sub-company"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. PayPilot AI"
                    className="w-full min-h-11 rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2 text-base sm:text-sm text-[#171513] focus:border-[#ff6b3d] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sub-website" className="block text-xs font-bold text-[#171513] mb-1">
                    Website URL
                  </label>
                  <input
                    id="sub-website"
                    type="text"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://paypilot.ai"
                    className="w-full min-h-11 rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2 text-base sm:text-sm text-[#171513] focus:border-[#ff6b3d] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="sub-tagline" className="text-xs font-bold text-[#171513]">
                      Product Tagline
                    </label>
                    <span className={`text-[11px] font-mono ${tagline.trim().length > 60 ? "text-[#a33b1d] font-bold" : "text-[#746b61]"}`}>
                      {tagline.trim().length}/60
                    </span>
                  </div>
                  <input
                    id="sub-tagline"
                    type="text"
                    maxLength={60}
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Automated GST & invoice ops"
                    className="w-full min-h-11 rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2 text-base sm:text-sm text-[#171513] focus:border-[#ff6b3d] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sub-category" className="block text-xs font-bold text-[#171513] mb-1">
                    Category
                  </label>
                  <select
                    id="sub-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-11 rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2 text-base sm:text-sm text-[#171513] focus:border-[#ff6b3d] focus:outline-none"
                  >
                    <option value="B2B SaaS & AI">B2B SaaS &amp; AI</option>
                    <option value="AI Agents & Dev Infra">AI Agents &amp; Dev Infra</option>
                    <option value="FinTech & Payments">FinTech &amp; Payments</option>
                    <option value="DeepTech & Hardware">DeepTech &amp; Hardware</option>
                    <option value="Developer Tools">Developer Tools</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="sub-desc" className="block text-xs font-bold text-[#171513] mb-1">
                  Product Summary for Portal Forms
                </label>
                <textarea
                  id="sub-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your wedge, customer workflow, and traction in 1–2 sentences."
                  className="w-full rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#171513] focus:border-[#ff6b3d] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 min-h-11 cursor-pointer text-xs text-[#5e5750]">
                <input
                  type="checkbox"
                  checked={tailorWithAi}
                  onChange={(e) => setTailorWithAi(e.target.checked)}
                  className="h-4 w-4 accent-[#ff6b3d]"
                />
                <span>Tailor each portal&apos;s pitch blurb from these facts before queueing</span>
              </label>

              {isLoaded && !isSignedIn ? (
                <div className="space-y-2 pt-1">
                  <Link
                    href={signUpLaunchUrl}
                    onClick={() => {
                      initPostHog();
                      trackPostHogEvent("signup_started", { source: "hero" });
                    }}
                    className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#171513] px-5 py-3.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-black active:scale-[0.98] transition-all"
                  >
                    <Sparkles className="h-4 w-4 text-[#ff6b3d]" />
                    <span>Sign Up to Queue {selectedSlugs.length} Verified Docket{selectedSlugs.length === 1 ? "" : "s"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <p className="text-[11px] text-center text-[#746b61]">
                    1st verified submission is free · Generates live <span className="font-mono">/proof/[docketId]</span> receipts
                  </p>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#171513] px-5 py-3.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-black active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4 text-[#ff6b3d]" />
                  <span>
                    {isSubmitting
                      ? `Queueing ${selectedSlugs.length} Dockets...`
                      : `Queue ${selectedSlugs.length} Verified Submission${selectedSlugs.length === 1 ? "" : "s"}`}
                  </span>
                </button>
              )}
            </form>

            {createdBatch && (
              <div className="mt-5 p-4 rounded-2xl bg-white border border-[#107e3e]/30 shadow-2xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#107e3e]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{createdBatch.dockets.length} Verified Submission Docket{createdBatch.dockets.length === 1 ? "" : "s"} Queued</span>
                  </div>
                  <Link
                    href="/app/tracker"
                    className="text-xs font-bold text-[#ff6b3d] hover:text-[#e85b2e] underline"
                  >
                    Open Tracker →
                  </Link>
                </div>
                <ul className="space-y-2">
                  {createdBatch.dockets.map((docket) => (
                    <li
                      key={docket.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#171513]/[0.08] bg-[#fcfaf7] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#171513]">{docket.targetName}</span>
                        <span className="ml-2 font-mono text-[11px] font-bold text-[#ff6b3d]">{docket.docketCode}</span>
                      </div>
                      <Link
                        href={docket.proofUrl}
                        className="inline-flex min-h-11 items-center gap-1 font-bold text-[#171513] hover:text-[#ff6b3d] underline"
                      >
                        <span>Verify Proof</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
