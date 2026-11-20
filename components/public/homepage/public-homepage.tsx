"use client";

import { Suspense, type ReactNode, useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FilePenLine,
  FileText,
  Menu,
  Sparkles,
  Target,
  Upload,
  X,
} from "lucide-react";
import { motion, useScroll, useTransform, useMotionValueEvent } from "framer-motion";
import { UserButton } from "@clerk/nextjs";
import { useMounted } from "@/lib/hooks/use-mounted";
import { useSafeReducedMotion } from "@/lib/hooks/use-safe-reduced-motion";
import { useProductAuthState } from "@/lib/hooks/use-product-auth-state";

// import { PublicAuthController } from "@/components/public/public-auth-controller";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { cn } from "@/lib/utils";
import {
  EASE_OUT,
  fadeRise,
  fadeRiseSmall,
  fadeRiseWithDelay,
  scaleIn,
  staggerContainer,
  hoverLift,
  tapCompress,
  useCountUp,
  useInViewOnce,
} from "@/lib/animations";

import {
  ecosystemPrograms,
  homepageStats,
  proofHighlights,
  proofStages,
  proofTrackerSummary,
  proofWhyItems,
  storySteps,
} from "./homepage-data";
import { availabilityLabel, findOfficialOpportunity, getOpportunityAvailability, type OfficialOpportunity } from "@/lib/opportunities/inventory";
import { ProgramMark } from "./program-mark";

/* ─── Local variants ─────────────────────────────────────────── */

const heroStagger = staggerContainer(0.12, 0.15);

const cardStagger = staggerContainer(0.1, 0);

const navItems = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Programs", href: "#matched-programs" },
  { label: "Pricing", href: "#pricing" },
  { label: "For Founders", href: "#for-founders" },
  { label: "Explore", href: "/search" },
] as const;

const stepIcons = {
  upload: Upload,
  match: Target,
  draft: FilePenLine,
} as const;

/* ─── Utility ────────────────────────────────────────────────── */

function SectionReveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const shouldReduceMotion = useSafeReducedMotion();

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.7, ease: EASE_OUT, delay }}
      viewport={{ once: true, amount: 0.15 }}
      whileInView={{ opacity: 1, y: 0 }}
    >
      {children}
    </motion.div>
  );
}

/* ─── CountUp display ────────────────────────────────────────── */

function CountUpValue({ value, suffix = "", isVisible }: { value: number; suffix?: string; isVisible: boolean }) {
  const shouldReduceMotion = useSafeReducedMotion();
  const count = useCountUp(value, isVisible, shouldReduceMotion ? 0 : 1200);
  const mounted = useMounted();

  return <>{mounted && shouldReduceMotion ? value : count}{suffix}</>;
}

