"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Flame,
  AlertTriangle,
  ArrowRight,
  Copy,
  Check,
  RotateCcw,
  FileText,
  Loader2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { initPostHog, trackPostHogEvent } from "@/lib/analytics/posthog";
import { EMIL_SPRINGS, triggerConfettiBurst } from "./motion-primitives";
import { SECTOR_ARCHETYPES, type SectorArchetype } from "./deck-roaster-archetypes";

export interface FreeFilingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTarget?: string;
}

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      theme?: "light" | "dark" | "auto";
      callback?: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
};

type WindowWithTurnstile = Window & {
  turnstile?: TurnstileApi;
};

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
const TURNSTILE_SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const STORAGE_DRAFT_KEY = "fundme_deck_roast_draft_v2";
const STORAGE_ROAST_KEY = "fundme_deck_roast_result_v2";

interface BlindSpotItem {
  id: string;
  title: string;
  critique: string;
  severity: string;
}

interface SlideTeardownItem {
  slideIndex: number;
  title: string;
  grade: "strong" | "weak" | "fatal";
  vcCritique: string;
  rewritePrompt: string;
}

interface StagedRoast {
  id: string;
  persisted: boolean;
  persistenceWarning: string | null;
  claimToken: string | null;
  shareUrl: string | null;
  claimUrl: string | null;
  startupName: string;
  websiteUrl: string;
  email: string;
  score: number;
  verdict: string;
  blindspots: BlindSpotItem[];
  slideTeardowns: SlideTeardownItem[];
  parsedDeck: { filename: string; pageCount: number; detectedSections: string[] } | null;
  aiModel: string;
  emailDispatched: boolean;
  timestamp: string;
}

function readStoredDraft(): { startupName?: string; websiteUrl?: string; email?: string } {
  if (typeof window === "undefined") return {};
  try {
    const saved = window.localStorage.getItem(STORAGE_DRAFT_KEY);
    return saved ? JSON.parse(saved) || {} : {};
  } catch {
    return {};
  }
}

