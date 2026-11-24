import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getDatabase } from "@/lib/db/database";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    let userId: string | null = null;
    try {
      const authResult = await auth();
      userId = authResult?.userId ?? null;
    } catch {
      // Unauthenticated or Clerk env not set in test environment
    }

    if (userId) {
      try {
        const db = getDatabase();
        const userAppsResult = await db.list_funding_applications({ p_owner: userId });
        if (!userAppsResult.error && userAppsResult.data) {
          const userApps = userAppsResult.data;
          return NextResponse.json({
            ok: true,
            authenticated: true,
            totalApplications: userApps.length,
            stats: {
              preFlightPassed: userApps.filter((a: any) => a.status === "ready_to_file" || a.status === "in_review").length,
              docketsGenerated: userApps.filter((a: any) => a.status === "submitted" || a.status === "delivery_verified").length,
              awaitingReview: userApps.filter((a: any) => a.status === "in_review").length,
              repliesReceived: userApps.filter((a: any) => a.status === "founder_reported").length,
            },
            applications: userApps.slice(0, 10),
          });
        }
      } catch {
        // Fall back to preview summary below
      }
    }

    // Default institutional preview summary for public landing page
    return NextResponse.json({
      ok: true,
      authenticated: false,
      totalApplications: 6,
      stats: {
        preFlightPassed: 6,
        docketsGenerated: 5,
        awaitingReview: 3,
        repliesReceived: 3,
      },
      pillarsSummary: {
        grants: { count: 2, totalValueInr: "₹60 Lakhs" },
        accelerators: { count: 2, totalValueUsd: "$600k" },
        vcs: { count: 1, totalCheckUsd: "$250k" },
        directories: { count: 1, domainAuthorityAvg: 91 },
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to load tracker summary" },
      { status: 500 }
    );
  }
}