/* ─── 1. Header ─────────────────────────────────────────────── */

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const shouldReduceMotion = useSafeReducedMotion();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const { isLoaded, isSignedIn, signOut, hasSavedAssessment, primaryCta } = useProductAuthState();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 40);
  });

  return (
    <motion.header
      animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b bg-[#f6f1ea]/95 backdrop-blur-md transition-[border-color,padding] duration-300",
        scrolled ? "border-[#d9cbbd] py-3 shadow-sm" : "border-[#e7ddd0] py-4",
      )}
      initial={shouldReduceMotion ? false : { opacity: 0, y: -16 }}
      transition={{ duration: 0.6, ease: EASE_OUT }}
    >
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-4 sm:px-6 xl:px-8">
        <Link href="/" onClick={() => setMenuOpen(false)}>
          <BrandLockup />
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {navItems.map((item) => (
            <Link
              className="text-[14px] font-semibold text-[#171513] transition-colors duration-200 hover:text-black"
              href={item.href}
              key={item.label}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {!isLoaded ? (
            <div className="h-9 w-24 rounded-full bg-black/5 animate-pulse" />
          ) : isSignedIn ? (
            <>
              <Link
                className="rounded-full border border-black/10 bg-white/80 px-4 py-2 text-[13.5px] font-semibold text-[#171513] transition-colors hover:bg-white hover:border-black/20"
                href="/app/preview"
              >
                {hasSavedAssessment ? "My assessment" : "Dashboard"}
              </Link>
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "size-8.5 rounded-full border border-[#d9cbbd]",
                  },
                }}
              />
            </>
          ) : (
            <>
              <Link
                className="text-[14px] font-semibold text-[#171513] transition-colors hover:text-black"
                href="/sign-in"
              >
                Sign In
              </Link>
              <Link
                className="rounded-full bg-[#171513] px-5 py-2.5 text-[14px] font-medium transition-colors hover:bg-[#2a2622]"
                href={primaryCta.href}
                style={{ color: "#ffffff" }}
              >
                {primaryCta.label}
              </Link>
            </>
          )}
        </div>

        <button
          aria-label="Toggle navigation"
          className="flex size-10 items-center justify-center rounded-full border border-black/8 text-[#171513] md:hidden"
          onClick={() => setMenuOpen((current) => !current)}
          type="button"
        >
          {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen ? (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="border-t border-black/8 bg-[#f6f1ea] px-4 py-4 md:hidden"
          initial={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
        >
          <div className="flex flex-col gap-2">
            {isSignedIn ? (
              <div className="mb-2 border-b border-black/8 pb-3">
                <Link
                  className="flex items-center justify-between rounded-2xl bg-white/70 px-4 py-3 text-[14px] font-semibold text-[#171513]"
                  href="/app/preview"
                  onClick={() => setMenuOpen(false)}
                >
                  <span>{hasSavedAssessment ? "My assessment" : "Dashboard"}</span>
                  <ArrowRight className="size-4 text-[#ff6b3d]" />
                </Link>
              </div>
            ) : null}
            {navItems.map((item) => (
              <Link
                className="rounded-2xl px-3 py-2 text-[14px] font-semibold text-[#171513] transition-colors hover:bg-white/50"
                href={item.href}
                key={item.label}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            {isSignedIn ? (
              <button
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-black/8 bg-white/80 px-4 py-3 text-[14px] font-medium text-[#171513]"
                onClick={() => {
                  setMenuOpen(false);
                  signOut();
                }}
                type="button"
              >
                Sign out
              </button>
            ) : (
              <>
                <Link
                  className="rounded-2xl px-3 py-2 text-[14px] font-semibold text-[#171513] transition-colors hover:bg-white/50"
                  href="/sign-in"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  className="mt-2 block rounded-2xl bg-[#171513] px-4 py-3 text-center text-[14px] font-medium text-white"
                  href={primaryCta.href}
                  onClick={() => setMenuOpen(false)}
                >
                  {primaryCta.label}
                </Link>
              </>
            )}
          </div>
        </motion.div>
      ) : null}
    </motion.header>
  );
}

/* ─── 2. Hero ────────────────────────────────────────────────── */

/* Floating card configuration — position grid for 6 accelerator markers */
const floatingCards: {
  id: string;
  label: string;
  slug?: string;
  mark?: "antler" | "aws";
  x: string;
  y: string;
  rotate: number;
  delay: number;
  side: "left" | "right";
}[] = [
  /* ── Left column ── */
  { id: "yc", label: "Y Combinator", slug: "y-combinator", x: "4%", y: "14%", rotate: -6, delay: 0, side: "left" },
  { id: "antler", label: "Antler", mark: "antler", slug: "antler", x: "2%", y: "44%", rotate: 4, delay: 0.18, side: "left" },
  { id: "gfs", label: "Google for Startups", slug: "google-for-startups", x: "6%", y: "74%", rotate: -3, delay: 0.32, side: "left" },
  /* ── Right column ── */
  { id: "techstars", label: "Techstars", slug: "techstars", x: "4%", y: "16%", rotate: 5, delay: 0.1, side: "right" },
  { id: "aws", label: "AWS Activate", mark: "aws", slug: "aws-activate", x: "2%", y: "46%", rotate: -4, delay: 0.24, side: "right" },
  { id: "500", label: "500 Global", slug: "500-global", x: "5%", y: "76%", rotate: 3, delay: 0.36, side: "right" },
];

const trustLogos: { name: string; slug?: string; mark?: "antler" | "aws" | "default" }[] = [
  { name: "Y Combinator", slug: "y-combinator" },
  { name: "Techstars", slug: "techstars" },
  { name: "Antler", mark: "antler" },
  { name: "500 Global", slug: "500-global" },
  { name: "Startup India", mark: "default" },
  { name: "Startup India Seed Fund", mark: "default" },
  { name: "MeitY TIDE 2.0", mark: "default" },
  { name: "BIRAC BIG", mark: "default" },
  { name: "SIDBI Fund of Funds", mark: "default" },
  { name: "AWS Activate", mark: "aws" },
  { name: "Google for Startups", slug: "google-for-startups-accelerator" },
  { name: "Microsoft for Startups", mark: "default" },
  { name: "NVIDIA Inception", mark: "default" },
];

function FloatingCard({
  card,
  shouldReduceMotion,
}: {
  card: (typeof floatingCards)[number];
  shouldReduceMotion: boolean | null;
}) {
  const posStyle: React.CSSProperties =
    card.side === "left"
      ? { left: card.x, top: card.y }
      : { right: card.x, top: card.y };

  return (
    <motion.div
      className="group absolute z-10 hidden xl:flex"
      style={posStyle}
      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.88, y: 18 }}
      animate={
        shouldReduceMotion
          ? { opacity: 1 }
          : {
              opacity: 1,
              scale: 1,
              y: [0, -6, 0],
              rotate: [card.rotate, card.rotate + 1.2, card.rotate - 0.8, card.rotate],
            }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              opacity: { duration: 0.8, delay: 0.5 + card.delay, ease: EASE_OUT },
              scale: { duration: 0.8, delay: 0.5 + card.delay, ease: EASE_OUT },
              y: { duration: 5 + card.delay * 2, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut", delay: 0.5 + card.delay },
              rotate: { duration: 7 + card.delay * 3, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut", delay: 0.5 + card.delay },
            }
      }
      whileHover={shouldReduceMotion ? undefined : { y: -10, scale: 1.05, transition: { duration: 0.25, ease: EASE_OUT } }}
    >
      <div
        className="flex items-center gap-3 rounded-[18px] border border-black/[0.06] bg-white/[0.92] px-4 py-3 shadow-[0_8px_30px_rgba(18,15,11,0.07)] backdrop-blur-sm transition-shadow duration-300 group-hover:shadow-[0_14px_40px_rgba(18,15,11,0.1)]"
        style={{ transform: `rotate(${card.rotate}deg)` }}
      >
        {/* Mark */}
        <ProgramMark
          program={{ id: card.id, name: card.label, slug: card.slug, mark: card.mark }}
          size={36}
          className="shadow-[0_4px_12px_rgba(18,15,11,0.06)]"
        />
        {/* Label */}
        <div className="min-w-0 pr-1">
          <div className="text-[13px] font-semibold leading-tight tracking-[-0.02em] text-[#171513]">{card.label}</div>
          <div className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-[#615a51]">Program</div>
        </div>
      </div>
    </motion.div>
  );
}

/* The breakpoint where floating cards appear — also used for subtle mid-screen cards */
function FloatingCardMid({
  card,
  shouldReduceMotion,
}: {
  card: (typeof floatingCards)[number];
  shouldReduceMotion: boolean | null;
}) {
  const posStyle: React.CSSProperties =
    card.side === "left"
      ? { left: card.x, top: card.y }
      : { right: card.x, top: card.y };

  return (
    <motion.div
      className="group absolute z-10 hidden lg:flex xl:hidden"
      style={posStyle}
      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.88 }}
      animate={
        shouldReduceMotion
          ? { opacity: 0.7 }
          : {
              opacity: 0.7,
              scale: 1,
              y: [0, -4, 0],
            }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              opacity: { duration: 0.8, delay: 0.6 + card.delay },
              scale: { duration: 0.8, delay: 0.6 + card.delay },
              y: { duration: 6, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut", delay: 0.6 + card.delay },
            }
      }
    >
      <div
        className="flex size-12 items-center justify-center rounded-[14px] border border-black/[0.06] bg-white/[0.88] shadow-[0_6px_20px_rgba(18,15,11,0.06)] backdrop-blur-sm"
      >
        <ProgramMark
          program={{ id: card.id, name: card.label, slug: card.slug, mark: card.mark }}
          size={32}
        />
      </div>
    </motion.div>
  );
}

function HomepageHero() {
  const shouldReduceMotion = useSafeReducedMotion();
  const { isLoaded, isSignedIn, hasSavedAssessment, primaryCta, secondaryCta } = useProductAuthState();

  return (
    <section className="relative overflow-hidden pt-32 sm:pt-36 lg:pt-40">
      {/* Background layers */}
      <div className="absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(255,107,61,0.11),transparent_68%)]" />
      <div className="absolute left-1/2 top-[100px] h-[520px] w-[1000px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.85),rgba(255,255,255,0))] blur-3xl" />
      <div className="absolute inset-x-0 top-0 h-full bg-[linear-gradient(180deg,rgba(255,255,255,0.45),transparent_18%,transparent_100%)]" />

      <div className="relative mx-auto max-w-[1340px] px-4 pb-12 sm:px-6 xl:px-10">
        {/* ── Floating accelerator cards — desktop ── */}
        {floatingCards.map((card) => (
          <FloatingCard key={card.id} card={card} shouldReduceMotion={shouldReduceMotion} />
        ))}
        {/* ── Floating marks — tablet (icons only) ── */}
        {floatingCards.map((card) => (
          <FloatingCardMid key={`mid-${card.id}`} card={card} shouldReduceMotion={shouldReduceMotion} />
        ))}

        {/* ── Central content stack ── */}
        <motion.div
          animate="visible"
          className="relative z-20 flex min-h-[600px] flex-col items-center justify-center sm:min-h-[660px] lg:min-h-[680px]"
          initial={shouldReduceMotion ? false : "hidden"}
          variants={heroStagger}
        >
          <div className="flex max-w-[780px] flex-col items-center text-center">
            {/* Badge */}
            <motion.div
              className="inline-flex items-center gap-2.5 rounded-full border border-[#e7ddd0] bg-white/92 px-4 py-2 text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#615a51] shadow-[0_8px_24px_rgba(18,15,11,0.04)] backdrop-blur"
              variants={fadeRise}
            >
              <motion.span
                animate={shouldReduceMotion ? undefined : { scale: [1, 1.35, 1] }}
                className="inline-block size-[7px] rounded-full bg-[#ff6b3d]"
                transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 3.5 }}
              />
              Backed by real startup programs
            </motion.div>

            {/* Headline */}
            <motion.h1
              className="mt-10 sm:mt-12"
              variants={fadeRise}
            >
              <span
                className="block text-[clamp(2.6rem,5.8vw,4.4rem)] font-bold leading-[0.92] tracking-[-0.04em] text-[#171513]"
                style={{ fontFamily: "var(--font-sans)" }}
              >
                Stop pitching blind.
              </span>
              <motion.span
                className="mt-2 block text-[clamp(2.5rem,5.6vw,4.2rem)] leading-[0.96] tracking-[-0.03em] text-[#171513] sm:mt-3"
                style={{ fontFamily: "var(--font-instrument)", fontStyle: "italic", fontWeight: 400 }}
                variants={fadeRiseWithDelay(0.08)}
              >
                Start applying where you fit.
              </motion.span>
            </motion.h1>

            {/* Supporting copy */}
            <motion.p
              className="mx-auto mt-7 max-w-[500px] text-[16px] leading-[1.9] text-[#6f685f] sm:mt-8 sm:text-[17px]"
              variants={fadeRise}
            >
              Drop your website. We scan your positioning, founder signals, and application readiness against real accelerator criteria.
            </motion.p>

            {/* CTA row — intelligent product continuation */}
            <motion.div className="mt-9 flex flex-col items-center gap-3 sm:mt-10" variants={fadeRise}>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link href={primaryCta.href} passHref legacyBehavior>
                  <motion.a
                    className="inline-flex items-center gap-2 rounded-full bg-[#171513] px-7 py-3.5 text-[14.5px] font-medium text-white shadow-[0_12px_32px_rgba(18,15,11,0.12)] transition-colors hover:bg-[#2a2622]"
                    whileHover={shouldReduceMotion ? undefined : { scale: 1.03, y: -1 }}
                    whileTap={shouldReduceMotion ? undefined : tapCompress}
                  >
                    {primaryCta.label}
                    <ArrowRight className="size-3.5" />
                  </motion.a>
                </Link>
                {secondaryCta ? (
                  <Link href={secondaryCta.href} passHref legacyBehavior>
                    <motion.a
                      className="inline-flex items-center gap-2 rounded-full border border-[#d9cbbd] bg-white/80 px-6 py-3.5 text-[14px] font-medium text-[#171513] shadow-[0_4px_16px_rgba(18,15,11,0.04)] backdrop-blur transition-colors hover:bg-white"
                      whileHover={shouldReduceMotion ? undefined : { scale: 1.02, y: -1 }}
                      whileTap={shouldReduceMotion ? undefined : tapCompress}
                    >
                      {secondaryCta.label}
                    </motion.a>
                  </Link>
                ) : null}
                <Link className="inline-flex min-h-11 items-center rounded-full border border-[#d9cbbd] bg-white/80 px-5 text-sm font-medium text-[#171513]" href="/search?applicationsOpen=true">
                  Find an opportunity
                </Link>
              </div>
            </motion.div>
            <motion.div className="mt-3 text-[13px] font-medium text-[#615a51]" variants={fadeRise}>
              {primaryCta.subtext}
            </motion.div>

            {/* Trust row removed — single trust rail section below handles this */}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ─── 3. Marquee logo rail ──────────────────────────────────── */

function LogoRailCard({
  name,
  label,
  mark,
  slug,
  id,
}: (typeof ecosystemPrograms)[number]) {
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

function LogoRailSection() {
  const shouldReduceMotion = useSafeReducedMotion();

  // Combine data to render exactly the required mix
  const programsToRender = trustLogos.map((tl, i) => ({
    id: tl.slug || `prog-${i}`,
    name: tl.name,
    slug: tl.slug,
    mark: tl.mark as any,
    label: "Program",
    type: "Accelerator",
    checkSize: "Various",
    deadline: "Rolling",
    why: "Ecosystem partner.",
    fitScore: 90
  }));

  return (
    <section className="relative border-y border-[#e3d6c7] bg-[#eee3d6] py-4">
      <SectionReveal className="mx-auto max-w-[1240px] px-4 sm:px-6 xl:px-8">
        <div className="text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-[#615a51]">Now matching with</div>
      </SectionReveal>

      <motion.div
        className="logo-rail-viewport relative mt-5 overflow-hidden"
        initial={{ opacity: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.8, ease: EASE_OUT, delay: 0.2 }}
        viewport={{ once: true }}
        whileInView={{ opacity: 1 }}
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

/* ─── 4. Stats strip ────────────────────────────────────────── */

/** Extracts leading number and remaining suffix from a stat value like "100+ hrs" */
function parseStatValue(raw: string): { num: number; suffix: string } {
  const match = raw.match(/^(\d+)/);
  if (!match) return { num: 0, suffix: raw };
  const num = parseInt(match[1], 10);
  const suffix = raw.slice(match[0].length);
  return { num, suffix };
}

function StatsStrip() {
  const shouldReduceMotion = useSafeReducedMotion();
  const [ref, isInView] = useInViewOnce<HTMLDivElement>(0.4);

  return (
    <section className="scroll-mt-28 border-b border-[#d9cebf] bg-[#f1e8dc] px-4 py-14 sm:px-6 xl:px-8" id="for-founders">
      <motion.div
        className="mx-auto max-w-[1180px]"
        initial={shouldReduceMotion ? false : "hidden"}
        ref={ref}
        variants={cardStagger}
        viewport={{ once: true, amount: 0.3 }}
        whileInView={shouldReduceMotion ? undefined : "visible"}
      >
        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-4 xl:gap-0">
          {homepageStats.map((stat, index) => {
            const { num, suffix } = parseStatValue(stat.value);

            return (
              <motion.div
                className={cn(
                  "px-0 py-2 xl:px-8",
                  index < homepageStats.length - 1 && "xl:border-r xl:border-black/8",
                )}
                key={stat.value}
                variants={fadeRise}
              >
                <div className="text-[34px] font-semibold leading-[0.92] tracking-[-0.05em] text-[#171513]">
                  <CountUpValue isVisible={isInView} suffix={suffix} value={num} />
                </div>
                <div className="mt-3 max-w-[250px] text-[14px] leading-6 text-[#645d54]">{stat.label}</div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}

/* ─── 5. How it works ────────────────────────────────────────── */

function HowItWorksSection() {
  const shouldReduceMotion = useSafeReducedMotion();

  const steps = [
    {
      id: "1",
      title: "Share your startup context",
      description: "Add your company, deck, traction, and founder details once.",
      icon: FileText
    },
    {
      id: "2",
      title: "Get assessed before applying",
      description: "Fundme reviews your readiness signals and identifies gaps before you submit anywhere.",
      icon: Sparkles
    },
    {
      id: "3",
      title: "Apply with a sharper angle",
      description: "Use the assessment to improve positioning, deck clarity, and program fit.",
      icon: ArrowRight
    }
  ];

  return (
    <section className="scroll-mt-28 border-b border-[#e7ddd0] bg-[#f8f3ec] px-4 py-20 sm:px-6 xl:px-8" id="how-it-works">
      <SectionReveal className="mx-auto max-w-[1180px]">
        <div className="mx-auto max-w-[700px] text-center">
          <motion.div
            className="text-[12px] font-bold uppercase tracking-[0.22em] text-[#b15d37]"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            whileInView={shouldReduceMotion ? undefined : { opacity: 1 }}
          >
            How Fundme works
          </motion.div>
          <h2 className="mt-4 text-[36px] font-semibold leading-[1.05] tracking-[-0.04em] text-[#171513] sm:text-[44px]">
            Stop applying blindly.
          </h2>
        </div>

        <motion.div
          className="mt-16 grid gap-8 lg:grid-cols-3 lg:gap-10"
          initial={shouldReduceMotion ? false : "hidden"}
          variants={staggerContainer(0.15, 0.2)}
          viewport={{ once: true, amount: 0.2 }}
          whileInView={shouldReduceMotion ? undefined : "visible"}
        >
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <motion.div
                className={cn(
                  "relative rounded-2xl border border-black/8 bg-white p-6 shadow-sm transition-all sm:p-8",
                )}
                key={step.id}
                variants={fadeRise}
              >
                <div className="flex size-10 items-center justify-center rounded-xl bg-[#f6f1ea] text-[#171513]">
                  <Icon className="size-5" />
                </div>
                <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.03em] text-[#171513]">
                  {step.title}
                </h3>
                <p className="mt-3 text-[14px] leading-6 text-[#645d54]">{step.description}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </SectionReveal>
    </section>
  );
}

/* ─── 6. Product proof — one dominant visual ─────────────────── */

function ProductProofSection() {
  const shouldReduceMotion = useSafeReducedMotion();

  return (
    <section className="scroll-mt-28 border-b border-[#d4c4b3] bg-[#eae0d2] px-4 py-20 sm:px-6 xl:px-8" id="product-proof">
      <SectionReveal className="mx-auto max-w-[1180px]">
        <div className="mx-auto mb-12 max-w-[640px] text-center">
          <div className="text-[12px] uppercase tracking-[0.22em] text-[#b15d37]">Why this matters</div>
          <h2 className="mt-4 text-[42px] font-semibold leading-[0.98] tracking-[-0.05em] text-[#171513] sm:text-[48px]">
            Your time is worth more than application admin.
          </h2>
          <p className="mx-auto mt-5 max-w-[560px] text-[16px] leading-8 text-[#645d54]">
            Your best work is building, selling, and shipping. Not rewriting the same startup story across decks, docs, drafts, and deadlines.
          </p>
          <p className="mx-auto mt-3 max-w-[560px] text-[16px] leading-8 text-[#645d54]">
            Let Fundme take one startup narrative and turn it into matched applications, shortlists, deadlines, and follow-ups while you keep building the actual company.
          </p>
        </div>

        {/* Startup context pills */}
        <motion.div
          className="mb-8 flex flex-wrap items-center justify-center gap-2"
          initial={shouldReduceMotion ? false : "hidden"}
          variants={staggerContainer(0.06, 0)}
          viewport={{ once: true }}
          whileInView={shouldReduceMotion ? undefined : "visible"}
        >
          {["Startup Context", "AI contract intelligence", "Pre-seed", "Agency workflow pain", "87 signups", "3 pilots"].map((tag, i) => (
            <motion.span
              className={cn(
                "rounded-full px-3 py-1.5 text-[13px]",
                i === 0
                  ? "border border-[#d4c4b3] bg-white/60 text-[12px] font-medium uppercase tracking-[0.12em] text-[#615a51] px-3.5"
                  : "border border-black/6 bg-white/80 text-[#645d54]",
              )}
              key={tag}
              variants={scaleIn}
            >
              {tag}
            </motion.span>
          ))}
        </motion.div>

        {/* Main proof surface — single strong entrance */}
        <motion.div
          className="overflow-hidden rounded-[28px] border border-black/10 bg-white shadow-[0_30px_80px_rgba(18,15,11,0.09)]"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 32, scale: 0.97 }}
          transition={{ duration: 0.8, ease: EASE_OUT }}
          viewport={{ once: true, amount: 0.15 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
        >
          {/* Top bar */}
          <div className="flex flex-col gap-3 border-b border-black/8 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div>
              <div className="text-[12px] uppercase tracking-[0.18em] text-[#615a51]">Application operating layer</div>
              <div className="mt-2 text-[22px] font-semibold leading-tight tracking-[-0.04em] text-[#171513] sm:text-[26px]">
                Everything in one place
              </div>
            </div>
            <div className="rounded-full border border-black/8 bg-[#faf4ec] px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#615a51]">
              One working surface
            </div>
          </div>

          <div className="grid gap-0 xl:grid-cols-[1.08fr_0.92fr]">
            {/* Left: summary + proof highlights */}
            <div className="px-6 py-6 sm:px-8">
              {/* KPI row */}
              <div className="grid gap-0 border-b border-black/8 pb-6 sm:grid-cols-4">
                {proofTrackerSummary.map((item, index) => (
                  <div className={cn(index < proofTrackerSummary.length - 1 && "sm:border-r sm:border-black/8 sm:pr-5", index > 0 && "sm:pl-5")} key={item.subtitle}>
                    <div className="text-[24px] font-semibold tracking-[-0.04em] text-[#171513]">{item.title}</div>
                    <div className="mt-1.5 text-[13px] font-medium text-[#4a4540]">{item.subtitle}</div>
                    <div className="mt-1 text-[12px] leading-5 text-[#615a51]">{item.detail}</div>
                  </div>
                ))}
              </div>

              {/* What is ready to move */}
              <div className="mt-6">
                <div className="text-[13px] font-medium text-[#171513]">What is ready to move</div>
                <motion.div
                  className="mt-4 space-y-4"
                  initial={shouldReduceMotion ? false : "hidden"}
                  variants={staggerContainer(0.08, 0.3)}
                  viewport={{ once: true }}
                  whileInView={shouldReduceMotion ? undefined : "visible"}
                >
                  {proofHighlights.map((item) => (
                    <motion.div className="flex items-start gap-3" key={item.title} variants={fadeRiseSmall}>
                      <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#fff5eb] text-[#b15d37]">
                        <CheckCircle2 className="size-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[15px] font-semibold tracking-[-0.03em] text-[#171513]">{item.title}</div>
                          <span className="rounded-full bg-[#f0e6d9] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#615a51]">{item.status}</span>
                        </div>
                        <div className="mt-1 text-[14px] leading-6 text-[#645d54]">{item.description}</div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </div>
            </div>

            {/* Right: Why + CTA */}
            <div className="border-t border-black/8 bg-[#faf5ee] px-6 py-6 sm:px-8 xl:border-l xl:border-t-0">
              <div className="text-[12px] uppercase tracking-[0.18em] text-[#615a51]">Why this is worth your time</div>
              <motion.div
                className="mt-5 space-y-4"
                initial={shouldReduceMotion ? false : "hidden"}
                variants={staggerContainer(0.08, 0.4)}
                viewport={{ once: true }}
                whileInView={shouldReduceMotion ? undefined : "visible"}
              >
                {proofWhyItems.map((item) => (
                  <motion.div
                    className="rounded-[16px] border border-black/6 bg-white/70 px-4 py-3.5 text-[14px] leading-6 text-[#4a4540]"
                    key={item}
                    variants={fadeRiseSmall}
                  >
                    {item}
                  </motion.div>
                ))}
              </motion.div>

              <motion.div
                className="mt-6 rounded-[16px] border border-[#ff6b3d]/20 bg-[#ff6b3d]/8 px-5 py-4"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.6 }}
                viewport={{ once: true }}
                whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
              >
                <div className="text-[14px] font-semibold text-[#171513]">Find My Matches</div>
                <div className="mt-1.5 text-[13px] leading-5 text-[#645d54]">Bring your startup materials. See which programs actually fit.</div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </SectionReveal>
    </section>
  );
}

function MatchedProgramsSection({ catalog }: { catalog: OfficialOpportunity[] }) {
  const featured = ["y-combinator", "peak-xv-surge", "entrepreneur-first-bangalore"].flatMap((slug) => findOfficialOpportunity(slug, catalog) ?? []);

  return (
    <section className="scroll-mt-28 border-b border-[#e7ddd0] bg-[#fbf7f1] px-4 py-20 sm:px-6 xl:px-8" id="matched-programs">
      <SectionReveal className="mx-auto max-w-[1180px]">
        <div className="mx-auto max-w-[700px] text-center">
          <h2 className="text-[42px] font-semibold leading-[0.98] tracking-[-0.05em] text-[#171513] sm:text-[48px]">
            Find your first funding opportunity.
          </h2>
          <p className="mt-5 text-base leading-8 text-[#645d54]">
            Review official eligibility and application windows. Save your startup profile to check fit and prepare the answers you’ll submit.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#171513] px-6 text-sm font-medium text-white" href="/search?applicationsOpen=true">
              Browse open opportunities <ArrowRight className="size-4" />
            </Link>
            <Link className="text-sm font-medium underline" href="/assessment">Start a free assessment</Link>
          </div>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {featured.map((opportunity) => (
            <article className="rounded-[22px] border border-black/8 bg-white p-5 shadow-[0_12px_36px_rgba(18,15,11,0.03)]" key={opportunity.slug}>
              <h3 className="text-lg font-semibold text-[#171513]">{opportunity.name}</h3>
              <p className="mt-2 text-xs font-semibold text-[#615a51]">{availabilityLabel(getOpportunityAvailability(opportunity))}</p>
              <p className="mt-3 text-sm leading-6 text-[#645d54]">{opportunity.eligibility}</p>
              <Link className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#963b1a] underline" href={`/search?q=${encodeURIComponent(opportunity.name)}`}>
                Review program details <ArrowRight className="size-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </SectionReveal>
    </section>
  );
}

/* ─── 7.5. Launch Pack & Pricing ─────────────────────────────────── */

function PricingPackSection() {
  const categories = [
    {
      title: "Startup Directories",
      description: "High-authority platforms (Product Hunt, BetaList, SaaSHub, Launching Next) for immediate traction, backlink authority, and early adopters.",
      icon: "🚀",
    },
    {
      title: "Top Accelerators",
      description: "Tailored packets for tier-one programs (Y Combinator, Techstars, Antler, 500 Global) matched to your thesis and stage.",
      icon: "⚡",
    },
    {
      title: "Venture Capital Firms",
      description: "Targeted outreach to curated pre-seed and seed venture funds actively deploying in your sector.",
      icon: "💼",
    },
    {
      title: "Government Grants",
      description: "Non-dilutive funding applications (Startup India Seed Fund, MeitY TIDE 2.0, BIRAC BIG) prepared to official standards.",
      icon: "🏛️",
    },
  ];

  return (
    <section className="scroll-mt-28 border-b border-[#e7ddd0] bg-[#faf5ee] px-4 py-20 sm:px-6 xl:px-8" id="pricing">
      <SectionReveal className="mx-auto max-w-[1180px]">
        <div className="mx-auto max-w-[760px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ff6b3d]/30 bg-[#ff6b3d]/10 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b15d37]">
            Transparent Pricing • Zero Lock-in
          </div>
          <h2 className="mt-4 text-[38px] font-semibold leading-[1.05] tracking-[-0.04em] text-[#171513] sm:text-[46px]">
            15 Verified Submissions. One Fair Price.
          </h2>
          <p className="mt-4 text-base leading-8 text-[#645d54]">
            Directories, accelerators, VCs, and grants filed with proof. Benchmark: US concierge outreach like VC Boom costs $297–$697 (~₹25,000–₹58,000). FundMe delivers verified execution at less than 15% of that price.
          </p>
        </div>

        <div className="mx-auto mt-12 max-w-[880px] rounded-[28px] border border-black/10 bg-white p-6 shadow-[0_20px_50px_rgba(18,15,11,0.06)] sm:p-10">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center border-b border-black/8 pb-8">
            <div>
              <div className="inline-block rounded-full bg-[#eee3d6] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#615a51]">
                Launch Pack
              </div>
              <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#171513]">15-Submission Concierge Pack</h3>
              <p className="mt-1 text-sm text-[#645d54]">One-time payment • Credits never expire • 1st filing free to try</p>
            </div>
            <div className="text-left sm:text-right">
              <div className="flex items-baseline gap-1 sm:justify-end">
                <span className="text-4xl font-extrabold tracking-tight text-[#171513]">₹3,000</span>
                <span className="text-sm font-medium text-[#645d54]">/ one-time</span>
              </div>
              <span className="mt-1 inline-block text-xs font-medium text-[#107e3e]">
                100% Money-Back Guarantee
              </span>
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {categories.map((cat) => (
              <div key={cat.title} className="rounded-2xl border border-black/6 bg-[#fcf9f5] p-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{cat.icon}</span>
                  <h4 className="text-sm font-semibold text-[#171513]">{cat.title}</h4>
                </div>
                <p className="mt-2 text-xs leading-5 text-[#645d54]">{cat.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-[#ff6b3d]/20 bg-[#fff8f4] p-5">
            <h4 className="text-sm font-semibold text-[#171513]">The FundMe Money-Back Promise</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-[#645d54]">
              For every submission, we deliver verifiable delivery proof (confirmation emails, portal receipts, and tracking links). If an agreed directory or program is not submitted to with verified proof, you receive an immediate refund for those entries (pro-rata ₹200 per unsubmitted entry, or 100% full refund upon request).
            </p>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="text-xs text-[#615a51]">
              Try your 1st filing completely free • Upgrade anytime
            </div>
            <Link
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#171513] px-7 py-3.5 text-sm font-medium text-white shadow-md transition-colors hover:bg-[#2a2622]"
              href="/assessment"
            >
              Start Free Assessment & Get 15 Pack
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </SectionReveal>
    </section>
  );
}

/* ─── 8. Premium FAQ ────────────────────────────────────────────── */

const faqs = [
  {
    question: "What is Fundme?",
    answer: "Fundme helps founders assess their startup profile, pitch direction, and funding readiness before applying to accelerators, grants, credits, and founder programs.",
  },
  {
    question: "How does the ₹3,000 submission pack work?",
    answer: "You get 15 verified submissions across 4 categories: startup directories, top accelerators, VC firms, and government grants. Every submission is tailored from your startup materials, reviewed for fit, and filed with verifiable proof. Credits never expire.",
  },
  {
    question: "What is the 100% money-back guarantee?",
    answer: "If an agreed directory or program is not submitted to, or if we cannot provide verifiable delivery proof (confirmation emails, portal receipts, tracking links), you receive an immediate refund for those entries (pro-rata ₹200 per unsubmitted entry, or a full refund).",
  },
  {
    question: "How does FundMe compare to concierge outreach services like VC Boom?",
    answer: "US concierge services like VC Boom charge $297–$697 (~₹25,000–₹58,000) for cold outreach lists. FundMe delivers tailored, founder-approved submissions with verified proof across directories, accelerators, VCs, and grants at ₹3,000 — less than 15% of that price.",
  },
  {
    question: "Is there a free option?",
    answer: "Yes. The early-access assessment is completely free, and your 1st complete filing is tracked free so you can verify our quality before purchasing.",
  },
  {
    question: "How does Fundme use my submission?",
    answer: "We use your submitted startup context to prepare tailored application answers and identify gaps in positioning, deck readiness, and application fit.",
  },
  {
    question: "Who is this for?",
    answer: "Early-stage founders, student founders, indie builders, and startup teams preparing to apply for funding programs and launch directories.",
  },
];

function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="scroll-mt-28 bg-[#f6f1ea] px-4 py-24 sm:px-6 xl:px-8 border-t border-[#e5d8c8]/50" id="faq">
      <div className="mx-auto max-w-[800px]">
        <div className="text-center mb-12 sm:mb-16">
          <h2 className="text-[32px] sm:text-[42px] font-semibold tracking-[-0.03em] text-[#171513]">
            Questions founders ask before applying
          </h2>
          <p className="mt-4 text-[15px] sm:text-[18px] text-[#645d54]">
            Quick answers before you start your free assessment.
          </p>
        </div>
        <div className="flex flex-col gap-4">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div 
                key={index}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-black/8 bg-white transition-all duration-300 hover:border-black/15 shadow-sm"
                onClick={() => setOpenIndex(isOpen ? null : index)}
              >
                <div className="flex items-center justify-between p-6 sm:p-8">
                  <h3 className="text-[16px] sm:text-[18px] font-medium text-[#171513] pr-4">
                    {faq.question}
                  </h3>
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f6f1ea] text-[#171513] group-hover:bg-[#eee3d6] transition-colors">
                    <ChevronDown className={cn("size-4 transition-transform duration-300", isOpen && "rotate-180")} />
                  </div>
                </div>
                <div 
                  className={cn("px-6 sm:px-8 transition-all duration-300 ease-in-out", isOpen ? "max-h-[200px] pb-6 sm:pb-8 opacity-100" : "max-h-0 opacity-0")}
                >
                  <p className="text-[15px] sm:text-[16px] leading-relaxed text-[#645d54]">
                    {faq.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── 9. Simplified Footer ──────────────────────────────────────── */

function CinematicFooter() {
  const shouldReduceMotion = useSafeReducedMotion();

  return (
    <footer
      className="relative h-[650px] sm:h-[600px] lg:h-[700px]"
      style={{ clipPath: "polygon(0px 0px, 100% 0px, 100% 100%, 0px 100%)" }}
    >
      <div className="fixed bottom-0 left-0 w-full h-[650px] sm:h-[600px] lg:h-[700px] bg-[#eee3d6] text-[#171513] flex flex-col justify-between overflow-hidden pt-8">
        
        {/* Subtle Background Word */}
        <div className="pointer-events-none absolute left-1/2 top-[65%] -translate-x-1/2 -translate-y-1/2 text-[22vw] font-bold leading-none tracking-[-0.04em] text-[#171513]/5 select-none mix-blend-multiply filter blur-[2px]">
          FUNDME
        </div>

        {/* Top Marquee Band */}
        <div className="relative z-10 overflow-hidden py-3">
          <div className="logo-rail-strip gap-10" style={{ animationDuration: "60s" }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-10">
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#615a51]">Founder application workflow</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#615a51]">Matched to real programs</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#615a51]">Tailored drafts</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#615a51]">Deadlines tracked</span>
                <span className="text-[#d2c5b3]">•</span>
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="logo-rail-strip logo-rail-strip--duplicate gap-10" style={{ animationDuration: "60s" }}>
            {[...Array(4)].map((_, i) => (
              <div key={`${i}-dup`} className="flex items-center gap-10">
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#615a51]">Founder application workflow</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#615a51]">Matched to real programs</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#615a51]">Tailored drafts</span>
                <span className="text-[#d2c5b3]">•</span>
                <span className="text-[12px] uppercase tracking-[0.2em] text-[#615a51]">Deadlines tracked</span>
                <span className="text-[#d2c5b3]">•</span>
              </div>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 sm:px-6 xl:px-8">
          <div className="flex flex-col items-center text-center">
            <h2 className="text-[clamp(3.2rem,6.5vw,5.5rem)] font-bold leading-[0.92] tracking-[-0.04em] text-[#171513]">
              One startup.
              <br />
              <span className="font-[family-name:var(--font-instrument)] italic font-light text-[#615a51]">Many applications.</span>
            </h2>
            <p className="mt-6 max-w-[480px] text-[17px] leading-8 text-[#645d54]">
              Upload once. Match faster. Draft smarter.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <Link
                className="inline-flex items-center gap-2 rounded-full bg-[#ff6b3d] px-7 py-4 text-[15px] font-medium text-white shadow-[0_12px_32px_rgba(255,107,61,0.24)] transition-colors hover:bg-[#f45d2e]"
                href="/assessment"
              >
                Analyze my funding fit
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="relative z-10 grid gap-10 px-6 py-8 sm:grid-cols-[1fr_auto_1fr] sm:items-start xl:px-12 border-t border-[#e5d8c8]">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
               <BrandLockup />
            </div>
            <p className="mt-2 max-w-[300px] text-[13px] leading-relaxed text-[#645d54]">
              Fundme helps founders stop applying blindly and prepare stronger funding applications.
            </p>
            <p className="text-[13px] text-[#615a51]">
              A Totem Interactive product.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-12 gap-y-8 sm:justify-center">
            <div className="flex flex-col gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#b15d37]">Product</span>
              <Link href="#how-it-works" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">How it works</Link>
              <Link href="#matched-programs" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">Programs</Link>
              <Link href="#pricing" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">Pricing</Link>
              <Link href="#faq" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">FAQ</Link>
            </div>
            <div className="flex flex-col gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#b15d37]">Explore</span>
              <Link href="/search" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">Program search</Link>
              <Link href="#for-founders" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">For founders</Link>
            </div>
            <div className="flex flex-col gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#b15d37]">Legal & Trust</span>
              <Link href="/terms" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">Terms of Service</Link>
              <Link href="/privacy" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">Privacy Policy</Link>
              <Link href="/refunds" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">Refund & Guarantee</Link>
              <Link href="/contact" className="text-[14px] text-[#171513] hover:text-[#ff6b3d] transition-colors">Contact Support</Link>
            </div>
          </div>

          <div className="flex h-full flex-col justify-end text-[12px] text-[#615a51] sm:text-right">
            © 2026 Fundme. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─── Assembled Homepage ────────────────────────────────────── */

export function PublicHomepage({ catalog }: { catalog: OfficialOpportunity[] }) {
  return (
    <main className="min-h-screen bg-[#eee3d6] text-[#171513]" data-theme="public">
      <Header />
      <div className="relative z-10 bg-[#f6f1ea] shadow-[0_40px_80px_rgba(0,0,0,0.15)] rounded-b-[40px] pb-8">
        <HomepageHero />
        <LogoRailSection />
        <StatsStrip />
        <HowItWorksSection />
        {/* <ProductProofSection /> temporarily disabled per UX conversion hierarchy pass */}
        <MatchedProgramsSection catalog={catalog} />
        <PricingPackSection />
        <FAQSection />
      </div>

      <CinematicFooter />
    </main>
  );
}
