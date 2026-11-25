import audit from "./official-inventory.json" with { type: "json" };

export const opportunityKinds = ["accelerator", "grant", "fellowship", "cloud_credits", "incubator", "venture_fund", "challenge", "competition", "directory", "other"] as const;
export const filingRoutes = ["web_portal", "web_form", "shared_web_form", "linked_form", "program_page", "account_portal", "call_portal", "call_guidelines", "partner_intake", "direct_outreach_or_referral", "unverified"] as const;

export const signatoryRequirements = {
  unknown: "Unverified",
  award_agreement_required: "Award agreement required",
  application_affidavit_required: "Application affidavit required",
} as const;

export type Availability = "open" | "closed" | "unknown";
type AuditRecord = (typeof audit.records)[number];
export type OfficialOpportunity = Omit<AuditRecord, "intake" | "valueHighlight" | "nicheTags"> & {
  firstPublishedAt?: string;
  stale?: boolean;
  cityTags?: string[];
  nicheTags?: string[];
  valueHighlight?: string;
  catalogVersion?: string;
  catalogSeed?: boolean;
  catalogProgramKey?: string;
  intake: Omit<AuditRecord["intake"], "status"> & { status: Availability; deadlineDate?: string };
};

export const officialOpportunities = audit.records.map((record) => ({ firstPublishedAt: audit.firstPublishedAt, ...record })) as OfficialOpportunity[];
export const inventoryDate = audit.calendarDate;

const identifiers: Record<string, { slug: string; workflowSlug: string }> = {
  techstars: { slug: "techstars", workflowSlug: "techstars-mumbai" },
  "y-combinator": { slug: "y-combinator", workflowSlug: "yc-w26" },
  "google-for-startups-india": { slug: "google-for-startups-accelerator", workflowSlug: "google-for-startups" },
  "peak-xv-surge": { slug: "surge", workflowSlug: "surge" },
  "entrepreneur-first-bangalore": { slug: "entrepreneurs-first", workflowSlug: "entrepreneur-first-india" },
  "sosv-hax": { slug: "hax", workflowSlug: "hax" },
  "sosv-indiebio": { slug: "indiebio", workflowSlug: "indiebio" },
};

export function opportunityIdentity(opportunity: OfficialOpportunity) {
  return identifiers[opportunity.slug] ?? { slug: opportunity.slug, workflowSlug: opportunity.slug };
}

export function findOfficialOpportunity(slug: string, catalog: readonly OfficialOpportunity[] = officialOpportunities) {
  return catalog.find((opportunity) => {
    const identity = opportunityIdentity(opportunity);
    return [opportunity.slug, identity.slug, identity.workflowSlug].includes(slug);
  }) ?? null;
}

export function getOpportunityAvailability(opportunity: OfficialOpportunity, now = Date.now()): Availability {
  if (opportunity.stale) return "unknown";
  const checkedAt = Date.parse(opportunity.checkedAt);
  if (!Number.isFinite(checkedAt) || now < checkedAt) return "unknown";
  if (opportunity.intake.status !== "open") return opportunity.intake.status;

  if (opportunity.intake.deadlineDate
    && now >= Date.parse(`${opportunity.intake.deadlineDate}T00:00:00+05:30`) + 86_400_000) return "closed";

  // Expire even rolling windows after 30 days. A recorded recheck date can shorten that period.
  const freshnessLimit = checkedAt + 30 * 24 * 60 * 60 * 1000;
  const recheckBy = opportunity.intake.recheckBy;
  const cutoff = recheckBy ? Math.min(freshnessLimit, Date.parse(recheckBy)) : freshnessLimit;
  return now < cutoff ? "open" : "unknown";
}

export function availabilityLabel(status: Availability) {
  return {
    open: "Accepting applications at last check",
    closed: "Recorded window closed",
    unknown: "Current window unverified",
  }[status];
}
