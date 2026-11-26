import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

import type { ApplicationSummary } from "@/lib/applications/contract";
import type { PartnerReplyRecord, SubmitatorBatchSummary, SubmitatorDocket } from "@/lib/applications/submitator";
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
        const [userAppsResult, trackerDocketsResult] = await Promise.all([
          db.list_funding_applications({ p_owner: userId }),
          db.list_tracker_dockets({ p_owner: userId }),
        ]);

        const appsReady = !userAppsResult.error && Boolean(userAppsResult.data);
        const docketsReady = !trackerDocketsResult.error && Boolean(trackerDocketsResult.data);

        if (appsReady || docketsReady) {
          const userApps: ApplicationSummary[] = appsReady && Array.isArray(userAppsResult.data?.applications)
            ? userAppsResult.data.applications
            : [];
          const dockets: SubmitatorDocket[] = docketsReady && Array.isArray(trackerDocketsResult.data?.dockets)
            ? trackerDocketsResult.data.dockets
            : [];
          const batches: SubmitatorBatchSummary[] = docketsReady && Array.isArray(trackerDocketsResult.data?.batches)
            ? trackerDocketsResult.data.batches
            : [];
          const replies: PartnerReplyRecord[] = docketsReady && Array.isArray(trackerDocketsResult.data?.replies)
            ? trackerDocketsResult.data.replies
            : [];

          const unlinkedVerifiedApps = userApps.filter(
            (a) => a.status === "delivery_verified" && !replies.some((r) => r.applicationId === a.id),
          ).length;

          const stats = {
            preFlightPassed:
              userApps.filter((a) => a.status === "draft" || a.status === "founder_action_required").length
              + dockets.filter((d) => d.status === "queued" || d.status === "processing").length,
            docketsGenerated:
              userApps.filter((a) => a.status === "founder_reported" || a.status === "delivery_verified").length
              + dockets.length,
            awaitingReview:
              userApps.filter((a) => a.status === "founder_action_required" || a.status === "founder_reported").length
              + dockets.filter((d) =>
                d.status === "queued"
                || d.status === "processing"
                || d.status === "submitted"
                || d.status === "action_needed",
              ).length,
            repliesReceived: replies.length + unlinkedVerifiedApps,
          };

          return NextResponse.json(
            {
              ok: true,
              authenticated: true,
              isSampleBenchmark: false,
              hasStartup: appsReady ? Boolean(userAppsResult.data?.hasStartup) : dockets.length > 0,
              totalApplications: userApps.length + dockets.length,
              stats,
              applications: userApps.slice(0, 20),
              dockets: dockets.slice(0, 30),
              batches: batches.slice(0, 10),
              replies: replies.slice(0, 25),
            },
            { headers: { "Cache-Control": "private, no-store" } },
          );
        }
      } catch {
        // Return clean unconfigured/fallback payload below if DB is unreachable
      }
    }

    // Clearly labelled illustrative institutional benchmark example for signed-out public preview
    return NextResponse.json({
      ok: true,
      authenticated: false,
      isSampleBenchmark: true,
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
      applications: [],
      dockets: [],
      batches: [],
      replies: [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load tracker summary";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 },
    );
  }
}
