export interface EvaluationDimension {
  id: string;
  name: string;
  weight: number;
  score: number;
  benchmark: string;
  verdict: "Strong" | "Ready" | "Attention";
  detail: string;
}

export const DIMENSIONS: EvaluationDimension[] = [
  {
    id: "team",
    name: "Team Credibility",
    weight: 20,
    score: 92,
    benchmark: "Top 5% in Peer Batch",
    verdict: "Strong",
    detail: "Technical founder depth and clear founder-market velocity demonstrated.",
  },
  {
    id: "market",
    name: "Market Size",
    weight: 15,
    score: 85,
    benchmark: "Expansion TAM > $2.5B",
    verdict: "Ready",
    detail: "High-margin addressable beachhead with clear adjacent category upside.",
  },
  {
    id: "wedge",
    name: "Wedge & Velocity",
    weight: 15,
    score: 88,
    benchmark: "Sub-30 Day Iteration",
    verdict: "Strong",
    detail: "Rapid shipping cadence, repeatable distribution wedge in place.",
  },
  {
    id: "economics",
    name: "Unit Economics",
    weight: 15,
    score: 72,
    benchmark: "LTV/CAC > 3.2x Target",
    verdict: "Attention",
    detail: "Early gross margins strong; customer payback runway needs explicit verification.",
  },
  {
    id: "timing",
    name: "Timing & Why Now",
    weight: 10,
    score: 90,
    benchmark: "Tailwind Validated",
    verdict: "Strong",
    detail: "Capitalizes directly on API automation shift and cross-border expansion.",
  },
  {
    id: "defensibility",
    name: "Defensibility",
    weight: 10,
    score: 80,
    benchmark: "Data Moat Emerging",
    verdict: "Ready",
    detail: "Proprietary catalog feedback loops create compounding switching barrier.",
  },
  {
    id: "narrative",
    name: "Narrative Clarity",
    weight: 15,
    score: 84,
    benchmark: "30-Sec Executive Grip",
    verdict: "Ready",
    detail: "Core problem-solution is crisp; streamline technical slide 4 for partner pitch.",
  },
];

export interface PitchDeckSlide {
  id: number;
  title: string;
  category: string;
  headline: string;
  keyMetric: string;
  metricLabel: string;
  snippet: string;
  investorSignal: "High" | "Exceptional" | "Validated";
}

export const PITCH_DECK_SLIDES: PitchDeckSlide[] = [
  {
    id: 1,
    title: "1. Executive Summary",
    category: "Thesis",
    headline: "AI-Powered Venture Capital Application Concierge",
    keyMetric: "15 Target Portals",
    metricLabel: "Filing Coverage",
    snippet: "Replacing 80+ hours of repetitive manual data entry with guaranteed, audited investor filings.",
    investorSignal: "Validated",
  },
  {
    id: 2,
    title: "2. The Agony & Market Pain",
    category: "Problem",
    headline: "Founders Waste 2.5 Weeks Copy-Pasting Across Siloed VCs",
    keyMetric: "78% Dropoff",
    metricLabel: "Before Completion",
    snippet: "Each accelerator and VC uses disparate portals (Airtable, Typeform, internal ERPs) with bespoke essay prompts.",
    investorSignal: "High",
  },
  {
    id: 3,
    title: "3. Traction & Moat",
    category: "Traction",
    headline: "₹4.8M Run-Rate • 142 Active Batches • 98.4% Acceptance Delivery",
    keyMetric: "₹4.8M ARR",
    metricLabel: "Q3 2026 Run Rate",
    snippet: "142 Indian founders submitted to YC, Techstars, Surge, and BIRAC with verified submission receipts.",
    investorSignal: "Exceptional",
  },
  {
    id: 4,
    title: "4. Total Addressable Market",
    category: "TAM",
    headline: "128,000 Early-Stage Startups Across India & Southeast Asia",
    keyMetric: "$1.4B TAM",
    metricLabel: "Application Ecosystem",
    snippet: "Expanding from seed directories to non-dilutive government grants and global accelerator syndicates.",
    investorSignal: "High",
  },
  {
    id: 5,
    title: "5. The Capital Ask",
    category: "Financing",
    headline: "Raising ₹2.5 Cr Pre-Seed to Scale Autonomous Concierge Engine",
    keyMetric: "₹2.5 Cr",
    metricLabel: "Pre-Seed Round",
    snippet: "60% allocated to enterprise-grade crawler automation, 25% partner distribution, 15% concierge ops.",
    investorSignal: "Exceptional",
  },
];

export interface StagePreset {
  id: string;
  label: string;
  targetRaise: string;
  baseScore: number;
  strengths: string[];
}

export const STAGE_PRESETS: StagePreset[] = [
  {
    id: "pre-seed",
    label: "Pre-Seed (₹50L - ₹2 Cr)",
    targetRaise: "₹1.5 Cr",
    baseScore: 84,
    strengths: ["Founder Pedigree", "Problem Urgency", "Market Velocity"],
  },
  {
    id: "seed",
    label: "Seed ($500K - $1.5M)",
    targetRaise: "$1.0M",
    baseScore: 91,
    strengths: ["Moat & Retention", "Unit Economics", "Early PMF"],
  },
  {
    id: "grants",
    label: "Non-Dilutive (₹15L - ₹50L)",
    targetRaise: "₹35 Lakhs",
    baseScore: 88,
    strengths: ["Deep Tech IP", "National Impact", "Commercial Viability"],
  },
];

export interface InvestorDimension {
  id: string;
  name: string;
  score: number;
  weight: string;
  verdict: string;
  status: "exceptional" | "strong" | "moderate";
}

export const DEFAULT_DIMENSIONS: InvestorDimension[] = [
  { id: "thesis", name: "Problem & Thesis Fit", score: 94, weight: "20%", verdict: "Top 3% clarity on market inefficiency", status: "exceptional" },
  { id: "tam", name: "Market Scale & TAM", score: 88, weight: "15%", verdict: "$1.4B serviceable addressable market", status: "strong" },
  { id: "traction", name: "Traction & Velocity", score: 86, weight: "25%", verdict: "₹4.8M run-rate with 42% MoM growth", status: "strong" },
  { id: "moat", name: "Defensibility & Moat", score: 92, weight: "15%", verdict: "Proprietary portal filing automation engine", status: "exceptional" },
  { id: "unit_econ", name: "Unit Economics", score: 82, weight: "10%", verdict: "₹3,000 price point yields 74% gross margin", status: "strong" },
  { id: "team", name: "Founding Team Velocity", score: 90, weight: "10%", verdict: "Technical operators with prior exits", status: "exceptional" },
  { id: "readiness", name: "Portal Compliance", score: 96, weight: "5%", verdict: "100% formatted for YC / Techstars specs", status: "exceptional" },
];
