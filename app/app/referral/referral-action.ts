"use server";

import { auth } from "@clerk/nextjs/server";
import { isApplicationUuid } from "@/lib/applications/contract";
import { getDatabase } from "@/lib/db/database";
import type { ReferralOutcome } from "@/lib/db/operations";

type State = { status?: ReferralOutcome | "invalid" | "unauthorized" | "unavailable" };

export async function acceptReferralAction(_previous: State, form: FormData): Promise<State> {
  const { userId } = await auth().catch(() => ({ userId: null }));
  if (!userId) return { status: "unauthorized" };
  const code = form.get("code");
  if (form.get("consent") !== "yes" || !isApplicationUuid(code)) return { status: "invalid" };
  try {
    const { data, error } = await getDatabase().acceptReferral(userId, code);
    return !error && data ? { status: data } : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}
