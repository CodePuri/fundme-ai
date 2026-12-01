"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { cn } from "@/lib/utils";
import { EASE_OUT } from "@/lib/animations";

export const navItems = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Programs", href: "#matched-programs" },
  { label: "For Founders", href: "#for-founders" },
  { label: "Explore", href: "/search" },
] as const;

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const shouldReduceMotion = false;
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);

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
          <Link
            className="rounded-full bg-[#171513] px-5 py-2.5 text-[14px] font-medium transition-colors hover:bg-[#2a2622]"
            href="/onboarding"
            style={{ color: "#ffffff" }}
          >
            Get Started
          </Link>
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
            <Link
              className="mt-2 block rounded-2xl bg-[#171513] px-4 py-3 text-center text-[14px] font-medium"
              href="/onboarding"
              onClick={() => setMenuOpen(false)}
              style={{ color: "#ffffff" }}
            >
              Get Started
            </Link>
          </div>
        </motion.div>
      ) : null}
    </motion.header>
  );
}