function readStoredRoast(): StagedRoast | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(STORAGE_ROAST_KEY);
    if (!saved) return null;
    const parsed: StagedRoast = JSON.parse(saved);
    if (parsed?.id && typeof parsed?.score === "number" && parsed?.verdict) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function FreeFilingModal({
  isOpen,
  onClose,
  initialTarget,
}: FreeFilingModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const [startupName, setStartupName] = useState(() => readStoredDraft().startupName || "");
  const [websiteUrl, setWebsiteUrl] = useState(() => readStoredDraft().websiteUrl || "");
  const [email, setEmail] = useState(() => readStoredDraft().email || "");
  const [sector, setSector] = useState<SectorArchetype["id"]>("b2b-saas");
  const [pitchDeckFile, setPitchDeckFile] = useState<File | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const targetFocus = initialTarget?.trim() || "pre-seed";
  const [formError, setFormError] = useState<string | null>(null);
  const [roastResult, setRoastResult] = useState<StagedRoast | null>(() => readStoredRoast());
  const [status, setStatus] = useState<"form" | "roasting" | "result">(() => (readStoredRoast() ? "result" : "form"));
  const [copied, setCopied] = useState(false);

  // Mount explicit Cloudflare Turnstile widget when site key is configured
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !isOpen || status !== "form") return;
    let cancelled = false;

    const mountWidget = () => {
      const api = (window as WindowWithTurnstile).turnstile;
      if (cancelled || !api || !turnstileContainerRef.current) return;
      if (turnstileWidgetIdRef.current) {
        try {
          api.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignore stale widget removal
        }
        turnstileWidgetIdRef.current = null;
      }
      turnstileWidgetIdRef.current = api.render(turnstileContainerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        action: "roast",
        theme: "light",
        callback: (token) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => setTurnstileToken(""),
      });
    };

    if ((window as WindowWithTurnstile).turnstile) {
      mountWidget();
    } else {
      let script = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_SRC}"]`);
      if (!script) {
        script = document.createElement("script");
        script.src = TURNSTILE_SCRIPT_SRC;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", mountWidget);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", mountWidget);
        const api = (window as WindowWithTurnstile).turnstile;
        if (turnstileWidgetIdRef.current && api) {
          try {
            api.remove(turnstileWidgetIdRef.current);
          } catch {
            // Ignore
          }
          turnstileWidgetIdRef.current = null;
        }
      };
    }

    return () => {
      cancelled = true;
      const api = (window as WindowWithTurnstile).turnstile;
      if (turnstileWidgetIdRef.current && api) {
        try {
          api.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignore
        }
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [isOpen, status]);

  // Persist draft changes to localStorage
  useEffect(() => {
    if (typeof window === "undefined" || !isOpen) return;
    try {
      window.localStorage.setItem(
        STORAGE_DRAFT_KEY,
        JSON.stringify({ startupName, websiteUrl, email }),
      );
    } catch {
      // Ignore storage write errors
    }
  }, [startupName, websiteUrl, email, isOpen]);

  // Track PostHog modal view on open
  useEffect(() => {
    if (isOpen) {
      initPostHog();
      trackPostHogEvent("save_cta_clicked", { source: "hero" });
    }
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    setFormError(null);
    if (!selected) {
      setPitchDeckFile(null);
      return;
    }
    if (!selected.name.toLowerCase().endsWith(".pdf") && selected.type !== "application/pdf") {
      setFormError("Pitch deck must be a PDF file.");
      toast.error("Pitch deck must be a PDF file.", { id: "deck-roast-complete" });
      return;
    }
    if (selected.size > MAX_PDF_BYTES) {
      setFormError("Pitch deck exceeds the 10 MB size limit.");
      toast.error("Pitch deck exceeds 10 MB limit.", { id: "deck-roast-complete" });
      return;
    }
    setPitchDeckFile(selected);
  };

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setFormError(null);

      const cleanStartup = startupName.trim();
      const cleanWebsite = websiteUrl.trim();
      const cleanEmail = email.trim();

      if (!cleanStartup || !cleanEmail) {
        setFormError("Enter your startup name and work email.");
        return;
      }
      if (!pitchDeckFile && !cleanWebsite) {
        setFormError("Upload a PDF pitch deck or enter your website / deck link.");
        return;
      }
      if (TURNSTILE_SITE_KEY && !turnstileToken) {
        setFormError("Please complete the verification check before continuing.");
        toast.error("Please complete the verification check.", { id: "deck-roast-complete" });
        return;
      }

      trackPostHogEvent("result_viewed", { source: "hero" });
      setStatus("roasting");

      const formData = new FormData();
      formData.append("startupName", cleanStartup);
      if (cleanWebsite) formData.append("websiteUrl", cleanWebsite);
      formData.append("email", cleanEmail);
      formData.append("sector", sector);
      formData.append("targetFocus", targetFocus);
      if (turnstileToken) formData.append("turnstileToken", turnstileToken);
      if (pitchDeckFile) {
        formData.append("pitchDeck", pitchDeckFile);
      }

      const roastPromise = fetch("/api/roast", {
        method: "POST",
        body: formData,
      }).then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          throw new Error(data?.error || "Could not complete pitch deck roast.");
        }
        return data;
      });

      toast.promise(roastPromise, {
        id: "deck-roast-complete",
        loading: pitchDeckFile
          ? `Parsing slides from ${pitchDeckFile.name}...`
          : "Fetching startup evidence & running partner teardown...",
        success: (data) => ({
          message: `Pitch deck roast ready: ${data.readinessScore}/100`,
          description: `${data.verdict} • ${(data.fatalBlindSpots || []).length} blind spots flagged.`,
        }),
        error: (err) => (err instanceof Error ? err.message : "Deck roast failed. Please retry."),
      });

      try {
        const data = await roastPromise;
        const timestamp = new Date().toLocaleString("en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        });

        const persisted = data.persisted !== false;
        const claimToken: string | null = persisted && typeof data.claimToken === "string" ? data.claimToken : null;
        const shareUrl: string | null =
          claimToken ? `/app/preview?claim_token=${encodeURIComponent(claimToken)}` : null;
        const claimUrl: string | null =
          shareUrl ? `/sign-up?redirect_url=${encodeURIComponent(shareUrl)}` : null;

        const newRoast: StagedRoast = {
          id: claimToken ? claimToken.slice(0, 8).toUpperCase() : "PREVIEW",
          persisted,
          persistenceWarning: data.persistenceWarning || null,
          claimToken,
          shareUrl,
          claimUrl,
          startupName: data.startupName || cleanStartup,
          websiteUrl: cleanWebsite,
          email: cleanEmail,
          score: data.readinessScore,
          verdict: data.verdict || "Evidence Review Complete",
          blindspots: Array.isArray(data.fatalBlindSpots) ? data.fatalBlindSpots : [],
          slideTeardowns: Array.isArray(data.slideTeardowns) ? data.slideTeardowns : [],
          parsedDeck: data.parsedDeck || null,
          aiModel: data.aiModel || "deterministic-baseline",
          emailDispatched: Boolean(data.emailDispatched),
          timestamp,
        };

        setRoastResult(newRoast);
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(STORAGE_ROAST_KEY, JSON.stringify(newRoast));
          } catch {
            // Ignore
          }
        }
        setStatus("result");
        triggerConfettiBurst();
      } catch (err) {
        if (TURNSTILE_SITE_KEY) {
          const api = (window as WindowWithTurnstile).turnstile;
          if (turnstileWidgetIdRef.current && api) {
            try {
              api.reset(turnstileWidgetIdRef.current);
            } catch {
              // Ignore
            }
          }
          setTurnstileToken("");
        }
        setFormError(err instanceof Error ? err.message : "Deck roast failed. Please check your inputs and retry.");
        setStatus("form");
      }
    },
    [startupName, websiteUrl, email, sector, targetFocus, pitchDeckFile, turnstileToken],
  );

  const handleCopyReport = () => {
    if (!roastResult || typeof window === "undefined") return;
    const reportText = `FundMe Pitch Deck Roast Report (Docket #${roastResult.id})
Startup: ${roastResult.startupName}
Readiness Score: ${roastResult.score}/100 (${roastResult.verdict})
Blind Spots Identified:
${roastResult.blindspots.map((b, i) => `${i + 1}. ${b.title}: ${b.critique}`).join("\n")}
Generated on ${roastResult.timestamp} via tryfundme.in`;

    navigator.clipboard?.writeText(reportText);
    setCopied(true);
    toast.success("Roast summary copied to clipboard!", {
      id: "roast-clipboard-copy",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setRoastResult(null);
    setPitchDeckFile(null);
    setTurnstileToken("");
    setFormError(null);
    setStatus("form");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_ROAST_KEY);
      } catch {
        // Ignore
      }
    }
  };

  const signUpHref = roastResult?.claimToken
    ? `/sign-up?redirect_url=${encodeURIComponent(`/app/preview?claim_token=${roastResult.claimToken}`)}`
    : "/sign-up?redirect_url=%2Fapp%2Fpreview";
  const previewHref = roastResult?.claimToken
    ? `/app/preview?claim_token=${encodeURIComponent(roastResult.claimToken)}`
    : "/assessment";

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#171513]/70 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Free Pitch Deck Roast"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={EMIL_SPRINGS.drawerSlide}
            className="relative w-full max-w-xl rounded-3xl bg-[#fcfaf7] border border-[#171513]/[0.12] shadow-2xl overflow-hidden z-10 my-8 max-h-[90vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#171513]/[0.08] px-6 py-4 bg-white shrink-0">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#bd4e28]/10 text-[#bd4e28]">
                  <Flame className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#171513]">
                    Free Pitch Deck Roast
                    {targetFocus !== "pre-seed" ? ` · ${targetFocus}` : ""}
                  </h3>
                  <p className="text-[11px] text-[#5f584f]">
                    Real Slide-by-Slide Scrutiny • 100% Free • Zero Credit Card Required
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                className="flex h-11 w-11 items-center justify-center rounded-full text-[#5f584f] hover:bg-[#171513]/[0.06] hover:text-[#171513] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto">
              {status === "form" && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {formError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#a33b1d]/30 bg-[#faf5ee] px-3.5 py-2.5 text-xs font-medium text-[#a33b1d]"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#171513] mb-1.5">
                        Startup Name
                      </label>
                      <input
                        type="text"
                        required
                        value={startupName}
                        onChange={(e) => setStartupName(e.target.value)}
                        placeholder="e.g. PayPilot AI"
                        className="w-full min-h-11 rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#171513] focus:border-[#bd4e28] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#171513] mb-1.5">
                        Sector Focus
                      </label>
                      <select
                        value={sector}
                        onChange={(e) => setSector(e.target.value as SectorArchetype["id"])}
                        className="w-full min-h-11 rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#171513] focus:border-[#bd4e28] focus:outline-none"
                      >
                        {SECTOR_ARCHETYPES.map((arch) => (
                          <option key={arch.id} value={arch.id}>
                            {arch.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* PDF Pitch Deck Dropzone */}
                  <div>
                    <label className="block text-xs font-bold text-[#171513] mb-1.5">
                      Pitch Deck PDF (Optional, up to 10 MB)
                    </label>
                    <label className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#171513]/[0.2] bg-white px-4 py-4 text-center cursor-pointer hover:border-[#bd4e28] hover:bg-[#faf5ee] transition-colors">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                      {pitchDeckFile ? (
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#107e3e]">
                          <FileText className="h-4 w-4 shrink-0" />
                          <span className="truncate max-w-[260px]">{pitchDeckFile.name}</span>
                          <span className="text-[#5f584f]">
                            ({Math.max(1, Math.round(pitchDeckFile.size / 1024))} KB)
                          </span>
                        </div>
                      ) : (
                        <>
                          <Upload className="h-5 w-5 text-[#bd4e28]" />
                          <span className="text-xs font-semibold text-[#171513]">
                            Click to attach PDF pitch deck
                          </span>
                          <span className="text-[11px] text-[#5f584f]">
                            Extracts every slide text for partner critique • Max 10 MB
                          </span>
                        </>
                      )}
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#171513] mb-1.5">
                      Website URL or Deck Link
                    </label>
                    <input
                      type="text"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="e.g. https://paypilot.ai or docsend.com/view/xxx"
                      className="w-full min-h-11 rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#171513] focus:border-[#bd4e28] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#171513] mb-1.5">
                      Work Email (For Full Report &amp; Claim Link)
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="founder@company.com"
                      className="w-full min-h-11 rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#171513] focus:border-[#bd4e28] focus:outline-none"
                    />
                  </div>

                  {TURNSTILE_SITE_KEY && (
                    <div
                      ref={turnstileContainerRef}
                      data-action="turnstile-spin-v1"
                      className="flex justify-center min-h-[65px]"
                    />
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#bd4e28] px-5 py-3.5 text-sm font-bold text-white shadow-xs hover:bg-[#a64122] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <Flame className="h-4 w-4" />
                      <span>Generate My Pitch Deck Roast</span>
                    </button>
                    <p className="mt-2.5 text-center text-[11px] text-[#5f584f]">
                      100% Free • Zero credit card required • We never train models on your deck
                    </p>
                  </div>
                </form>
              )}

              {status === "roasting" && (
                <div className="py-10 text-center space-y-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#bd4e28]/10 text-[#bd4e28] mx-auto">
                    <Loader2 className="h-7 w-7 animate-spin" />
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-[#171513]">
                      Running Slide-by-Slide Partner Teardown...
                    </h4>
                    <p className="text-xs text-[#5f584f] mt-1">
                      {pitchDeckFile
                        ? `Extracting slides from ${pitchDeckFile.name} and auditing unit evidence.`
                        : "Fetching website signals and scoring against partner investment criteria."}
                    </p>
                  </div>
                </div>
              )}

              {status === "result" && roastResult && (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-white border border-[#171513]/[0.08] p-5 shadow-xs">
                    <div className="flex items-start justify-between gap-4 mb-4 pb-3 border-b border-[#171513]/[0.06]">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-[#5f584f]">
                          Roast Docket #{roastResult.id}
                        </span>
                        <h4 className="text-base font-extrabold text-[#171513]">
                          {roastResult.startupName}
                        </h4>
                        <p className="text-xs font-medium text-[#5f584f] mt-0.5">
                          {roastResult.verdict}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-3xl font-black text-[#bd4e28] tabular-nums">
                          {roastResult.score}
                        </span>
                        <span className="text-xs font-bold text-[#5f584f] tabular-nums">/100</span>
                        <span className="block text-[10px] text-[#5f584f] mt-0.5">
                          {roastResult.aiModel}
                        </span>
                      </div>
                    </div>

                    {!roastResult.persisted && roastResult.persistenceWarning && (
                      <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                        {roastResult.persistenceWarning} Copy this report now before closing.
                      </div>
                    )}

                    {roastResult.parsedDeck && (
                      <div className="mb-4 rounded-xl bg-[#f5fff7] border border-[#107e3e]/20 px-3 py-2 text-xs text-[#107e3e] font-medium">
                        Parsed {roastResult.parsedDeck.pageCount} slides from {roastResult.parsedDeck.filename}
                        {roastResult.parsedDeck.detectedSections.length > 0 && (
                          <span className="text-[#5f584f]">
                            {" "}• Sections: {roastResult.parsedDeck.detectedSections.join(", ")}
                          </span>
                        )}
                      </div>
                    )}

                    <div>
                      <span className="text-xs font-bold text-[#171513] block mb-2">
                        Fatal Blind Spots Flagged:
                      </span>
                      <div className="divide-y divide-[#171513]/[0.08] border-y border-[#171513]/[0.08]">
                        {roastResult.blindspots.slice(0, 4).map((blindspot) => (
                          <div
                            key={blindspot.id}
                            className="flex items-start gap-2 text-xs text-[#171513] py-2.5"
                          >
                            <AlertTriangle className="h-4 w-4 text-[#bd4e28] shrink-0 mt-0.5" />
                            <div>
                              <strong className="block text-[#a33b1d]">{blindspot.title}</strong>
                              <span className="text-[#5f584f]">{blindspot.critique}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {roastResult.slideTeardowns.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-[#171513]/[0.06] space-y-2">
                        <span className="text-xs font-bold text-[#171513] block">
                          Slide-by-Slide Teardown ({roastResult.slideTeardowns.length} slides):
                        </span>
                        <div className="divide-y divide-[#171513]/[0.08] border-y border-[#171513]/[0.08] max-h-48 overflow-y-auto pr-1">
                          {roastResult.slideTeardowns.map((slide) => (
                            <div
                              key={slide.slideIndex}
                              className="py-2.5 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="font-bold text-[#171513] truncate">
                                  Slide {slide.slideIndex}: {slide.title}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                                    slide.grade === "strong"
                                      ? "bg-[#107e3e]/10 text-[#107e3e]"
                                      : slide.grade === "fatal"
                                        ? "bg-[#a33b1d]/10 text-[#a33b1d]"
                                        : "bg-[#bd4e28]/10 text-[#bd4e28]"
                                  }`}
                                >
                                  {slide.grade}
                                </span>
                              </div>
                              <p className="text-[#5f584f] leading-relaxed">{slide.vcCritique}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Primary & Secondary Claim Handoff CTAs */}
                  <div className="space-y-2.5">
                    <Link
                      href={signUpHref}
                      onClick={onClose}
                      className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#bd4e28] px-5 py-3.5 text-sm font-bold text-white shadow-xs hover:bg-[#a64122] transition-all"
                    >
                      <span>Claim Full Report &amp; See Matched Investors/Grants/Perks</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href={previewHref}
                      onClick={onClose}
                      className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-[#171513]/[0.15] bg-white px-4 py-2.5 text-xs font-bold text-[#171513] hover:bg-[#171513]/[0.04] transition-all"
                    >
                      <span>{roastResult.claimToken ? "Preview Workspace Now" : "Open Full Assessment"}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleCopyReport}
                      className="flex-1 min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#171513]/[0.15] bg-white px-4 py-2.5 text-xs font-bold text-[#171513] hover:bg-[#171513]/[0.04] transition-all cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-[#107e3e]" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? "Report Copied" : "Copy Report"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#171513]/[0.15] bg-white px-3.5 py-2.5 text-xs font-bold text-[#5f584f] hover:text-[#171513] transition-all cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
