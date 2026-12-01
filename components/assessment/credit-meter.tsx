"use client";

import React from "react";
import { Coins } from "lucide-react";

export function CreditMeter({ credits }: { credits: number }) {
  return (
    <div className="flex items-center gap-2.5 rounded-full bg-white/80 border border-black/[0.05] pl-3 pr-4 py-1.5 shadow-sm backdrop-blur-sm">
      <div className="flex size-6 items-center justify-center rounded-full bg-[#ff6b3d]/10 text-[#ff6b3d]">
        <Coins className="size-3.5" />
      </div>
      <div className="flex flex-col">
        <span className="text-[9px] font-bold uppercase tracking-widest text-[#8b8276] leading-none">Credits</span>
        <span className="text-[12px] font-bold text-[#171513]">{credits}</span>
      </div>
    </div>
  );
}
