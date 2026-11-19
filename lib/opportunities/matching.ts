import { getOpportunityAvailability, type OfficialOpportunity } from "./inventory.ts";
import { cleanFounderText, sectors, stages, type ConfirmedStartup } from "./profile.ts";

export type OpportunityFit = {
  status: "potential_fit" | "review_required" | "mismatch" | "confirm_profile";
  explanation: string;
};

export const fitLabels: Record<OpportunityFit["status"], string> = {
  potential_fit: "Potential fit",
  review_required: "More eligibility checks needed",
  mismatch: "Profile mismatch",
  confirm_profile: "Confirm your startup profile",
};

export function assessOpportunity(opportunity: OfficialOpportunity, profile: ConfirmedStartup | null): OpportunityFit {
  if (!profile) return { status: "confirm_profile", explanation: "Confirm your startup’s country, stage and sector to get a fit explanation." };

  const inIndia = ["india", "in", "bharat", "republic of india"].includes(profile.country.toLowerCase());
  // Reviewed edits can change terms that the checked-in seed rules describe.
  const seedSlug = opportunity.catalogVersion && !opportunity.catalogSeed ? null : opportunity.slug;
  switch (seedSlug) {
    case "y-combinator":
      return { status: "potential_fit", explanation: `YC accepts applications worldwide, including from ${profile.country}. Check the in-person and full-time participation terms.` };
    case "peak-xv-surge":
      return profile.stage === "scaling"
        ? { status: "review_required", explanation: "Surge describes an early-stage focus. Check whether your current scaling stage fits its thesis." }
        : { status: "potential_fit", explanation: `${stages[profile.stage]} aligns with Surge’s early-stage focus. Check the thesis for your market and prepare a deck or demo.` };
    case "entrepreneur-first-bangalore":
      return {
        status: "review_required",
        explanation: "EF Bangalore assesses individual founders. Check your own location and ability to participate in person and full-time.",
      };
    case "sosv-hax":
    case "sosv-indiebio": {
      const desiredSector = opportunity.slug === "sosv-hax" ? "hard_tech" : "life_sciences";
      return profile.sector === desiredSector && (profile.stage === "idea" || profile.stage === "prototype")
        ? { status: "potential_fit", explanation: `${sectors[profile.sector]} and ${stages[profile.stage].toLowerCase()} align with this pre-seed track. Check the team, incorporation and on-site requirements.` }
        : { status: "review_required", explanation: `Your profile lists ${sectors[profile.sector]} at ${stages[profile.stage].toLowerCase()}. Review the track’s science, stage and participation requirements.` };
    }
    case "antler-india":
      return inIndia && (profile.stage === "idea" || profile.stage === "prototype")
        ? { status: "potential_fit", explanation: "Antler India works with founders at the earliest stages. Check the requirements for the current India residency or direct investment route." }
        : { status: "review_required", explanation: "Antler India describes an early-stage focus. Check the relevant India route for your location and stage." };
    case "meity-tide-iiith":
      return { status: "review_required", explanation: "IIITH publishes different EIR and startup tracks. Compare your stage with company formation, graduate-founder, research and lab-support terms for the relevant track." };
    case "birac-big":
      return { status: "review_required", explanation: profile.sector === "life_sciences"
        ? "Your life-sciences focus aligns with the published biotech scope. Check incorporation, ownership, project lead and lab access requirements."
        : "The published scheme focuses on biotech commercialization. Check the project’s biotech scope and applicant requirements." };
    case "startuptn-gi-challenge":
      return { status: "review_required", explanation: "Check how your startup addresses one of the published GI ecosystem problems and which applicant category you qualify for." };
    case "google-for-startups-india":
      return { status: "review_required", explanation: `Your startup is based in ${profile.country}. Confirm legal headquarters, AI-first focus and current cohort requirements.` };
    case "startup-india-seed-fund":
    case "idex-open-challenge":
    case "karnataka-elevate-nxt":
      return { status: "review_required", explanation: `Your startup is based in ${profile.country}. Check the scheme’s requirements for the legal entity or applicant and any applicable recognition, ownership or location conditions.` };
    default:
      return {
        status: "review_required",
        explanation: `Your confirmed profile describes ${sectors[profile.sector].toLowerCase()} at ${stages[profile.stage].toLowerCase()} in ${profile.country}. Compare it with the published requirements below.`,
      };
  }
}

export function canPrepareOpportunity(opportunity: OfficialOpportunity, profile: ConfirmedStartup | null, now = Date.now()) {
  return profile !== null && getOpportunityAvailability(opportunity, now) === "open"
    && assessOpportunity(opportunity, profile).status !== "mismatch";
}

const additionalPrompts: Record<string, string[]> = {
  "y-combinator": ["Founder commitment and availability for the in-person batch", "Demo link and current product progress"],
  "peak-xv-surge": ["Pitch deck or demo link", "Market and evidence of demand", "Founder contact details for the official form"],
  "entrepreneur-first-bangalore": ["Individual founder background and work you have built", "Availability for the Bangalore program and San Francisco phase"],
  "sosv-hax": ["Hard-tech prototype and technical risks", "Manufacturing milestones and on-site availability"],
  "sosv-indiebio": ["Life-science development stage and validation evidence", "Lab milestones and on-site availability"],
  "idex-open-challenge": ["Official problem selected", "Applicant route and Indian eligibility documentation"],
  "startuptn-gi-challenge": ["Selected GI ecosystem problem statement", "Applicant category and relevant field evidence"],
  "karnataka-elevate-nxt": ["Deep-tech evidence and eligible entity details", "Revenue and prior ELEVATE grant history"],
};

export type AssessmentEvidence = {
  description?: string;
  traction?: string;
  founderFit?: string;
  differentiation?: string;
  fundingOutcome?: string;
};

export type PacketPreparation = { body: string; review: string[] };

export function preparePacket(
  opportunity: OfficialOpportunity,
  profile: ConfirmedStartup,
  assessment: AssessmentEvidence,
): PacketPreparation {
  const reviews = [...(additionalPrompts[opportunity.slug] ?? ["Explain how you meet the official program criteria"])];
  const confirmed = [
    `Startup: ${profile.name}`,
    `Based in: ${profile.country}`,
    `Stage: ${stages[profile.stage]}`,
    `Sector: ${sectors[profile.sector]}`,
    `Description: ${profile.description}`,
  ];
  const assessmentDescription = cleanFounderText(assessment.description, 1500);
  const answers = [
    ["Startup context", assessmentDescription === profile.description ? undefined : assessmentDescription],
    ["Traction", assessment.traction],
    ["Founder experience", assessment.founderFit],
    ["Differentiation", assessment.differentiation],
    ["Funding goals and use of funds", assessment.fundingOutcome],
  ] as const;
  const excerpts = [];
  for (const [label, value] of answers) {
    const text = cleanFounderText(value, 1500);
    if (text) excerpts.push(`${label}: ${text}`);
    else if (label !== "Startup context") reviews.push(label);
  }

  return {
    body: [`Application draft for ${opportunity.name}`, "Founder-confirmed startup profile", confirmed.join("\n"),
      ...(excerpts.length ? ["Founder’s saved assessment answers — review for accuracy", excerpts.join("\n\n")] : []),
    ].join("\n\n"),
    review: reviews,
  };
}
