import { isWorkflowSlug } from "../applications/contract.ts";
import { isPublicWebsiteUrl } from "../ingestion/public-source.ts";
import { filingRoutes, opportunityKinds, type OfficialOpportunity } from "./inventory.ts";
import { sectors } from "./profile.ts";

function text(value: unknown, limit: number, minimum = 1): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length < minimum || trimmed.length > limit || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(trimmed) ? null : trimmed;
}

function date(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return new Date(value).toJSON()?.slice(0, 10) === value ? value : null;
}

function timestamp(value: unknown) {
  if (typeof value !== "string" || !date(value.slice(0, 10)) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(value)) return null;
  return Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
}

export function parseCatalogPublication(value: unknown, now = Date.now()) {
  if (!value || typeof value !== "object") return null;
  const fields = value as Record<string, unknown>;
  const { slug, programKey, cycleKey, status, kind } = fields;
  if (!isWorkflowSlug(slug) || !isWorkflowSlug(programKey) || !isWorkflowSlug(cycleKey)
    || typeof kind !== "string" || !opportunityKinds.some((item) => item === kind)
    || (status !== "open" && status !== "closed" && status !== "unknown") || fields.verified !== true) return null;

  const checkedAt = timestamp(fields.checkedAt);
  const sourceUrl = isPublicWebsiteUrl(fields.sourceUrl);
  const destination = fields.destinationUrl ? isPublicWebsiteUrl(fields.destinationUrl) : null;
  const deadlineDate = fields.deadlineDate ? date(fields.deadlineDate) : undefined;
  const recheckBy = fields.recheckBy ? timestamp(fields.recheckBy) : undefined;
  const name = text(fields.name, 160);
  const location = text(fields.location, 300);
  const stage = text(fields.stage, 300);
  const eligibility = text(fields.eligibility, 3000);
  const window = text(fields.window, 1000);
  const excerpt = text(fields.excerpt, 4000, 20);
  if (!checkedAt || Date.parse(checkedAt) > now || Date.parse(checkedAt) < now - 30 * 86_400_000
    || !sourceUrl || ((fields.destinationUrl || status === "open") && !destination)
    || deadlineDate === null || recheckBy === null || (recheckBy && Date.parse(recheckBy) <= Date.parse(checkedAt))
    || !name || !location || !stage || !eligibility || !window || !excerpt) return null;

  const cities = fields.cities;
  const niches = fields.niches;
  const additional = fields.additionalSources;
  const geographies = fields.applicantGeographies;
  const route = fields.route ?? (destination ? "web_portal" : "program_page");
  if (!Array.isArray(cities) || cities.length > 12 || cities.some((city) => !text(city, 80))
    || !Array.isArray(niches) || niches.length > Object.keys(sectors).length
    || niches.some((niche) => typeof niche !== "string" || !Object.hasOwn(sectors, niche))
    || !filingRoutes.some((item) => item === route)
    || (geographies != null && (!Array.isArray(geographies) || geographies.length > 12
      || geographies.some((geography) => !text(geography, 80))))
    || (additional != null && (!Array.isArray(additional) || additional.length > 8
      || additional.some((source) => !isPublicWebsiteUrl(source))))) return null;

  const record: OfficialOpportunity = {
    slug, name, kind, location, stage, eligibility, sourceUrl, checkedAt,
    ...(geographies?.length ? { applicantGeographies: [...new Set<string>(geographies.map((item: string) => item.trim()))] } : {}),
    cityTags: [...new Set<string>(cities.map((city: string) => city.trim()))],
    nicheTags: [...new Set<string>(niches)],
    additionalSourceUrls: (additional ?? []).map((url: string) => new URL(url).href),
    intake: {
      route: String(route), url: destination ?? "",
      status, window, deadlineDate, recheckBy,
    },
    delivery: {
      delegatedAutomation: "unknown", signatoryRequirement: "unknown",
      evidence: "Preparation and founder-led filing. Delegated submission and signatory terms require separate verification.",
    },
  };
  return { record, evidence: { programKey, cycleKey, reviewedAt: checkedAt, excerpt, sourceUrl } };
}
