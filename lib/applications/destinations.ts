import { findOfficialOpportunity, getOpportunityAvailability, officialOpportunities, opportunityIdentity, type OfficialOpportunity } from "../opportunities/inventory.ts";

export type ApplicationDestination = {
  slug: string;
  name: string;
  workflowSlug: string;
  url: string;
  warning: string;
  catalogVersion?: string;
};

function activeDestination(opportunity: OfficialOpportunity, now: number): ApplicationDestination | null {
  if (getOpportunityAvailability(opportunity, now) !== "open" || !opportunity.intake.url) return null;

  const intake = !opportunity.catalogVersion && (opportunity.slug === "sosv-hax" || opportunity.slug === "sosv-indiebio")
    ? "https://sosv.com/apply/sosv/"
    : opportunity.intake.url;
  const url = URL.parse(intake);
  if (!url || url.protocol !== "https:" || url.username || url.password) return null;

  return {
    ...opportunityIdentity(opportunity),
    name: opportunity.name,
    url: url.href,
    ...(opportunity.catalogVersion ? { catalogVersion: opportunity.catalogVersion } : {}),
    warning: "Recheck the official intake and eligibility terms before you submit.",
  };
}

export function getApplicationDestination(workflowSlug: string, now = Date.now(), catalog: readonly OfficialOpportunity[] = officialOpportunities): ApplicationDestination | null {
  const opportunity = findOfficialOpportunity(workflowSlug, catalog);
  return opportunity ? activeDestination(opportunity, now) : null;
}

export function getApplicationDestinationForOpportunity(opportunitySlug: string, now = Date.now(), catalog: readonly OfficialOpportunity[] = officialOpportunities): ApplicationDestination | null {
  const opportunity = findOfficialOpportunity(opportunitySlug, catalog);
  return opportunity && opportunityIdentity(opportunity).slug === opportunitySlug ? activeDestination(opportunity, now) : null;
}
