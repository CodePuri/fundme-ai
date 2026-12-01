"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ProgramMark } from "./program-mark";
import { SectionReveal } from "./section-reveal";
import { EASE_OUT } from "@/lib/animations";

const trustLogos: { name: string; slug?: string; mark?: "antler" | "aws" | "default" }[] = [
  { name: "Y Combinator", slug: "y-combinator" },
  { name: "Techstars", slug: "techstars" },
  { name: "Antler", mark: "antler" },
  { name: "500 Global", slug: "500-global" },
  { name: "Startup India", slug: "startup-india" },
  { name: "Startup India Seed Fund", slug: "startup-india-seed-fund" },
  { name: "MeitY TIDE 2.0", slug: "meity-tide-2-0" },
  { name: "BIRAC BIG", slug: "birac-big" },
  { name: "SIDBI Fund of Funds", slug: "sidbi-fund-of-funds" },
  { name: "AWS Activate", mark: "aws" },
  { name: "Google for Startups", slug: "google-for-startups-accelerator" },
  { name: "Microsoft for Startups", slug: "microsoft-for-startups" },
  { name: "NVIDIA Inception", slug: "nvidia-inception" },
];

function LogoRailCard({
  name,
  label,
  mark,
  slug,
  id,
}: {
  id: string;
  name: string;
  slug?: string;
  mark?: any;
  label: string;
}) {
  return (
    <div className="flex min-w-[220px] items-center gap-4 rounded-[26px] border border-black/8 bg-white/90 px-5 py-4 shadow-[0_10px_28px_rgba(18,15,11,0.05)] backdrop-blur-sm">
      <ProgramMark
        className="shadow-[0_10px_24px_rgba(18,15,11,0.06)]"
        program={{ id, mark, name, slug }}
        size={40}
      />
      <div className="min-w-0">
        <div className="text-[14px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#171513]">{name}</div>
        <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#615a51]">{label}</div>
      </div>
    </div>
  );
}

export function LogoRailSection() {
  const shouldReduceMotion = useReducedMotion();

  const programsToRender = trustLogos.map((tl, i) => ({
    id: tl.slug || `prog-${i}`,
    name: tl.name,
    slug: tl.slug,
    mark: tl.mark as any,
    label: "Program",
  }));

  return (
    <section className="relative border-y border-[#e3d6c7] bg-[#eee3d6] py-4">
      <SectionReveal className="mx-auto max-w-[1240px] px-4 sm:px-6 xl:px-8">
        <div className="text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8b8276]">Now matching with</div>
      </SectionReveal>

      <motion.div
        className="logo-rail-viewport relative mt-5 overflow-hidden"
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.2 }}
        viewport={{ once: true }}
        whileInView={shouldReduceMotion ? undefined : { opacity: 1 }}
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#eee3d6] to-transparent sm:w-24" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#eee3d6] to-transparent sm:w-24" />

        <div className="logo-rail-strip">
          {programsToRender.map((program) => (
            <LogoRailCard key={program.id} {...program} />
          ))}
        </div>

        <div
          aria-hidden="true"
          className="logo-rail-strip logo-rail-strip--duplicate"
        >
          {programsToRender.map((program) => (
            <LogoRailCard key={`${program.id}-duplicate`} {...program} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}
