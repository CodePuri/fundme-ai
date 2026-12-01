"use client";

import React from "react";
import { Lock } from "lucide-react";

export function LockedMatchPreview({
  name,
  reason,
  type,
  onUnlock,
}: {
  name: string;
  reason: string;
  type: string;
  onUnlock: () => void;
}) {
  return (
    <div 
      onClick={onUnlock}
      className="group relative cursor-pointer overflow-hidden rounded-[20px] border border-black/[0.06] bg-white p-5 shadow-[0_4px_12px_rgba(0,0,0,0.02)] transition-all hover:border-[#ff6b3d]/30"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[9px] font-bold uppercase tracking-widest text-[#ff6b3d]">{type}</span>
            <div className="size-1 rounded-full bg-[#b5ad9f]" />
            <span className="text-[9px] font-bold uppercase tracking-widest text-[#8b8276]">High Fit</span>
          </div>
          <h4 className="text-[15px] font-bold text-[#171513] blur-[3px] group-hover:blur-0 transition-all duration-500">{name}</h4>
          <p className="mt-1 text-[13px] leading-[1.6] text-[#6f685f] line-clamp-1">{reason}</p>
        </div>
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f6f1ea] text-[#8b8276] group-hover:bg-[#ff6b3d] group-hover:text-white transition-colors">
          <Lock className="size-4" />
        </div>
      </div>
    </div>
  );
}
