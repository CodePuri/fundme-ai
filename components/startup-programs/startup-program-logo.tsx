"use client";

import { cn } from "@/lib/utils";
import { ProgramMark } from "@/components/public/homepage/program-mark";

export function StartupProgramLogo({
  slug,
  name,
  size = 44,
  className,
}: {
  slug: string;
  name: string;
  size?: number;
  className?: string;
}) {
  // Map slugs to visual marks where applicable
  const mark =
    slug === "aws-activate" || slug === "aws"
      ? "aws"
      : slug === "antler"
      ? "antler"
      : undefined;

  return (
    <ProgramMark
      className={className}
      program={{ id: slug, name, slug, mark }}
      size={size}
    />
  );
}

