import { getOpportunityAvailability, opportunityIdentity, type OfficialOpportunity } from "./inventory.ts";
import { sectors } from "./profile.ts";

export function matchesOpportunityPreferences(opportunity: OfficialOpportunity, city: string, niche?: string) {
  const requestedCity = city.trim().toLowerCase();
  const cityTerms = /^(bengaluru|bangalore)$/.test(requestedCity) ? ["bengaluru", "bangalore"] : [requestedCity];
  if (requestedCity) {
    const locations = opportunity.cityTags?.length ? opportunity.cityTags.map((entry) => entry.toLowerCase()) : null;
    const location = opportunity.location.toLowerCase();
    const matchesCity = cityTerms.some((term) => locations ? locations.includes(term) : location.includes(term));
    if (!matchesCity && (locations || !/global|worldwide|remote/.test(location))) return false;
  }

  if (!niche) return true;
  if (opportunity.nicheTags?.length) return opportunity.nicheTags.includes(niche);
  if (opportunity.slug === "sosv-hax") return niche === "hard_tech";
  if (opportunity.slug === "sosv-indiebio") return niche === "life_sciences";
  return true;
}

export function calendarOpportunities(catalog: readonly OfficialOpportunity[], city: string, niche: string, now = Date.now()) {
  return catalog.flatMap((opportunity) => {
    const { deadlineDate, window, url } = opportunity.intake;
    if (!deadlineDate || getOpportunityAvailability(opportunity, now) !== "open") return [];
    if (!matchesOpportunityPreferences(opportunity, city, niche)) return [];
    if (niche && !opportunity.nicheTags?.length) {
      const label = sectors[niche as keyof typeof sectors];
      const terms = [opportunity.stage, opportunity.eligibility, opportunity.name].join(" ").toLowerCase();
      if (!label || !terms.includes(label.toLowerCase())) return [];
    }
    return [{
      slug: opportunityIdentity(opportunity).slug, name: opportunity.name,
      deadline: deadlineDate, sourceUrl: opportunity.sourceUrl, window, url,
    }];
  }).sort((a, b) => a.deadline.localeCompare(b.deadline) || a.name.localeCompare(b.name));
}
