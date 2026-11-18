import type { SupabaseClient } from "@supabase/supabase-js";

import type { GrillSession } from "@/lib/assessment/types";
import { type AssessmentEvidence } from "./matching";
import { readConfirmedStartup } from "./profile";

export async function readStartupProfile(db: SupabaseClient, owner: string) {
  const { data, error } = await db.from("startup_profiles")
    .select("startup_name, description, confirmed_application_profile")
    .eq("clerk_user_id", owner)
    .maybeSingle();

  if (error) throw new Error("Could not read startup profile.");

  return {
    hasStartup: Boolean(data),
    profile: readConfirmedStartup(data?.confirmed_application_profile),
    defaults: {
      name: data?.startup_name === "Your startup" ? "" : data?.startup_name ?? "",
      description: data?.description ?? "",
    },
  };
}

export async function readFounderAssessmentEvidence(db: SupabaseClient, owner: string, startupName: string): Promise<AssessmentEvidence> {
  const { data, error } = await db.from("assessments")
    .select("raw_session, startup_name")
    .eq("clerk_user_id", owner)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error("Could not read assessment evidence.");
  // The account can assess another startup while retaining its confirmed application snapshot.
  if (!data?.startup_name || data.startup_name.trim().toLowerCase() !== startupName.trim().toLowerCase()) return {};
  const session = data.raw_session as Partial<GrillSession> | null;

  return {
    description: session?.input?.description,
    traction: session?.answers?.traction?.text,
    founderFit: session?.answers?.["founder-fit"]?.text,
    differentiation: session?.answers?.differentiation?.text,
    fundingOutcome: session?.answers?.["funding-outcome"]?.text,
  };
}
