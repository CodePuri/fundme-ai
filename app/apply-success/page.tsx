"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { motion } from "framer-motion";
import { CheckCircle2, ArrowRight, Search, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { BrandLockup } from "@/components/ui/brand-lockup";

function ApplySuccessContent() {
  const { user } = useUser();
  const searchParams = useSearchParams();
  const programName = searchParams.get("program") ?? "the program";
  const programSlug = searchParams.get("slug") ?? "";
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const firstName = user?.firstName ?? user?.fullName?.split(" ")[0] ?? null;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f6f1ea] px-4 py-12 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="flex flex-col items-center text-center max-w-[560px] w-full"
      >
        <div className="mb-8 sm:mb-10">
          <BrandLockup />
        </div>

        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.4, ease: "easeOut" }}
          className="flex size-16 sm:size-20 items-center justify-center rounded-full bg-[#fff5f0] border border-[#ff6b3d]/10 mb-6 sm:mb-8"
        >
          <CheckCircle2 className="size-8 sm:size-9 text-[#ff6b3d]" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="text-[28px] sm:text-[42px] font-semibold tracking-[-0.04em] leading-[1.1] text-[#171513]"
        >
          {firstName
            ? `You're in, ${firstName}.`
            : "You're in."}
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38, duration: 0.4 }}
          className="mt-4 sm:mt-6 flex flex-col gap-3 text-[14px] sm:text-[16px] text-[#645d54] leading-relaxed max-w-[480px] mx-auto text-center"
        >
          <p>
            Your interest in <span className="font-semibold text-[#171513]">{decodeURIComponent(programName)}</span> has been registered.
          </p>
          <p>
            Fundme will match your startup profile against this program's criteria and prepare a tailored application draft for you.
          </p>
          <p>
            In the meantime, explore more programs — the more you shortlist, the stronger your funding pipeline becomes.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.4 }}
          className="mt-6 sm:mt-8 pt-6 sm:pt-8 border-t border-black/5 w-full flex flex-col items-center gap-1.5"
        >
          <p className="text-[13px] sm:text-[14px] font-medium text-[#171513]">
            We'll follow up with next steps soon.
          </p>
          <p className="text-[12px] font-medium text-[#8b8276]">
            Team Fundme AI
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.4 }}
          className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto"
        >
          <Link
            href="/explore"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#171513] hover:bg-[#2a2622] transition-colors text-[14px] font-medium text-white min-w-[200px] shadow-[0_12px_32px_rgba(18,15,11,0.12)]"
          >
            <Search className="size-4" />
            Explore more programs
          </Link>
          <Link
            href="/onboarding"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-black/[0.04] hover:bg-black/[0.08] transition-colors text-[14px] font-semibold text-[#171513] min-w-[200px]"
          >
            Start my assessment
            <ArrowRight className="size-4" />
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.4 }}
          className="mt-4"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] text-[#8b8276] hover:text-[#171513] transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            Back to home
          </Link>
        </motion.div>
      </motion.div>
    </main>
  );
}

export default function ApplySuccessPage() {
  return (
    <Suspense fallback={
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#f6f1ea] px-4 py-12">
        <div className="text-[14px] text-[#8b8276]">Loading…</div>
      </main>
    }>
      <ApplySuccessContent />
    </Suspense>
  );
}
