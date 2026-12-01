"use client";

import React from "react";
import { Header } from "./header";
import { HomepageHero } from "./homepage-hero";
import { LogoRailSection } from "./logo-rail-section";
import { StatsStrip } from "./stats-strip";
import { HowItWorksSection } from "./how-it-works-section";
import { MatchedProgramsSection } from "./matched-programs-section";
import { ProductProofSection } from "./product-proof-section";
import { FAQSection } from "./faq-section";
import { CinematicFooter } from "./cinematic-footer";

export function PublicHomepage() {
  return (
    <main className="min-h-screen bg-[#eee3d6] text-[#171513]" data-theme="public">
      <Header />
      <div className="relative z-10 bg-[#f6f1ea] shadow-[0_40px_80px_rgba(0,0,0,0.15)] rounded-b-[40px] pb-8">
        <HomepageHero />
        <LogoRailSection />
        <StatsStrip />
        <HowItWorksSection />
        <ProductProofSection />
        <MatchedProgramsSection />
        <FAQSection />
      </div>

      <CinematicFooter />
    </main>
  );
}
