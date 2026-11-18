import { findOfficialOpportunity, getOpportunityAvailability, opportunityIdentity, type OfficialOpportunity } from "../opportunities/inventory.ts";

export type ApplicationDestination = {
  slug: string;
  name: string;
  workflowSlug: string;
  url: string;
  warning: string;
};

function activeDestination(opportunity: OfficialOpportunity, now: number): ApplicationDestination | null {
  if (getOpportunityAvailability(opportunity, now) !== "open" || !opportunity.intake.url) return null;

  const intake = opportunity.slug === "sosv-hax" || opportunity.slug === "sosv-indiebio"
    ? "https://sosv.com/apply/sosv/"
    : opportunity.intake.url;
  const url = URL.parse(intake);
  if (!url || url.protocol !== "https:" || url.username || url.password) return null;

  return {
    ...opportunityIdentity(opportunity),
    name: opportunity.name,
    url: url.href,
    warning: "Recheck the official intake and eligibility terms before you submit.",
  };
}

export function getApplicationDestination(workflowSlug: string, now = Date.now()): ApplicationDestination | null {
  const opportunity = findOfficialOpportunity(workflowSlug);
  return opportunity ? activeDestination(opportunity, now) : null;
}

export function getApplicationDestinationForOpportunity(opportunitySlug: string, now = Date.now()): ApplicationDestination | null {
  const opportunity = findOfficialOpportunity(opportunitySlug);
  return opportunity && opportunityIdentity(opportunity).slug === opportunitySlug ? activeDestination(opportunity, now) : null;
}
