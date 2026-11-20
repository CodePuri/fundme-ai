export interface ComparisonTier {
  id: string;
  name: string;
  badge?: string;
  price: string;
  cadence: string;
  destinations: string;
  executionMode: string;
  proofType: string;
  guarantee: string;
  freeTier: string;
  isFeatured?: boolean;
}

export const COMPARISON_TIERS: ComparisonTier[] = [
  {
    id: "vcboom",
    name: "VC Boom",
    price: "$297 – $697 (~₹25,000 – ₹58,000)",
    cadence: "One-off cold campaign",
    destinations: "Generic VC investor email list only",
    executionMode: "Founder sends manual cold emails",
    proofType: "No portal proof (self-sent outbound)",
    guarantee: "7-day subjective review",
    freeTier: "Free deck score only (no filings)",
  },
  {
    id: "submitator",
    name: "Submitator",
    price: "$29 – $99 (~₹2,500 – ₹8,500)",
    cadence: "Directory blast",
    destinations: "Startup directories only",
    executionMode: "Generic automated form scripts (spam risk)",
    proofType: "Directory link list dashboard",
    guarantee: "None (no refunds after run)",
    freeTier: "No free filings",
  },
  {
    id: "fundme",
    name: "FundMe Launch Pack",
    badge: "Best Value • 15x ROI",
    price: "₹3,000 one-time (~$35)",
    cadence: "15 Submissions (Non-expiring credits)",
    destinations: "Directories + Accelerators + Seed VCs + Grants (4 Pillars)",
    executionMode: "Tailored packet + verified concierge submission",
    proofType: "Direct portal receipt, confirmation screenshot & docket ID",
    guarantee: "100% Money-Back Guarantee on Unsubmitted Entries",
    freeTier: "1st complete filing tracked 100% free",
    isFeatured: true,
  },
];
