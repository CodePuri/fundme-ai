export type StageId = "pre-seed" | "seed" | "grants";
export type SectorId = "ai-infra" | "b2b-saas" | "fintech" | "deeptech-hardware";

export interface SyndicateFund {
  id: string;
  name: string;
  slug?: string;
  badge: string;
  checkInr: string;
  checkUsd: string;
  stages: StageId[];
  sectors: SectorId[];
  portfolioCount: string;
  notablePortfolio: string[];
  partnerThesis: string;
  decisionSla: string;
  executionTrack: "Turnkey Pre-Flight Dossier" | "Direct Concierge Submission";
  criteriaFocus: string[];
  accentColor: string;
}

export interface PartnerCriterion {
  id: string;
  title: string;
  weight: number;
  description: string;
  metricBenchmark: string;
}

export const SYNDICATE_STAGES: { id: StageId; label: string; sub: string }[] = [
  { id: "pre-seed", label: "Pre-Seed", sub: "$100k – $500k" },
  { id: "seed", label: "Seed", sub: "$500k – $1.5M" },
  { id: "grants", label: "Non-Dilutive Grants", sub: "₹20L – ₹50L" },
];

export const SYNDICATE_SECTORS: { id: SectorId; label: string }[] = [
  { id: "ai-infra", label: "AI & Developer Infra" },
  { id: "b2b-saas", label: "B2B SaaS" },
  { id: "fintech", label: "FinTech" },
  { id: "deeptech-hardware", label: "DeepTech & Hardware" },
];

export const SYNDICATE_FUNDS: SyndicateFund[] = [
  {
    id: "surge",
    name: "Peak XV Surge",
    slug: "surge",
    badge: "Tier-1 Seed Cohort",
    checkInr: "₹8 Cr – ₹25 Cr",
    checkUsd: "$1M – $3M",
    stages: ["pre-seed", "seed"],
    sectors: ["ai-infra", "b2b-saas"],
    portfolioCount: "140+ portfolio companies",
    notablePortfolio: ["Attentive", "BiteSpeed", "Toplyne", "Plivo"],
    partnerThesis: "Technical founders building global products from day one with proprietary software or infrastructure wedges.",
    decisionSla: "3-4 weeks batch cycle",
    executionTrack: "Turnkey Pre-Flight Dossier",
    criteriaFocus: ["Technical Founder Grip", "Proprietary Wedge", "Global TAM"],
    accentColor: "#16A34A",
  },
  {
    id: "blume",
    name: "Blume Ventures",
    slug: "blume-ventures",
    badge: "Lead Seed VC",
    checkInr: "₹4 Cr – ₹12 Cr",
    checkUsd: "$500k – $1.5M",
    stages: ["seed"],
    sectors: ["b2b-saas", "deeptech-hardware", "fintech"],
    portfolioCount: "100+ active portfolio",
    notablePortfolio: ["GreyOrange", "Exotel", "Carbon Clean", "Purplle"],
    partnerThesis: "Disciplined unit economics with a defensible domestic moat or high-IP export engineering into North America.",
    decisionSla: "2-3 weeks partner memo track",
    executionTrack: "Direct Concierge Submission",
    criteriaFocus: ["Unit Economics & Margin", "Customer Telemetry", "Clean Governance"],
    accentColor: "#2563EB",
  },
  {
    id: "100x",
    name: "100X.VC",
    slug: "100x-vc",
    badge: "First Institutional Check",
    checkInr: "₹1.25 Cr",
    checkUsd: "$150k iSAFE",
    stages: ["pre-seed"],
    sectors: ["ai-infra", "b2b-saas", "fintech", "deeptech-hardware"],
    portfolioCount: "150+ Class Founders",
    notablePortfolio: ["Knorish", "Vitrak", "Finvu", "Pelleve"],
    partnerThesis: "First-check institutional backing for founders with speed of execution, clear market insight, and clean cap tables.",
    decisionSla: "14-day rapid term sheet",
    executionTrack: "Direct Concierge Submission",
    criteriaFocus: ["Shipping Velocity", "Proprietary Wedge", "Clean Cap Table"],
    accentColor: "#EA580C",
  },
  {
    id: "accel-atoms",
    name: "Accel Atoms",
    slug: "accel-atoms",
    badge: "AI & Emerging Tech Program",
    checkInr: "₹4.2 Cr",
    checkUsd: "$500k uncapped SAFE",
    stages: ["pre-seed"],
    sectors: ["ai-infra", "b2b-saas"],
    portfolioCount: "30+ Atoms founders",
    notablePortfolio: ["Spendflo", "Material Depot", "Brick&Bolt"],
    partnerThesis: "Pre-seed founders building specialized AI agents, developer tooling, or automated enterprise workflow systems.",
    decisionSla: "Rolling 21-day review",
    executionTrack: "Turnkey Pre-Flight Dossier",
    criteriaFocus: ["Technical Founder Depth", "Developer Wedge", "TAM Beachhead"],
    accentColor: "#7C3AED",
  },
  {
    id: "speciale",
    name: "Speciale Invest",
    slug: "speciale-invest",
    badge: "DeepTech Lead",
    checkInr: "₹2 Cr – ₹6 Cr",
    checkUsd: "$250k – $750k",
    stages: ["pre-seed", "seed"],
    sectors: ["deeptech-hardware", "ai-infra"],
    portfolioCount: "40+ science & hardware cos",
    notablePortfolio: ["Agnikul Cosmos", "GalaxEye", "Uravu Labs", "Aventura"],
    partnerThesis: "Defensible patents, deep science breakthroughs, proprietary physical architectures, and disciplined capital expenditure.",
    decisionSla: "3-4 weeks technical diligence",
    executionTrack: "Turnkey Pre-Flight Dossier",
    criteriaFocus: ["Patent Defensibility", "Technical Depth", "Capital Discipline"],
    accentColor: "#0F766E",
  },
  {
    id: "sisfs",
    name: "Startup India Seed Fund (SISFS)",
    slug: "startup-india-seed-fund",
    badge: "Statutory DPIIT Grant",
    checkInr: "₹20L Grant / ₹50L Debt",
    checkUsd: "$25k – $60k Non-Dilutive",
    stages: ["grants"],
    sectors: ["ai-infra", "b2b-saas", "fintech", "deeptech-hardware"],
    portfolioCount: "1,200+ incubated startups",
    notablePortfolio: ["IIT Madras Incubator", "SINE IIT Bombay", "C-CAMP"],
    partnerThesis: "Proof of Concept validation, prototyping, testing/certification, and patent filing with 0% equity dilution for DPIIT startups.",
    decisionSla: "30-45 day incubator cycle",
    executionTrack: "Direct Concierge Submission",
    criteriaFocus: ["Prototype Feasibility", "Allowable R&D Budget", "Statutory Compliance"],
    accentColor: "#D97706",
  },
];

