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
