import type { SupabaseClient } from "@supabase/supabase-js";

import { isApplicationUuid } from "@/lib/applications/contract";
import type { AssessmentEvidence } from "./matching";
import { readConfirmedStartup, type ConfirmedStartupRevision } from "./profile";

export async function readStartupProfile(db: SupabaseClient, owner: string) {
  const { data, error } = await db.from("startup_profiles")
    .select("startup_name, description, confirmed_application_profile, confirmed_assessment_evidence")
    .eq("clerk_user_id", owner)
    .maybeSingle();

  if (error) throw new Error("Could not read startup profile.");

  const saved = data?.confirmed_application_profile;
  const facts = readConfirmedStartup(saved);
  const profile: ConfirmedStartupRevision | null = facts && isApplicationUuid(saved?.revision)
    && (saved.assessmentId === null || isApplicationUuid(saved.assessmentId))
    ? { ...facts, revision: saved.revision, assessmentId: saved.assessmentId }
    : null;

  return {
    hasStartup: Boolean(data),
    profile,
    evidence: (data?.confirmed_assessment_evidence ?? {}) as AssessmentEvidence,
    defaults: {
      name: facts?.name ?? (data?.startup_name === "Your startup" ? "" : data?.startup_name ?? ""),
      description: facts?.description ?? data?.description ?? "",
    },
  };
}

export async function listStartupAssessmentOptions(db: SupabaseClient, owner: string, pinnedId: string | null) {
  const query = () => db.from("assessments").select("id, startup_name, created_at").eq("clerk_user_id", owner);
  const recent = await query().order("created_at", { ascending: false }).limit(20);
  if (recent.error) throw new Error("Could not list saved assessments.");
  const options = recent.data;
  if (!pinnedId || options.some((assessment) => assessment.id === pinnedId)) return options;

  const pinned = await query().eq("id", pinnedId).maybeSingle();
  if (pinned.error) throw new Error("Could not read linked assessment.");
  return pinned.data ? [pinned.data, ...options] : options;
}
