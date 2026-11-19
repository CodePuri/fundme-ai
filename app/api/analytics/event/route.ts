import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { parsePublicAnalyticsEvent } from "@/lib/analytics/contracts";
import { logAnalyticsEvent } from "@/lib/analytics/events";

export async function POST(req: NextRequest) {
  const event = parsePublicAnalyticsEvent(await req.json().catch(() => null));
  if (!event) return NextResponse.json({ ok: false }, { status: 400 });

  const { userId } = await auth().catch(() => ({ userId: null }));
  await logAnalyticsEvent({ ...event, clerkUserId: userId ?? undefined });
  return NextResponse.json({ ok: true });
}
