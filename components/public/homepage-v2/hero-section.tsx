"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { FileText, Upload, Globe, ArrowRight, ShieldCheck, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { HeroFloatingCards } from "./hero-floating-cards";

interface HeroSectionProps {
  currency?: "inr" | "usd";
  onClaimFreeFiling?: () => void;
  onStartInlineRoast?: (initialInput: string) => void;
}

const SECTOR_OPTIONS = [
  { id: "b2b-saas", label: "B2B SaaS" },
  { id: "fintech", label: "Fintech" },
  { id: "consumer", label: "Consumer & Marketplace" },
  { id: "ai-deeptech", label: "AI & Deeptech" },
  { id: "health-hardware", label: "Climate & Bio" },
];

export function HeroSection({
  onStartInlineRoast,
}: HeroSectionProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<"upload" | "url">("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [urlInput, setUrlInput] = useState<string>("");
  const [selectedSector, setSelectedSector] = useState<string>("b2b-saas");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        toast.error("Please select a PDF file (.pdf up to 25MB)");
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        toast.error("File exceeds 25MB limit.");
        return;
      }
      setSelectedFile(file);
      toast.success(`Loaded deck: ${file.name}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (activeTab === "upload") {
      if (!selectedFile) {
        toast("Select a PDF pitch deck to audit", {
          id: "hero-upload-hint",
          description: "Click browse or drag your deck file into the box.",
        });
        fileInputRef.current?.click();
        return;
      }

      setIsSubmitting(true);
      const loadingToast = toast.loading("Analyzing slides against venture partner criteria...", {
        id: "hero-roast-progress",
      });

      try {
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve, reject) => {
          reader.onload = () => {
            const result = reader.result as string;
            const base64 = result.includes(",") ? result.split(",")[1] : result;
            resolve(base64);
          };
          reader.onerror = reject;
        });
        reader.readAsDataURL(selectedFile);
        const base64Data = await base64Promise;

        const res = await fetch("/api/roast", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pdfBase64: base64Data,
            filename: selectedFile.name,
            sector: selectedSector,
          }),
        });

        const data = await res.json().catch(() => null);

        if (!res.ok || !data?.ok) {
          throw new Error(data?.error || "Could not analyze pitch deck PDF.");
        }

        toast.success(`Audit Complete: ${data.readinessScore}/100 (${data.verdict})`, {
          id: "hero-roast-progress",
        });

        if (data.claimUrl) {
          router.push(data.claimUrl);
        } else {
          const roastEl = document.getElementById("roast");
          if (roastEl) roastEl.scrollIntoView({ behavior: "smooth" });
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to audit deck.", {
          id: "hero-roast-progress",
        });
      } finally {
        setIsSubmitting(false);
      }
    } else {
      const inputVal = urlInput.trim();
      if (!inputVal) {
        toast("Enter a website URL or DocSend link", {
          id: "hero-url-hint",
          description: "Or switch to PDF upload to evaluate your deck directly.",
        });
        return;
      }

      if (onStartInlineRoast) {
        onStartInlineRoast(inputVal);
        const roastEl = document.getElementById("roast");
        if (roastEl) {
          roastEl.scrollIntoView({ behavior: "smooth" });
        }
        return;
      }

      setIsSubmitting(true);
      const loadingToast = toast.loading("Auditing website and pitch positioning...", {
        id: "hero-roast-progress",
      });

      try {
        const res = await fetch("/api/roast", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            websiteUrl: inputVal,
            sector: selectedSector,
          }),
        });

        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          throw new Error(data?.error || "Could not analyze website link.");
        }

        toast.success(`Audit Complete: ${data.readinessScore}/100`, {
          id: "hero-roast-progress",
        });

        if (data.claimUrl) {
          router.push(data.claimUrl);
        } else {
          const roastEl = document.getElementById("roast");
          if (roastEl) roastEl.scrollIntoView({ behavior: "smooth" });
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to analyze link.", {
          id: "hero-roast-progress",
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <section className="relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24 bg-[#fcfaf7]">
      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        {/* Header Block */}
        <div className="mx-auto flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#171513]/[0.1] bg-white px-3.5 py-1 text-xs font-semibold text-[#5f584f] shadow-2xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff6b3d]" aria-hidden="true" />
            <span>Venture Pitch Deck Audit &amp; Funding Matching</span>
          </div>

          <h1 className="mt-6 max-w-3xl">
            <span className="block text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[#171513] leading-[1.08]">
              You spent weeks polishing your deck.
            </span>
            <span className="mt-2 block text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#ff6b3d] leading-[1.12]">
              Nobody opened it, or they ghosted after slide 3.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-[#5f584f]">
            Investors spend <strong>2.4 minutes</strong> on a deck before saying no. Get grilled before VCs grill you. Spot fatal blind spots across your narrative, see slide-by-slide rewrites, and match with verified grants, accelerators, and funds.
          </p>
        </div>

        {/* VC Boom-style Interactive Diagnostic Console */}
        <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-[#171513]/[0.12] bg-white p-4 sm:p-6 shadow-sm">
          {/* Mode Switcher Tabs */}
          <div className="flex items-center justify-between border-b border-[#171513]/[0.08] pb-3 mb-4">
            <div className="inline-flex items-center rounded-xl bg-[#171513]/[0.04] p-1 border border-[#171513]/[0.06]">
              <button
                type="button"
                onClick={() => setActiveTab("upload")}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "upload"
                    ? "bg-white text-[#171513] shadow-xs"
                    : "text-[#5f584f] hover:text-[#171513]"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Upload Deck (PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("url")}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "url"
                    ? "bg-white text-[#171513] shadow-xs"
                    : "text-[#5f584f] hover:text-[#171513]"
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Startup URL / Link</span>
              </button>
            </div>

            <span className="hidden sm:inline-block text-[11px] font-medium text-[#8a8276]">
              Instant 90-sec diagnosis
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {activeTab === "upload" ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="group relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#171513]/[0.15] bg-[#fcfaf7] px-6 py-8 text-center transition-all hover:border-[#ff6b3d] hover:bg-[#ff6b3d]/[0.02] cursor-pointer"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white border border-[#171513]/[0.1] text-[#ff6b3d] shadow-2xs group-hover:scale-105 transition-transform">
                  <Upload className="h-5 w-5" />
                </div>
                {selectedFile ? (
                  <div className="mt-3">
                    <div className="text-sm font-bold text-[#171513]">{selectedFile.name}</div>
                    <div className="text-xs text-[#8a8276]">
                      {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB • Click to replace
                    </div>
                  </div>
                ) : (
                  <div className="mt-3">
                    <div className="text-sm font-bold text-[#171513]">
                      Click to upload pitch deck (PDF) or drag &amp; drop
                    </div>
                    <div className="text-xs text-[#8a8276] mt-0.5">
                      Multi-page pitch decks supported up to 25MB
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-[#171513]/[0.12] bg-[#fcfaf7] px-3.5 py-2.5 focus-within:border-[#ff6b3d] focus-within:bg-white transition-all">
                <Globe className="h-5 w-5 text-[#8a8276] shrink-0" />
                <input
                  type="text"
                  aria-label="Startup website or pitch deck link"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://yourstartup.com or DocSend URL..."
                  className="w-full text-base sm:text-sm text-[#171513] placeholder:text-[#8a8276] bg-transparent outline-none"
                />
              </div>
            )}

            {/* Sector Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
              <span className="text-xs font-semibold text-[#5f584f]">Target Sector:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {SECTOR_OPTIONS.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSelectedSector(sec.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      selectedSector === sec.id
                        ? "bg-[#171513] text-white"
                        : "bg-[#171513]/[0.04] text-[#5f584f] hover:bg-[#171513]/[0.08]"
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </div>
            </div>

            {/* CTA Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6b3d] px-6 py-3 text-sm font-bold text-white shadow-xs hover:bg-[#e85b2e] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
            >
              <span>{isSubmitting ? "Auditing Pitch Narrative..." : "Get Grilled Free"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            {/* Quiet, unslop confidentiality assurance */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#8a8276] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#107e3e]" />
                100% Confidential
              </span>
              <span>•</span>
              <span>Zero public AI model training</span>
              <span>•</span>
              <span>Instant slide-by-slide diagnosis</span>
            </div>
          </form>
        </div>

        {/* Grounded Venture Accelerator & Fund Dock */}
        <HeroFloatingCards />
      </div>
    </section>
  );
}
