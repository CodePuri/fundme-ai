import type { Database } from "../db/database.ts";

import { isApplicationUuid } from "@/lib/applications/contract";
import type { AssessmentEvidence } from "./matching";
import { readConfirmedStartup, type ConfirmedStartupRevision } from "./profile";

export async function readStartupProfile(db: Database, owner: string) {
  const { data, error } = await db.readStartupProfile(owner);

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

export async function listStartupAssessmentOptions(db: Database, owner: string, pinnedId: string | null) {
  const recent = await db.listStartupAssessments(owner);
  if (recent.error) throw new Error("Could not list saved assessments.");
  const options = recent.data;
  if (!pinnedId || options.some((assessment) => assessment.id === pinnedId)) return options;

  const pinned = await db.readStartupAssessment(owner, pinnedId);
  if (pinned.error) throw new Error("Could not read linked assessment.");
  return pinned.data ? [pinned.data, ...options] : options;
}
