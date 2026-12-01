"use client";

import { startTransition, useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";

import { type AuthIntent, parseAuthIntent, stripAuthQuery } from "@/lib/auth-intent";

export function PublicAuthController({
  fallbackIntent,
}: {
  fallbackIntent: AuthIntent;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isSignedIn, isLoaded } = useAuth();

  const authOpen = searchParams.get("auth") === "1";
  const resolvedIntent = useMemo(
    () => parseAuthIntent(searchParams.get("intent")) ?? fallbackIntent,
    [fallbackIntent, searchParams],
  );

  useEffect(() => {
    if (!authOpen || !isLoaded) {
      return;
    }

    if (isSignedIn) {
      // User is already authenticated — go directly to the destination
      startTransition(() => {
        router.replace(resolvedIntent.destination);
      });
      return;
    }

    // User is not signed in — redirect to Clerk sign-in with redirect back
    const destination = resolvedIntent.destination;
    const signInUrl = `/sign-in?redirect_url=${encodeURIComponent(destination)}`;
    router.replace(signInUrl);
  }, [authOpen, isLoaded, isSignedIn, resolvedIntent.destination, router]);

  // No modal rendered — the flow goes through real Clerk auth
  return null;
}
