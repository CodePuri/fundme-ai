"use client";

import React from "react";
import { ProgramMark } from "@/components/public/homepage/program-mark";

export interface FloatingCardData {
  id: string;
  label: string;
  slug?: string;
  mark?: "antler" | "aws";
  category: string;
  side: "left" | "right";
}

export const HERO_FLOATING_CARDS: FloatingCardData[] = [
  { id: "yc", label: "Y Combinator", slug: "y-combinator", category: "Accelerator", side: "left" },
  { id: "techstars", label: "Techstars", slug: "techstars", category: "Accelerator", side: "right" },
  { id: "surge", label: "Peak XV Surge", slug: "peak-xv-surge", category: "Seed Fund", side: "left" },
  { id: "gfs", label: "Google Startups", slug: "google-for-startups-accelerator", category: "Perks & Mentorship", side: "right" },
  { id: "antler", label: "Antler", mark: "antler", slug: "antler", category: "Day Zero Fund", side: "left" },
  { id: "500", label: "500 Global", slug: "500-global", category: "Global Seed", side: "right" },
];

export function HeroFloatingCards() {
  return (
    <aside aria-label="Target Venture Ecosystems" className="w-full mt-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.14em] text-[#8a8276] mb-4">
          Trained on Rejection &amp; Selection Criteria From
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 sm:gap-2.5">
          {HERO_FLOATING_CARDS.map((card) => (
            <div
              key={card.id}
              className="flex items-center gap-2 rounded-xl border border-[#171513]/[0.08] bg-white px-2.5 py-2 shadow-2xs hover:border-[#171513]/[0.2] transition-colors"
            >
              <ProgramMark
                program={{ id: card.id, name: card.label, slug: card.slug, mark: card.mark }}
                size={24}
                className="shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-bold text-[#171513] leading-tight">
                  {card.label}
                </div>
                <div className="truncate text-[10px] text-[#8a8276]">
                  {card.category}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
