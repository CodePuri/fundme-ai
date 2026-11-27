"use client";

import Image from "next/image";

import { getStartupProgramBrand } from "@/lib/startup-program-brands";
import { cn } from "@/lib/utils";

import type { ProgramVisual } from "./homepage-data";

function GeometricProgramEmblem({
  id,
  name,
  size,
  color,
}: {
  id: string;
  name: string;
  size: number;
  color: string;
}) {
  const slug = `${id} ${name}`.toLowerCase();
  const iconSize = Math.round(size * 0.54);

  if (slug.includes("antler")) {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5 19L10.2 5H13.8L19 19H15.6L14.4 15.4H9.6L8.4 19H5ZM10.5 12.6H13.5L12 8.2L10.5 12.6Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  if (slug.includes("aws")) {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 15.5C8.2 18.8 15.6 19.2 19.8 16M19.8 16L17.4 14.5M19.8 16L18.5 18.4M7 11.5L9.5 6H11.4L13.9 11.5H12.2L11.7 10.2H9.2L8.7 11.5H7ZM9.6 8.9H11.3L10.45 6.8L9.6 8.9ZM14.5 11.5V6H16.2L17.6 9.3L19 6H20.6V11.5H19.1V7.9L17.9 10.8H17.2L16 7.9V11.5H14.5Z"
          stroke="#ff9900"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (slug.includes("microsoft")) {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="8" height="8" rx="1" fill="#F25022" />
        <rect x="13" y="3" width="8" height="8" rx="1" fill="#7FBA00" />
        <rect x="3" y="13" width="8" height="8" rx="1" fill="#00A4EF" />
        <rect x="13" y="13" width="8" height="8" rx="1" fill="#FFB900" />
      </svg>
    );
  }

  if (slug.includes("nvidia")) {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 12C6.8 8 10.5 6.5 14.5 7.2C17.8 7.8 20 10 20.5 12C19.2 14.6 16.5 16.8 12.8 16.8C9.2 16.8 6.8 14.8 6.5 12.2C6.2 10.2 8 8.8 10.2 9.2C12 9.5 13 10.8 12.6 12.3"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (
    slug.includes("idex") ||
    slug.includes("birac") ||
    slug.includes("nidhi") ||
    slug.includes("sisfs") ||
    slug.includes("elevate") ||
    slug.includes("meity") ||
    slug.includes("startup india")
  ) {
    return (
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 3L4.5 6.5V12C4.5 16.5 7.8 20.4 12 21.5C16.2 20.4 19.5 16.5 19.5 12V6.5L12 3Z"
          stroke={color}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="3" stroke={color} strokeWidth="1.9" />
      </svg>
    );
  }

  return (
    <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="4" stroke={color} strokeWidth="1.9" />
      <path d="M8.5 12.5L11 15L15.5 9.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ProgramMark({
  program,
  size = 44,
  className,
}: {
  program: ProgramVisual;
  size?: number;
  className?: string;
}) {
  const borderRadius = Math.max(12, Math.round(size * 0.32));

  if (program.mark === "antler") {
    return (
      <div
        className={cn("flex shrink-0 items-center justify-center border border-black/8 bg-[#ff6c59] text-white", className)}
        style={{ width: size, height: size, borderRadius }}
      >
        <GeometricProgramEmblem id="antler" name="Antler" size={size} color="#ffffff" />
      </div>
    );
  }

  if (program.mark === "aws") {
    return (
      <div
        className={cn("flex shrink-0 items-center justify-center border border-black/8 bg-[#232f3e] text-white", className)}
        style={{ width: size, height: size, borderRadius }}
      >
        <GeometricProgramEmblem id="aws" name="AWS Activate" size={size} color="#ff9900" />
      </div>
    );
  }

  const brand = getStartupProgramBrand({
    name: program.name,
    slug: program.slug ?? program.id ?? program.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  });

  if (brand.assetPath) {
    return (
      <div
        className={cn("relative shrink-0 overflow-hidden border border-black/8 bg-white", className)}
        style={{ width: size, height: size, borderRadius }}
      >
        <div className="absolute inset-0" style={{ background: brand.background ?? "#ffffff" }} />
        <Image
          alt={`${program.name} logo`}
          className="relative z-10 h-full w-full object-contain"
          height={size}
          src={brand.assetPath}
          style={{ padding: brand.padding ?? "9px" }}
          unoptimized
          width={size}
        />
      </div>
    );
  }

  return (
    <div
      className={cn("flex shrink-0 items-center justify-center border border-[#171513]/10", className)}
      style={{ width: size, height: size, borderRadius, background: brand.background ?? "#faf5ee" }}
    >
      <GeometricProgramEmblem
        id={program.id ?? program.slug ?? ""}
        name={program.name}
        size={size}
        color={brand.fallbackColor}
      />
    </div>
  );
}
