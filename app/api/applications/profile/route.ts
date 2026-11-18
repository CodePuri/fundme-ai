import { isApplicationUuid } from "@/lib/applications/contract";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";
import { parseConfirmedStartup } from "@/lib/opportunities/profile";
import { listStartupAssessmentOptions, readStartupProfile } from "@/lib/opportunities/server";

export function GET(request: Request) {
  return applicationRequest(async (owner, db) => {
    const { profile, hasStartup, defaults } = await readStartupProfile(db, owner);
    if (!hasStartup || new URL(request.url).searchParams.get("defaults") !== "true") {
      return applicationJson({ profile, hasStartup, defaults });
    }

    const assessments = await listStartupAssessmentOptions(db, owner, profile?.assessmentId ?? null);
    return applicationJson({ profile, hasStartup, defaults, assessments });
  });
}

export function POST(request: Request) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send your startup profile as JSON." }, 415);

    const body = await request.json().catch(() => null);
    const profile = parseConfirmedStartup(body);
    if (!profile) return applicationJson({ error: "Check the startup name, description, country, stage and sector." }, 400);
    if ((body.revision !== null && !isApplicationUuid(body.revision))
      || (body.assessmentId !== null && !isApplicationUuid(body.assessmentId)) || body.sameVenture !== true) {
      return applicationJson({ error: "Confirm the same venture and select an assessment or a profile-only packet." }, 400);
    }

    return applicationResult(await db.rpc("confirm_application_startup", {
      p_owner: owner,
      p_profile: profile,
      p_expected_revision: body.revision,
      p_assessment_id: body.assessmentId,
      p_same_venture: true,
    }), "confirm startup profile");
  });
}
