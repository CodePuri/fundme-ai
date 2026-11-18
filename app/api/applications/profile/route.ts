import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";
import { cleanFounderText, parseConfirmedStartup, fieldLimits } from "@/lib/opportunities/profile";
import { readFounderAssessmentEvidence, readStartupProfile } from "@/lib/opportunities/server";

export function GET(request: Request) {
  return applicationRequest(async (owner, db) => {
    const startup = await readStartupProfile(db, owner);
    if (!startup.hasStartup || startup.profile
      || new URL(request.url).searchParams.get("defaults") !== "true") return applicationJson(startup);

    const evidence = await readFounderAssessmentEvidence(db, owner, startup.defaults.name);
    return applicationJson({
      ...startup,
      defaults: {
        name: cleanFounderText(startup.defaults.name, fieldLimits.name),
        description: cleanFounderText(startup.defaults.description || evidence.description, fieldLimits.description),
      },
    });
  });
}

export function POST(request: Request) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send your startup profile as JSON." }, 415);

    const profile = parseConfirmedStartup(await request.json().catch(() => null));
    if (!profile) return applicationJson({ error: "Check the startup name, description, country, stage and sector." }, 400);

    const confirmed = { ...profile, confirmedAt: new Date().toISOString() };
    const result = await db.from("startup_profiles")
      .update({ confirmed_application_profile: confirmed, updated_at: confirmed.confirmedAt })
      .eq("clerk_user_id", owner)
      .select("id")
      .maybeSingle();

    if (result.error) return applicationResult(result, "confirm startup profile");
    if (!result.data) return applicationJson({ error: "Save your free assessment before confirming your startup." }, 409);
    return applicationJson({ profile: confirmed });
  });
}
