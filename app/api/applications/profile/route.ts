import { currentUser } from "@clerk/nextjs/server";

import { isApplicationUuid } from "@/lib/applications/contract";
import { applicationJson, applicationRequest, applicationResult, isApplicationJson } from "@/lib/applications/server";
import { cleanFounderText, parseConfirmedStartup, readConfirmedStartup } from "@/lib/opportunities/profile";
import { listStartupAssessmentOptions, readStartupProfile } from "@/lib/opportunities/server";

type FounderProfileFields = {
  name: string;
  role: string;
  bio: string;
  linkedInUrl: string;
  location: string;
  domainExpertise: string;
  experience: string;
  credibility: string;
  skills: string[];
  email: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeLinkedInUrl(raw: unknown): { ok: true; value: string } | { ok: false } {
  const cleaned = cleanFounderText(raw, 500);
  if (!cleaned) return { ok: true, value: "" };
  const candidate = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  const parsed = URL.parse(candidate);
  if (
    !parsed
    || !["http:", "https:"].includes(parsed.protocol)
    || parsed.username
    || parsed.password
    || !parsed.hostname.includes(".")
  ) {
    return { ok: false };
  }
  return { ok: true, value: parsed.href };
}

function normalizeSkills(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const skills: string[] = [];
  for (const item of raw) {
    const cleaned = cleanFounderText(item, 60);
    if (!cleaned || seen.has(cleaned.toLowerCase())) continue;
    seen.add(cleaned.toLowerCase());
    skills.push(cleaned);
    if (skills.length >= 20) break;
  }
  return skills;
}

async function resolveClerkFounderHints() {
  try {
    const user = await currentUser();
    const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim()
      || user?.fullName?.trim()
      || "";
    const email = user?.primaryEmailAddress?.emailAddress?.trim() || null;
    return { name, email };
  } catch {
    return { name: "", email: null };
  }
}

function resolveFounderProfile(params: {
  rawSaved: Record<string, unknown> | null;
  dbFounder: Record<string, unknown> | null;
  assessmentFounderName: unknown;
  clerk: { name: string; email: string | null };
}): FounderProfileFields {
  const savedFounder = isRecord(params.rawSaved?.founder) ? params.rawSaved.founder : null;
  const dbFounder = params.dbFounder;

  return {
    name:
      cleanFounderText(savedFounder?.name, 160)
      || cleanFounderText(dbFounder?.name, 160)
      || cleanFounderText(params.assessmentFounderName, 160)
      || cleanFounderText(params.clerk.name, 160)
      || "",
    role:
      cleanFounderText(savedFounder?.role, 160)
      || cleanFounderText(dbFounder?.role, 160)
      || "",
    bio:
      cleanFounderText(savedFounder?.bio, 2000)
      || cleanFounderText(dbFounder?.profile_text, 2000)
      || "",
    linkedInUrl:
      cleanFounderText(savedFounder?.linkedInUrl, 500)
      || cleanFounderText(dbFounder?.linkedin_url, 500)
      || "",
    location: cleanFounderText(savedFounder?.location, 160),
    domainExpertise: cleanFounderText(savedFounder?.domainExpertise, 1000),
    experience: cleanFounderText(savedFounder?.experience, 1000),
    credibility: cleanFounderText(savedFounder?.credibility, 1000),
    skills: normalizeSkills(savedFounder?.skills),
    email: cleanFounderText(dbFounder?.email, 254) || params.clerk.email || null,
  };
}

export function GET(request: Request) {
  return applicationRequest(async (owner, db) => {
    const wantsDefaults = new URL(request.url).searchParams.get("defaults") === "true";
    const [{ profile, hasStartup, defaults }, rawStartupResult, latestResult, clerk] = await Promise.all([
      readStartupProfile(db, owner),
      db.readStartupProfile(owner),
      db.rpc_get_latest_assessment({ p_clerk_user_id: owner }),
      resolveClerkFounderHints(),
    ]);

    if (rawStartupResult.error) throw new Error("Could not read startup profile.");

    const rawSaved = isRecord(rawStartupResult.data?.confirmed_application_profile)
      ? rawStartupResult.data.confirmed_application_profile
      : null;
    const latestFounder = isRecord(latestResult.data?.founder) ? latestResult.data.founder : null;
    const founder = resolveFounderProfile({
      rawSaved,
      dbFounder: latestFounder,
      assessmentFounderName: latestResult.data?.assessment?.founder_name,
      clerk,
    });
    const founderRevision = isApplicationUuid(rawSaved?.revision) ? rawSaved.revision : null;

    if (!hasStartup || !wantsDefaults) {
      return applicationJson({ profile, hasStartup, defaults, founder, founderRevision });
    }

    const assessments = await listStartupAssessmentOptions(db, owner, profile?.assessmentId ?? null);
    return applicationJson({ profile, hasStartup, defaults, founder, founderRevision, assessments });
  });
}

export function POST(request: Request) {
  return applicationRequest(async (owner, db) => {
    if (!isApplicationJson(request)) return applicationJson({ error: "Send your profile as JSON." }, 415);

    const body = await request.json().catch(() => null);
    if (!isRecord(body)) return applicationJson({ error: "Send a valid JSON profile payload." }, 400);

    const rawRow = await db.readStartupProfile(owner);
    if (rawRow.error) return applicationResult(rawRow, "read startup profile");
    const rawSaved: Record<string, unknown> | null = isRecord(rawRow.data?.confirmed_application_profile)
      ? (rawRow.data.confirmed_application_profile as Record<string, unknown>)
      : null;

    if (body.kind === "founder") {
      const name = cleanFounderText(body.name, 160);
      if (!name) {
        return applicationJson({ error: "Enter your founder name before saving." }, 400);
      }

      const linkedIn = normalizeLinkedInUrl(body.linkedInUrl ?? body.linkedIn);
      if (!linkedIn.ok) {
        return applicationJson({ error: "Enter a valid LinkedIn URL starting with https://." }, 400);
      }

      if (body.revision !== undefined && body.revision !== null && !isApplicationUuid(body.revision)) {
        return applicationJson({ error: "Invalid profile revision. Reload and try again." }, 400);
      }

      if (!rawRow.data) {
        return applicationJson({
          error: "Complete and save a free assessment first to initialize your workspace profile.",
        }, 409);
      }

      const founderPayload = {
        name,
        role: cleanFounderText(body.role, 160),
        bio: cleanFounderText(body.bio, 2000),
        linkedInUrl: linkedIn.value,
        location: cleanFounderText(body.location, 160),
        domainExpertise: cleanFounderText(body.domainExpertise, 1000),
        experience: cleanFounderText(body.experience, 1000),
        credibility: cleanFounderText(body.credibility, 1000),
        skills: normalizeSkills(body.skills),
      };

      const existingStartup = readConfirmedStartup(rawSaved);
      const nextPayload: Record<string, unknown> = existingStartup
        ? {
            name: existingStartup.name,
            description: existingStartup.description,
            country: existingStartup.country,
            stage: existingStartup.stage,
            sector: existingStartup.sector,
            founder: founderPayload,
          }
        : { founder: founderPayload };

      const expectedRevision = body.revision !== undefined
        ? (typeof body.revision === "string" ? body.revision : null)
        : (isApplicationUuid(rawSaved?.revision) ? rawSaved.revision : null);
      const existingAssessmentId = isApplicationUuid(rawSaved?.assessmentId) ? rawSaved.assessmentId : null;

      const saved = await db.confirm_application_startup({
        p_owner: owner,
        p_profile: nextPayload,
        p_expected_revision: expectedRevision,
        p_assessment_id: existingAssessmentId,
        p_same_venture: true,
      });

      if (saved.error) return applicationResult(saved, "save founder profile");

      const nextRevision = isRecord(saved.data) && isApplicationUuid(saved.data.revision)
        ? saved.data.revision
        : null;
      return applicationJson({ ok: true, founder: founderPayload, revision: nextRevision });
    }

    const profile = parseConfirmedStartup(body);
    if (!profile) return applicationJson({ error: "Check the startup name, description, country, stage and sector." }, 400);
    if ((body.revision !== null && !isApplicationUuid(body.revision))
      || (body.assessmentId !== null && !isApplicationUuid(body.assessmentId)) || body.sameVenture !== true) {
      return applicationJson({ error: "Confirm the same venture and select an assessment or a profile-only packet." }, 400);
    }

    const expectedRevision = body.revision === null
      && rawSaved
      && !readConfirmedStartup(rawSaved)
      && isApplicationUuid(rawSaved.revision)
      ? rawSaved.revision
      : (typeof body.revision === "string" ? body.revision : null);

    const mergedProfile = isRecord(rawSaved?.founder)
      ? { ...profile, founder: rawSaved.founder }
      : profile;

    return applicationResult(await db.confirm_application_startup({
      p_owner: owner,
      p_profile: mergedProfile,
      p_expected_revision: expectedRevision,
      p_assessment_id: typeof body.assessmentId === "string" ? body.assessmentId : null,
      p_same_venture: true,
    }), "confirm startup profile");
  });
}
