"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import {
  Building2,
  Compass,
  FilePenLine,
  LayoutDashboard,
  PlusCircle,
  Settings2,
  Sparkles,
  UserRound,
} from "lucide-react";

import { BrandLockup } from "@/components/ui/brand-lockup";
import { cn } from "@/lib/utils";

type SidebarItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  tracker?: boolean;
};

export const appSidebarSections: Array<{ label: string; items: SidebarItem[] }> = [
  {
    label: "Workspace",
    items: [
      { href: "/assessment", label: "New Assessment", icon: PlusCircle },
      { href: "/app/startup-profile", label: "Startup Profile", icon: Building2 },
      { href: "/app/founder-profile", label: "Founder Profile", icon: UserRound },
    ],
  },
  {
    label: "Opportunities",
    items: [
      { href: "/app/matches", label: "Matches", icon: Sparkles },
      { href: "/app/applications", label: "Applications", icon: FilePenLine },
      { href: "/search", label: "All Programs", icon: Compass },
    ],
  },
  {
    label: "Manage",
    items: [
      { href: "/app/tracker", label: "Tracker", icon: LayoutDashboard, tracker: true },
      { href: "/app/settings", label: "Settings", icon: Settings2 },
    ],
  },
];

export type SidebarIdentityProps = {
  founderName?: string | null;
  founderEmail?: string | null;
  startupName?: string | null;
  trackerNotificationVisible?: boolean;
};

export function SidebarNav({
  trackerNotificationVisible = false,
  onNavigate,
}: {
  trackerNotificationVisible?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-6">
      {appSidebarSections.map((section) => (
        <div key={section.label}>
          <div className="px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-faint)]">
            {section.label}
          </div>
          <nav aria-label={section.label} className="mt-2 flex flex-col gap-1">
            {section.items.map(({ href, label, icon: Icon, tracker }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);

              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between rounded-[10px] border px-3 py-2 text-[13px] font-medium touch-manipulation select-none",
                    "transition-[background-color,color,border-color,transform] duration-150 ease-out active:scale-[0.98]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--focus-ring-offset)]",
                    "border-transparent text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]",
                    active && "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] shadow-sm",
                  )}
                  href={href}
                  key={href}
                  onClick={onNavigate}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="size-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {tracker && trackerNotificationVisible ? (
                    <span aria-hidden="true" className="size-2 rounded-full bg-amber-400" />
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>
      ))}
    </div>
  );
}

export function SidebarAccountCard({
  founderName,
  founderEmail,
  startupName,
}: Omit<SidebarIdentityProps, "trackerNotificationVisible">) {
  const { isSignedIn, user } = useUser();

  const resolvedEmail =
    founderEmail || user?.primaryEmailAddress?.emailAddress || null;
  const resolvedName =
    founderName ||
    user?.fullName ||
    user?.firstName ||
    resolvedEmail?.split("@")[0] ||
    "Founder";
  const resolvedSecondary = startupName || resolvedEmail || "Verified Workspace";

  return (
    <div className="flex items-center gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
      {isSignedIn ? (
        <div className="flex min-h-11 min-w-11 shrink-0 items-center justify-center">
          <UserButton
            appearance={{
              elements: {
                avatarBox: "size-8 rounded-full border border-[var(--border)]",
              },
            }}
          />
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-medium text-[var(--text-primary)]">
          {resolvedName}
        </div>
        <div className="mt-0.5 truncate text-[12px] text-[var(--text-muted)]">
          {resolvedSecondary}
        </div>
      </div>
    </div>
  );
}

export function Sidebar({
  founderName,
  founderEmail,
  startupName,
  trackerNotificationVisible = false,
}: SidebarIdentityProps) {
  return (
    <aside className="sticky top-0 hidden h-[100dvh] w-[248px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-5 lg:flex">
      <Link
        aria-label="FundMe Matches"
        className="flex min-h-11 items-center gap-3 rounded-[10px] px-2 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        href="/app/matches"
      >
        <BrandLockup />
      </Link>

      <div className="mt-8 flex-1 overflow-y-auto overscroll-contain">
        <SidebarNav trackerNotificationVisible={trackerNotificationVisible} />
      </div>

      <div className="mt-4 border-t border-[var(--border)] pt-4">
        <SidebarAccountCard
          founderEmail={founderEmail}
          founderName={founderName}
          startupName={startupName}
        />
      </div>
    </aside>
  );
}
