import { officialOpportunities, opportunityIdentity, type OfficialOpportunity } from "../opportunities/inventory.ts";
import { canPrepareOpportunity } from "../opportunities/matching.ts";
import { sectors, type ConfirmedStartup } from "../opportunities/profile.ts";
import type { EmailPreferences } from "./preferences.ts";

const dayMs = 86_400_000;
export type UpdateKind = "new_opportunity" | "deadline" | "newsletter";
export type DigestOpportunity = { slug: string; name: string; deadline?: string; window: string; sourceUrl: string; isNew: boolean };

export function emailSchedule(now: number) {
  const day = new Date(now).toISOString().slice(0, 10);
  const midnight = Date.parse(day);
  const dayOfWeek = new Date(midnight).getUTCDay();
  return { day, week: new Date(midnight - ((dayOfWeek + 6) % 7) * dayMs).toISOString().slice(0, 10) };
}

export function digestOpportunities(
  preferences: EmailPreferences,
  profile: ConfirmedStartup | null,
  now = Date.now(),
  catalog: readonly OfficialOpportunity[] = officialOpportunities,
) {
  const city = preferences.city.toLocaleLowerCase("en-IN");
  const cityTerms = /^(bengaluru|bangalore)$/.test(city) ? ["bengaluru", "bangalore"] : [city];
  const today = Date.parse(emailSchedule(now).day);
  const niche = preferences.niche || profile?.sector;
  const results: DigestOpportunity[] = [];
  for (const opportunity of catalog) {
    if (!canPrepareOpportunity(opportunity, profile, now)) continue;
    const location = opportunity.location.toLocaleLowerCase("en-IN");
    if (city && !cityTerms.some((term) => location.includes(term)) && !/global|worldwide|remote/.test(location)) continue;
    if ((opportunity.slug === "sosv-hax" && niche !== "hard_tech")
      || (opportunity.slug === "sosv-indiebio" && niche !== "life_sciences")) continue;
    const deadline = opportunity.intake.deadlineDate;
    const due = deadline ? Date.parse(deadline) - today : NaN;
    const age = now - Date.parse(opportunity.firstPublishedAt ?? "");
    results.push({
      slug: opportunityIdentity(opportunity).slug,
      name: opportunity.name,
      deadline: due >= 0 && due <= preferences.deadlineDays * dayMs ? deadline : undefined,
      window: opportunity.intake.window,
      sourceUrl: opportunity.sourceUrl,
      isNew: age >= 0 && age <= 7 * dayMs,
    });
  }
  return results.sort((a, b) => (a.deadline ?? "z").localeCompare(b.deadline ?? "z") || a.name.localeCompare(b.name));
}

export function digestTitle(preferences: EmailPreferences) {
  const niche = sectors[preferences.niche as keyof typeof sectors];
  return ["FundMe opportunity digest", preferences.city, niche].filter(Boolean).join(" · ");
}

export function updateJobs(
  preferences: EmailPreferences,
  opportunities: DigestOpportunity[],
  week: string,
) {
  const jobs: { kind: UpdateKind; key: string }[] = [];
  if (preferences.alerts) {
    for (const item of opportunities) {
      if (item.deadline) jobs.push({ kind: "deadline", key: `${item.slug}:${item.deadline}` });
      else if (item.isNew) jobs.push({ kind: "new_opportunity", key: item.slug });
    }
  }
  if (preferences.newsletter && opportunities.length) jobs.push({ kind: "newsletter", key: week });
  return jobs;
}
