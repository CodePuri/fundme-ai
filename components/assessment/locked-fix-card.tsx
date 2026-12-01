"use client";

import React from "react";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LockedFixCard({
  title,
  whyItHurts,
  onUnlock,
}: {
  title: string;
  whyItHurts: string;
  onUnlock: () => void;
}) {
  return (
    <div className="group relative overflow-hidden rounded-[24px] border border-black/[0.06] bg-white p-6 shadow-sm transition-all hover:shadow-md">
      <div className="relative z-10">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#fff5f0] text-[#ff6b3d]">
            <Zap className="size-5" />
          </div>
          <span className="rounded-full bg-[#f6f1ea] px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-[#8b8276]">Locked Fix</span>
        </div>
        <h4 className="text-[16px] font-bold text-[#171513] mb-2">{title}</h4>
        <p className="text-[13px] leading-[1.6] text-[#6f685f] mb-6">{whyItHurts}</p>
        
        {/* Blurred Preview Overlay */}
        <div className="relative mt-4 h-24 overflow-hidden rounded-xl bg-[#f6f1ea]/30 p-4 border border-black/[0.03]">
          <div className="space-y-2 blur-[6px] select-none opacity-50">
            <div className="h-3 w-3/4 rounded-full bg-[#8b8276]/30" />
            <div className="h-3 w-1/2 rounded-full bg-[#8b8276]/20" />
            <div className="h-3 w-2/3 rounded-full bg-[#8b8276]/30" />
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px]">
             <Button 
              onClick={onUnlock}
              variant="outline"
              className="h-9 px-4 rounded-full border-[#ff6b3d] text-[#ff6b3d] text-[11px] font-bold uppercase tracking-wider bg-white shadow-sm hover:bg-[#ff6b3d] hover:text-white transition-all"
             >
               View Fix
             </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
