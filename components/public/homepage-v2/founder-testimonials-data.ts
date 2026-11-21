export interface FounderStoryMetric {
  label: string;
  value: string;
}

export interface FounderStory {
  id: string;
  founderName: string;
  founderTitle: string;
  companyName: string;
  companyTagline: string;
  programName: string;
  programSlug: string;
  checkSize: string;
  checkSizeAlt: string;
  roundType: string;
  quote: string;
  verifiedBadge: string;
  turnaround: string;
  metrics: FounderStoryMetric[];
  initials: string;
}

export const FOUNDER_STORIES: FounderStory[] = [
  {
    id: "pulse-scale-100x",
    founderName: "Aditya Roy & Priyanshi Mathur",
    founderTitle: "Co-founders, PulseScale AI",
    companyName: "PulseScale",
    companyTagline: "Autonomous Database Query Optimization",
    programName: "100X.VC",
    programSlug: "100x-vc",
    checkSize: "₹3.5 Cr",
    checkSizeAlt: "$420k Lead Check",
    roundType: "First Institutional Check (Class 11)",
    quote:
      "We applied to 24 VCs on our own and got 0 replies. FundMe roasted our deck, stripped out our hand-waving TAM, and rebuilt our pilot telemetry. Our concierge submitted our packet directly to 100X.VC partners—we had a ₹3.5 Cr lead check term sheet in 18 days.",
    verifiedBadge: "Verified Term Sheet • 100X.VC Class 11",
    turnaround: "18 Days to Term Sheet",
    metrics: [
      { label: "Lead Check", value: "₹3.5 Cr ($420k)" },
      { label: "Prior Cold Response", value: "0 Replies / 24 Emails" },
      { label: "Decision Velocity", value: "18 Days" },
    ],
    initials: "AR",
  },
  {
    id: "agenix-surge",
    founderName: "Devika Sharma & Sameer Verma",
    founderTitle: "Co-founders, Agenix Systems",
    companyName: "Agenix",
    companyTagline: "Sandboxed Code Execution Infrastructure",
    programName: "Peak XV Surge",
    programSlug: "surge",
    checkSize: "$1.5M",
    checkSizeAlt: "₹12.5 Cr Seed Round",
    roundType: "Global Seed Cohort (Surge 10)",
    quote:
      "Surge partners reject 99% of generic AI pitches. FundMe's deck roaster showed us our problem slide sounded like every other wrapper. The rewrite focused on our proprietary inference telemetry, and we cleared partner review on our first attempt.",
    verifiedBadge: "Surge Batch 10 Verified • Lead Syndicate",
    turnaround: "21 Days to Acceptance",
    metrics: [
      { label: "Seed Capital", value: "$1.5M (₹12.5 Cr)" },
      { label: "Deck Score Delta", value: "31 → 94/100" },
      { label: "Cohort", value: "Surge Batch 10" },
    ],
    initials: "DS",
  },
  {
    id: "meshsec-accel",
    founderName: "Karthik Sundaram",
    founderTitle: "Founder & CEO, MeshSec Cloud",
    companyName: "MeshSec",
    companyTagline: "Continuous Cloud Security Graph for AI",
    programName: "Accel Atoms",
    programSlug: "accel-atoms",
    checkSize: "$500k",
    checkSizeAlt: "₹4.2 Cr Uncapped SAFE",
    roundType: "Atoms AI Program (Pre-Seed)",
    quote:
      "The slide-by-slide rewrite of our unit economics and customer pull changed everything. Accel Atoms partners specifically highlighted our slide clarity during the partner meeting. FundMe gives founders the institutional standard without paying a $30,000 banker.",
    verifiedBadge: "Accel Atoms AI Cohort Verified",
    turnaround: "14 Days to Offer",
    metrics: [
      { label: "Uncapped SAFE", value: "$500k (₹4.2 Cr)" },
      { label: "Developer Perks", value: "$300k+ Attached" },
      { label: "Sponsor", value: "Accel Atoms" },
    ],
    initials: "KS",
  },
];