export const PARTNER_CRITERIA: PartnerCriterion[] = [
  {
    id: "founder-velocity",
    title: "1. Technical Founder Grip & Shipping Velocity",
    weight: 20,
    description: "Founders write the primary codebase or build the core model. Sub-30 day build-ship iteration cycles.",
    metricBenchmark: "Daily commit cadence, direct customer feedback loops",
  },
  {
    id: "proprietary-wedge",
    title: "2. Proprietary Wedge & Defensibility",
    weight: 20,
    description: "Proprietary telemetry data, specialized domain integration, or patent-pending defensibility that prevents fast copiers.",
    metricBenchmark: "Data moat or technical switching cost established",
  },
  {
    id: "traction-pull",
    title: "3. Customer Pull & Pilot Telemetry",
    weight: 15,
    description: "Verifiable production pilot deployments, active developer API calls, or signed commercial LOIs.",
    metricBenchmark: "Minimum 2-3 production pilots or active daily usage",
  },
  {
    id: "capital-efficiency",
    title: "4. Capital Efficiency & Gross Margin",
    weight: 15,
    description: "High gross margins (>75% for software) and disciplined burn multiple (<1.3x net burn to net new ARR).",
    metricBenchmark: "18+ months runway runway discipline on seed round",
  },
  {
    id: "market-expansion",
    title: "5. Serviceable Beachhead & Global TAM",
    weight: 15,
    description: "Initial urgent beachhead market > $150M expanding into a > $2.5B global category opportunity.",
    metricBenchmark: "High customer willingness to pay for urgent problem",
  },
  {
    id: "clean-governance",
    title: "6. Clean Governance & IP Assignment",
    weight: 15,
    description: "100% intellectual property assigned to company; clean 4-year vesting; unencumbered cap table.",
    metricBenchmark: "DPIIT or Delaware C-Corp incorporation in good standing",
  },
];
