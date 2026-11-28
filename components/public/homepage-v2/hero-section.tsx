"use client";

import React, { useRef, useState } from "react";
import { ArrowRight, FileText, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { ecosystemPrograms } from "@/components/public/homepage/homepage-data";
import { ProgramMark } from "@/components/public/homepage/program-mark";
import { HeroFloatingCards } from "./hero-floating-cards";

interface HeroSectionProps {
  currency?: "inr" | "usd";
  liveCatalogCount?: number;
  onStartInlineRoast?: (initialInput: string, file?: File | null) => void;
}

const MAX_HERO_PDF_BYTES = 10 * 1024 * 1024;

export function HeroSection({
  currency = "inr",
  liveCatalogCount = 43,
  onStartInlineRoast,
}: HeroSectionProps) {
  const [deckInput, setDeckInput] = useState("");
  const [attachedPdf, setAttachedPdf] = useState<File | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const packPrice = currency === "inr" ? "₹3,000" : "$35";
  const programCountLabel = liveCatalogCount > 0 ? String(liveCatalogCount) : "43";

  const stats = [
    {
      value: "2.4 min",
      label: "Average partner skim time before an uncalibrated deck gets passed.",
    },
    {
      value: programCountLabel,
      label: "Grants, accelerators, seed VCs, and startup perks audited against official sites.",
    },
    {
      value: packPrice,
      label: "One-time Launch Pack for 15 curated filings with non-expiring credits.",
    },
    {
      value: "48h SLA",
      label: "Verified filing proof docket turnaround backed by a 100% money-back refund.",
    },
  ];

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_HERO_PDF_BYTES) {
      toast.error("Pitch deck PDF must be 10 MB or smaller.", { id: "hero-pdf-size-error" });
      event.target.value = "";
      return;
    }
    setAttachedPdf(file);
    toast.success(`Attached ${file.name}`, {
      id: "hero-pdf-attached",
      description: "Click Get Grilled Free to extract slides and run your teardown.",
    });
  };

  const clearAttachedPdf = () => {
    setAttachedPdf(null);
    if (pdfInputRef.current) {
      pdfInputRef.current.value = "";
    }
  };

  const handleQuickRoast = (e: React.FormEvent) => {
    e.preventDefault();
    const inputVal = deckInput.trim();

    if (onStartInlineRoast) {
      onStartInlineRoast(inputVal, attachedPdf);
      if (typeof document !== "undefined") {
        const roastEl = document.getElementById("roast");
        if (roastEl) {
          roastEl.scrollIntoView({ behavior: "smooth" });
        }
      }
      if (!inputVal && !attachedPdf) {
        toast("Browsing interactive slide teardown", {
          id: "hero-quick-roast",
          description: "Inspect sector red flags below, attach a PDF, or paste your startup URL.",
        });
      }
      return;
    }

    if (!inputVal && !attachedPdf) {
      toast("Paste your startup link or attach a PDF deck to start the roast", {
        id: "hero-quick-roast",
      });
    }
  };

  return (
    <>
      <section className="relative overflow-hidden bg-[#f6f1ea] pt-14 pb-16 sm:pt-24 sm:pb-28">
        {/* Subtle parchment warm wash at crown */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_75%_50%_at_50%_-10%,rgba(189,78,40,0.07),transparent_70%)]"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-[1340px] px-4 sm:px-6 xl:px-10">
          {/* Quiet peripheral accelerator framing */}
          <HeroFloatingCards />

          {/* Airy, scannable center stack */}
          <div className="relative z-20 mx-auto flex sm:min-h-[540px] max-w-[780px] flex-col items-center justify-center text-center">
            <h1 className="w-full">
              <span className="block text-[clamp(2.4rem,5.2vw,4.1rem)] font-bold leading-[0.98] tracking-[-0.045em] text-[#171513]">
                Stop pitching blind.
              </span>
              <span
                className="mt-2 sm:mt-2.5 block text-[clamp(2.15rem,4.5vw,3.65rem)] leading-[1.06] tracking-[-0.02em] text-[#171513] italic font-normal"
                style={{ fontFamily: "var(--font-instrument)" }}
              >
                Get grilled before VCs pass.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-[520px] text-[14px] sm:text-[15px] leading-[1.55] text-[#5f584f]">
              Drop your deck or URL to fix red flags and match active investors.
            </p>

            {/* Clean single-composer pill bar supporting URL/summary or PDF upload */}
            <form onSubmit={handleQuickRoast} className="mt-7 sm:mt-8 w-full max-w-[560px]">
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Attach pitch deck PDF up to 10 MB"
              />

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-2xl sm:rounded-full border border-[#171513]/[0.11] bg-white p-1.5 shadow-[0_10px_32px_rgba(18,15,11,0.06)] focus-within:border-[#bd4e28]/45 focus-within:ring-4 focus-within:ring-[#bd4e28]/[0.08] transition-[border-color,box-shadow] duration-150">
                <div className="flex flex-1 min-w-0 items-center gap-2 pl-3 pr-1 min-h-11">
                  <FileText className="h-4 w-4 shrink-0 text-[#645d54]" aria-hidden="true" />
                  {attachedPdf ? (
                    <div className="flex flex-1 min-w-0 items-center justify-between gap-2 rounded-full bg-[#f6f1ea] px-3 py-1.5 text-xs font-semibold text-[#171513]">
                      <span className="truncate">{attachedPdf.name}</span>
                      <button
                        type="button"
                        onClick={clearAttachedPdf}
                        aria-label="Remove attached PDF"
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full hover:bg-[#171513]/10 text-[#5f584f] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={deckInput}
                      onChange={(e) => setDeckInput(e.target.value)}
                      placeholder="Paste deck URL or summary..."
                      aria-label="Startup URL, pitch deck link, or summary"
                      className="w-full min-w-0 bg-transparent text-base sm:text-sm text-[#171513] placeholder:text-[#645d54] outline-none"
                    />
                  )}

                  {!attachedPdf && (
                    <button
                      type="button"
                      onClick={() => pdfInputRef.current?.click()}
                      title="Attach PDF pitch deck (up to 10 MB)"
                      className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-[#171513]/[0.09] bg-[#fcfaf7] px-2.5 py-1 text-xs font-semibold text-[#171513] hover:bg-[#eee3d6] transition-colors cursor-pointer"
                    >
                      <Paperclip className="h-3.5 w-3.5 text-[#5f584f]" />
                      <span>PDF</span>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-11 inline-flex items-center justify-center gap-2 rounded-xl sm:rounded-full bg-[#bd4e28] hover:bg-[#a64122] active:scale-[0.97] px-6 py-2.5 text-sm font-semibold text-white transition-[background-color,transform] duration-150 shrink-0 cursor-pointer"
                >
                  <span>Get Grilled Free</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>

            <p className="mt-3.5 text-[12px] text-[#645d54]">
              Free 1st deck roast · No credit card required
            </p>
          </div>
        </div>
      </section>

      {/* Restored Original Marquee Logo Rail (#eee3d6 sand band) */}
      <section className="relative border-y border-[#e3d6c7] bg-[#eee3d6] py-5">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 xl:px-8">
          <div className="text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5f584f]">
            Calibrated against official portals &amp; selection criteria
          </div>
        </div>

        <div className="logo-rail-viewport relative mt-4 overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#eee3d6] to-transparent sm:w-24" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#eee3d6] to-transparent sm:w-24" />

          <div className="logo-rail-strip">
            {ecosystemPrograms.map((program) => (
              <div
                key={program.id || program.name}
                className="flex min-w-[210px] items-center gap-3.5 rounded-[22px] border border-[#171513]/[0.08] bg-white/95 px-4 py-3 shadow-[0_6px_20px_rgba(18,15,11,0.04)]"
              >
                <ProgramMark
                  program={{ id: program.id, mark: program.mark, name: program.name, slug: program.slug }}
                  size={36}
                />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold leading-tight tracking-[-0.02em] text-[#171513]">
                    {program.name}
                  </div>
                  <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#645d54]">
                    {program.label}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div aria-hidden="true" className="logo-rail-strip logo-rail-strip--duplicate">
            {ecosystemPrograms.map((program) => (
              <div
                key={`${program.id || program.name}-dup`}
                className="flex min-w-[210px] items-center gap-3.5 rounded-[22px] border border-[#171513]/[0.08] bg-white/95 px-4 py-3 shadow-[0_6px_20px_rgba(18,15,11,0.04)]"
              >
                <ProgramMark
                  program={{ id: program.id, mark: program.mark, name: program.name, slug: program.slug }}
                  size={36}
                />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold leading-tight tracking-[-0.02em] text-[#171513]">
                    {program.name}
                  </div>
                  <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#645d54]">
                    {program.label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Restored Original Editorial Stats Strip (#f1e8dc clay band) */}
      <section className="border-b border-[#d9cebf] bg-[#f1e8dc] px-4 py-12 sm:px-6 xl:px-8">
        <div className="mx-auto max-w-[1180px]">
          <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-4 xl:gap-0">
            {stats.map((stat, index) => (
              <div
                key={stat.value}
                className={`px-0 py-1 xl:px-8 ${
                  index < stats.length - 1 ? "xl:border-r xl:border-[#171513]/[0.08]" : ""
                }`}
              >
                <div className="text-[32px] sm:text-[34px] font-bold leading-none tracking-[-0.04em] text-[#171513] tabular-nums">
                  {stat.value}
                </div>
                <p className="mt-2.5 max-w-[250px] text-[14px] leading-[1.55] text-[#5f584f]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
