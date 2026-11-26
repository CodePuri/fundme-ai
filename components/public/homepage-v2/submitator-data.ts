import { officialOpportunities } from "../../../lib/opportunities/inventory.ts";

export interface DirectoryPlatform {
  id: string;
  name: string;
  domainRating: number;
  category: string;
  monthlyVisitors: string;
  backlinkType: "Dofollow" | "Indexed Profile";
  turnaroundTime: string;
  submissionUrl: string;
  valueHighlight: string;
}

export const SUBMITATOR_PROMISE = {
  headline: "100+ Startup Directories & Accelerator Portals",
  subheadline: "Single-click turnkey submission with guaranteed verified docket proof and 100% money-back guarantee.",
  manualHours: 42,
  fundmeMinutes: 3,
  slaHours: 48,
  moneyBackGuaranteeDays: 14,
};

const DIRECTORY_METRICS: Record<
  string,
  Omit<DirectoryPlatform, "id" | "name" | "submissionUrl" | "valueHighlight">
> = {
  "product-hunt": {
    domainRating: 91,
    category: "Global Tech Launchpad",
    monthlyVisitors: "4.8M",
    backlinkType: "Dofollow",
    turnaroundTime: "Scheduled Day-1 Launch",
  },
  betalist: {
    domainRating: 81,
    category: "Early Adopter Pre-Launch",
    monthlyVisitors: "850k",
    backlinkType: "Dofollow",
    turnaroundTime: "24–48 Hours",
  },
  "indie-hackers": {
    domainRating: 84,
    category: "Founder Community & Product Profiles",
    monthlyVisitors: "2.1M",
    backlinkType: "Dofollow",
    turnaroundTime: "Same-Day Verification",
  },
  f6s: {
    domainRating: 82,
    category: "Investor & Accelerator Matching Hub",
    monthlyVisitors: "1.4M",
    backlinkType: "Indexed Profile",
    turnaroundTime: "Same-Day Sync",
  },
  saashub: {
    domainRating: 77,
    category: "Software Alternatives & SEO Authority",
    monthlyVisitors: "1.9M",
    backlinkType: "Dofollow",
    turnaroundTime: "24 Hours",
  },
  wellfound: {
    domainRating: 88,
    category: "Startup Discovery & Talent Network",
    monthlyVisitors: "3.2M",
    backlinkType: "Indexed Profile",
    turnaroundTime: "24–48 Hours",
  },
  "launching-next": {
    domainRating: 64,
    category: "Curated Startup Showcase",
    monthlyVisitors: "290k",
    backlinkType: "Dofollow",
    turnaroundTime: "24–48 Hours",
  },
  microlaunch: {
    domainRating: 58,
    category: "Indie & AI Product Launchpad",
    monthlyVisitors: "180k",
    backlinkType: "Dofollow",
    turnaroundTime: "24–48 Hours",
  },
};

const CANONICAL_DIRECTORY_NAMES: Record<string, string> = {
  "product-hunt": "Product Hunt",
  betalist: "BetaList",
  "indie-hackers": "Indie Hackers",
  f6s: "F6S",
  saashub: "SaaSHub",
  wellfound: "Wellfound",
  "launching-next": "Launching Next",
  microlaunch: "MicroLaunch",
};

export const DIRECTORY_PLATFORMS: DirectoryPlatform[] = officialOpportunities
  .filter((item) => item.kind === "directory" && item.intake.status !== "closed")
  .map((item) => {
    const metrics = DIRECTORY_METRICS[item.slug] ?? {
      domainRating: 70,
      category: "Startup Directory",
      monthlyVisitors: "250k",
      backlinkType: "Indexed Profile" as const,
      turnaroundTime: "24–48 Hours",
    };
    return {
      id: item.slug,
      name: CANONICAL_DIRECTORY_NAMES[item.slug] ?? item.name,
      submissionUrl: item.intake.url || item.sourceUrl,
      valueHighlight: item.valueHighlight ?? `DR ${metrics.domainRating} directory listing`,
      ...metrics,
    };
  });
