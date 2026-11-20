export interface ComparisonTier {
  id: string;
  name: string;
  badge?: string;
  price: string;
  priceInr?: string;
  priceUsd?: string;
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
    priceInr: "₹25,500 – ₹58,000 ($297 – $697)",
    priceUsd: "$297 – $697 (~₹25,500 – ₹58,000)",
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
    priceInr: "₹2,500 – ₹8,500 ($29 – $99)",
    priceUsd: "$29 – $99 (~₹2,500 – ₹8,500)",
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
    priceInr: "₹3,000 one-time",
    priceUsd: "$35 one-time",
    cadence: "15 Submissions (Non-expiring credits)",
    destinations: "Directories + Accelerators + Seed VCs + Grants (4 Pillars)",
    executionMode: "Tailored packet + verified concierge submission",
    proofType: "Direct portal receipt, confirmation screenshot & docket ID",
    guarantee: "100% Money-Back Guarantee on Unsubmitted Entries",
    freeTier: "1st complete filing tracked 100% free",
    isFeatured: true,
  },
];

export const MANUAL_DIY_BENCHMARK = {
  id: "manual",
  name: "Manual Founder DIY",
  priceInr: "80+ Hours (est. ₹2,00,000+ founder time)",
  priceUsd: "80+ Hours (est. $2,400+ founder time)",
  cadence: "Manual copy-paste sprint",
  destinations: "Fragmented (founder must research and write)",
  executionMode: "Manual effort (founder writes every portal from scratch)",
  proofType: "Inbox spam & portal bookmarks",
  guarantee: "None (wasted founder hours)",
  freeTier: "Costs your runway",
};

export function getTierPrice(tier: ComparisonTier, currency: "inr" | "usd"): string {
  if (currency === "usd" && tier.priceUsd) return tier.priceUsd;
  if (currency === "inr" && tier.priceInr) return tier.priceInr;
  return tier.price;
}

export interface ArbitragePreset {
  count: number;
  label: string;
  description: string;
}

export const ARBITRAGE_PRESETS: ArbitragePreset[] = [
  { count: 5, label: "5 Filings", description: "Quick Test Sprint" },
  { count: 15, label: "15 Filings (Recommended)", description: "Standard Launch Pack" },
  { count: 30, label: "30 Filings", description: "Aggressive Multi-Round Blitz" },
];
