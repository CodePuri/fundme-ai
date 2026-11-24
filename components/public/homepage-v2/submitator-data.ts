export interface DirectoryPlatform {
  id: string;
  name: string;
  domainRating: number;
  category: string;
  monthlyVisitors: string;
  backlinkType: "Dofollow" | "Indexed Profile";
  turnaroundTime: string;
}

export const SUBMITATOR_PROMISE = {
  headline: "100+ Startup Directories & Accelerator Portals",
  subheadline: "Single-click turnkey submission with guaranteed verified docket proof and 100% money-back guarantee.",
  manualHours: 42,
  fundmeMinutes: 3,
  slaHours: 48,
  moneyBackGuaranteeDays: 14,
};

export const DIRECTORY_PLATFORMS: DirectoryPlatform[] = [
  {
    id: "product-hunt",
    name: "Product Hunt",
    domainRating: 91,
    category: "Global Tech Launchpad",
    monthlyVisitors: "4.8M",
    backlinkType: "Dofollow",
    turnaroundTime: "Scheduled Day-1 Launch",
  },
  {
    id: "betalist",
    name: "BetaList",
    domainRating: 81,
    category: "Early Adopter Pre-Launch",
    monthlyVisitors: "850k",
    backlinkType: "Dofollow",
    turnaroundTime: "24–48 Hours",
  },
  {
    id: "indie-hackers",
    name: "Indie Hackers",
    domainRating: 84,
    category: "Founder Community & Product Profiles",
    monthlyVisitors: "2.1M",
    backlinkType: "Dofollow",
    turnaroundTime: "Instant Verification",
  },
  {
    id: "f6s",
    name: "F6S Global",
    domainRating: 82,
    category: "Investor & Accelerator Matching Hub",
    monthlyVisitors: "1.4M",
    backlinkType: "Indexed Profile",
    turnaroundTime: "Same-Day Sync",
  },
  {
    id: "eu-startups",
    name: "EU-Startups Directory",
    domainRating: 76,
    category: "European Venture Directory",
    monthlyVisitors: "620k",
    backlinkType: "Dofollow",
    turnaroundTime: "48 Hours",
  },
  {
    id: "saashub",
    name: "SaaSHub",
    domainRating: 77,
    category: "Software Alternatives & SEO Authority",
    monthlyVisitors: "1.9M",
    backlinkType: "Dofollow",
    turnaroundTime: "24 Hours",
  },
];
