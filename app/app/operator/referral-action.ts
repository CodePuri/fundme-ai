"use server";

import { auth } from "@clerk/nextjs/server";
import { isFundmeOperator } from "@/lib/applications/operator";
import { getDatabase } from "@/lib/db/database";

type State = { status?: "invalid" | "unauthorized" | "unavailable" | "issued"; code?: string };

export async function issueReferralAction(_previous: State, form: FormData): Promise<State> {
  const { userId } = await auth().catch(() => ({ userId: null }));
  if (!userId || !isFundmeOperator(userId)) return { status: "unauthorized" };
  const kind = form.get("kind");
  const label = form.get("label");
  const partnerOwner = form.get("partnerOwner");
  if ((kind !== "partner" && kind !== "calendar") || typeof label !== "string"
    || !label.trim() || label.length > 100 || label.includes("\0")
    || (kind === "partner" && (typeof partnerOwner !== "string" || !/^user_[a-zA-Z0-9]{1,120}$/.test(partnerOwner)))) {
    return { status: "invalid" };
  }
  try {
    const owner = kind === "partner" && typeof partnerOwner === "string" ? partnerOwner : userId;
    const { data, error } = await getDatabase().issueReferralSource(userId, kind, label.trim(), owner);
    return !error && data ? { status: "issued", code: data } : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}
