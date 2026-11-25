"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CircleUserRound, Menu, X } from "lucide-react";

import { ONBOARDING_STEP_KEY, useDemo } from "@/components/app/demo-provider";
import { Sidebar, SidebarAccountCard, SidebarNav } from "@/components/app/sidebar";
import { NavSearch } from "@/components/startup-programs/nav-search";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { browserKeyForViewer, getBrowserStorage, readStorageItem } from "@/lib/assessment/persistence";

type WorkspaceIdentity = {
  founderName: string | null;
  founderEmail: string | null;
  startupName: string | null;
};

function buildProtectedDestination(pathname: string, search: string) {
  return search ? `${pathname}${search}` : pathname;
}

export function DashboardFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, hasHydrated, dismissResumeBanner, markTrackerVisited } = useDemo();
  const { isLoaded, isSignedIn, user } = useUser();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [workspaceIdentity, setWorkspaceIdentity] = useState<WorkspaceIdentity>({
    founderName: null,
    founderEmail: null,
    startupName: null,
  });

  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeDrawerRef = useRef<HTMLButtonElement | null>(null);

  const isPublicPreview = pathname === "/app/preview" || pathname === "/search";
  const resumeKey = browserKeyForViewer(ONBOARDING_STEP_KEY, user?.id ?? null);

  useEffect(() => {
    if (!isLoaded || isSignedIn || isPublicPreview) {
      return;
    }

    const liveSearch = typeof window === "undefined" ? "" : window.location.search;
    const destination = buildProtectedDestination(pathname, liveSearch);
    router.replace(`/sign-in?redirect_url=${encodeURIComponent(destination)}`);
  }, [isLoaded, isPublicPreview, isSignedIn, pathname, router]);

  useEffect(() => {
    if (pathname === "/app/tracker") {
      markTrackerVisited();
    }
  }, [markTrackerVisited, pathname]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || isPublicPreview) {
      return;
    }

    let controller = new AbortController();

    async function loadWorkspaceIdentity() {
      controller.abort();
      controller = new AbortController();
      try {
        const res = await fetch("/api/applications/profile", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          founder?: { name?: string | null; email?: string | null };
          profile?: { name?: string | null } | null;
          defaults?: { name?: string | null };
        };
        if (controller.signal.aborted) return;
        setWorkspaceIdentity({
          founderName: data.founder?.name?.trim() || null,
          founderEmail: data.founder?.email?.trim() || null,
          startupName: data.profile?.name?.trim() || data.defaults?.name?.trim() || null,
        });
      } catch {
        // Fallback to Clerk identity when profile fetch is aborted or temporarily offline.
      }
    }

    void loadWorkspaceIdentity();
    const handleProfileUpdated = () => {
      void loadWorkspaceIdentity();
    };
    window.addEventListener("fundme:profile-updated", handleProfileUpdated);
    return () => {
      controller.abort();
      window.removeEventListener("fundme:profile-updated", handleProfileUpdated);
    };
  }, [isLoaded, isPublicPreview, isSignedIn]);

  useEffect(() => {
    if (!mobileNavOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const rafId = window.requestAnimationFrame(() => {
      closeDrawerRef.current?.focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileNavOpen(false);
        menuTriggerRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileNavOpen]);

  const resumeRead =
    hasHydrated && typeof window !== "undefined"
      ? readStorageItem(getBrowserStorage(window), resumeKey)
      : null;
  const resumeStep = resumeRead?.ok ? resumeRead.value : null;
  const showResumeBanner =
    hasHydrated && !state.resumeBannerDismissed && (resumeStep === "2" || resumeStep === "3");

  if (pathname === "/app/preview") {
    return (
      <div className="min-h-[100dvh] bg-[#f6f1ea] text-[#171513]" data-theme="public">
        <a className="sr-only z-50 rounded-md bg-white px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4" href="#preview-content">
          Skip to Preview dashboard
        </a>
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[#f7f3ed]/95 backdrop-blur">
          <div className="mx-auto flex h-[68px] max-w-[var(--content-max)] items-center justify-between gap-4 px-4 sm:h-[76px] sm:px-6 lg:px-10">
            <Link aria-label="FundMe home" className="inline-flex min-h-11 items-center" href="/">
              <BrandLockup size="sm" />
            </Link>
            <div className="flex items-center gap-2">
              <Link className="hidden min-h-11 items-center rounded-md px-2 text-[13px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:flex" href="/app/preview#diagnostic">
                Assessment
              </Link>
              <Link className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] bg-white px-4 text-[13px] font-semibold hover:border-[var(--border-strong)]" href={user ? "/app/matches" : "/search"}>
                {user ? "Find matches" : "Explore"}
              </Link>
              {isSignedIn ? (
                <div className="flex min-h-11 min-w-11 items-center justify-center">
                  <UserButton />
                </div>
              ) : (
                <Link
                  aria-label="Sign in to FundMe"
                  className="grid min-h-11 min-w-11 place-items-center rounded-full bg-[#171513] text-white"
                  href="/sign-in?redirect_url=%2Fapp%2Fpreview"
                >
                  <CircleUserRound className="size-4" />
                </Link>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[var(--content-max)] px-4 py-7 sm:px-6 sm:py-9 lg:px-10" id="preview-content">
          {children}
        </main>
      </div>
    );
  }

  if (!isLoaded || !isSignedIn) {
    return <div aria-busy="true" className="min-h-[100dvh] bg-[var(--bg)]" data-theme="app" />;
  }

  const clerkEmail = user?.primaryEmailAddress?.emailAddress ?? null;
  const clerkFullName = user?.fullName || user?.firstName || null;
  const resolvedFounderName = workspaceIdentity.founderName || clerkFullName;
  const resolvedFounderEmail = workspaceIdentity.founderEmail || clerkEmail;
  const greetingName = (
    workspaceIdentity.founderName ||
    user?.firstName ||
    clerkFullName ||
    resolvedFounderEmail?.split("@")[0] ||
    "Founder"
  )
    .trim()
    .split(/\s+/)[0];

  function closeMobileNav() {
    setMobileNavOpen(false);
    menuTriggerRef.current?.focus();
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--text-primary)] lg:flex" data-theme="app">
      <Sidebar
        founderEmail={resolvedFounderEmail}
        founderName={resolvedFounderName}
        startupName={workspaceIdentity.startupName}
        trackerNotificationVisible={state.trackerNotificationVisible}
      />

      <AnimatePresence>
        {mobileNavOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              animate={{ opacity: 1 }}
              aria-hidden="true"
              className="fixed inset-0 bg-[#171513]/50 backdrop-blur-[2px]"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              onClick={closeMobileNav}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            />
            <motion.aside
              animate={{ x: 0 }}
              aria-label="Mobile workspace navigation"
              aria-modal="true"
              className="relative z-10 flex h-[100dvh] w-[min(86vw,320px)] flex-col overflow-y-auto overscroll-contain border-r border-[var(--border)] bg-[var(--surface-elevated)] px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] pt-[calc(1rem+env(safe-area-inset-top,0px))] shadow-2xl"
              exit={{ x: "-100%" }}
              id="mobile-app-nav"
              initial={{ x: "-100%" }}
              role="dialog"
              transition={{ type: "spring", stiffness: 320, damping: 32, mass: 0.9 }}
            >
              <div className="flex items-center justify-between gap-2 pb-4">
                <Link
                  aria-label="FundMe Matches"
                  className="inline-flex min-h-11 items-center rounded-[10px] px-2"
                  href="/app/matches"
                  onClick={() => setMobileNavOpen(false)}
                >
                  <BrandLockup size="sm" />
                </Link>
                <button
                  aria-label="Close navigation"
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] touch-manipulation select-none transition-transform duration-150 ease-out active:scale-[0.97]"
                  onClick={closeMobileNav}
                  ref={closeDrawerRef}
                  type="button"
                >
                  <X className="size-5" />
                </button>
              </div>

              <div className="flex-1 py-2">
                <SidebarNav
                  onNavigate={() => setMobileNavOpen(false)}
                  trackerNotificationVisible={state.trackerNotificationVisible}
                />
              </div>

              <div className="mt-4 border-t border-[var(--border)] pt-4">
                <SidebarAccountCard
                  founderEmail={resolvedFounderEmail}
                  founderName={resolvedFounderName}
                  startupName={workspaceIdentity.startupName}
                />
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur">
          <div className="page-frame flex flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:gap-4 lg:py-4 xl:px-8">
            <div className="flex min-w-0 items-center justify-between gap-3 lg:w-[240px] lg:flex-none">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  aria-controls="mobile-app-nav"
                  aria-expanded={mobileNavOpen}
                  aria-label="Open navigation"
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] touch-manipulation select-none transition-transform duration-150 ease-out active:scale-[0.97] lg:hidden"
                  onClick={() => setMobileNavOpen(true)}
                  ref={menuTriggerRef}
                  type="button"
                >
                  <Menu className="size-5" />
                </button>
                <div className="truncate text-[18px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Welcome back, {greetingName}
                </div>
              </div>

              <Link
                aria-label="Application tracker notifications"
                className="relative inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[10px] text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)] lg:hidden"
                href="/app/tracker"
              >
                <Bell className="size-5" />
                {state.trackerNotificationVisible ? (
                  <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-amber-400" />
                ) : null}
              </Link>
            </div>

            <div className="w-full lg:flex-1">
              <Suspense
                fallback={
                  <div className="app-input flex h-10 items-center rounded-[10px] px-4 text-sm text-[var(--text-muted)]">
                    Search startup programs, sectors, or themes
                  </div>
                }
              >
                <NavSearch />
              </Suspense>
            </div>

            <Link
              aria-label="Application tracker notifications"
              className="relative hidden min-h-11 min-w-11 items-center justify-center rounded-[10px] text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)] lg:inline-flex"
              href="/app/tracker"
            >
              <Bell className="size-5" />
              {state.trackerNotificationVisible ? (
                <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-amber-400" />
              ) : null}
            </Link>
          </div>
        </header>

        {showResumeBanner ? (
          <div className="border-b border-[var(--border)] bg-[var(--surface-elevated)]">
            <div className="page-frame flex items-center justify-between gap-4 px-4 py-2 sm:px-6 xl:px-8">
              <div className="text-[14px] text-[var(--text-muted)]">
                Continue setting up your startup dossier
              </div>
              <div className="flex items-center gap-2">
                <Link
                  className="inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  href="/assessment"
                >
                  Continue →
                </Link>
                <button
                  aria-label="Dismiss welcome banner"
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[10px] text-[var(--text-faint)] transition-colors hover:text-[var(--text-primary)]"
                  onClick={dismissResumeBanner}
                  type="button"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <main className="page-frame min-h-[calc(100dvh-73px)] px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 xl:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
