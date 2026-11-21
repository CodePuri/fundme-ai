export interface RoastSlide {
  id: string;
  slideNumber: number;
  title: string;
  category: string;
  severity: "critical" | "warning" | "high";
  founderClaim: string;
  partnerRoast: string;
  highConvictionFix: string;
  scoreBonus: number;
  redFlagCount: number;
}

export const ROAST_SLIDES: RoastSlide[] = [
  {
    id: "problem",
    slideNumber: 2,
    title: "Problem Statement",
    category: "Market Pain & Urgency",
    severity: "critical",
    founderClaim: "Small businesses struggle to manage customer communications across 10 different chat apps.",
    partnerRoast:
      "Vague nuisance problem, not an urgent bleeding neck. Why won't WhatsApp or Slack build this? What is the quantifiable financial cost of this problem per month? If the customer isn't losing money every week, they won't pay for another subscription.",
    highConvictionFix:
      "Anchor on direct financial loss: 'Mid-market freight brokers lose $14,200/month in missed spot bids due to fragmented WhatsApp groups.' Quantified, urgent, and impossible for a partner to dismiss as a nice-to-have.",
    scoreBonus: 18,
    redFlagCount: 3,
  },
  {
    id: "tam",
    slideNumber: 4,
    title: "Market Sizing & TAM",
    category: "Addressable Market",
    severity: "critical",
    founderClaim: "The global customer support software market is $85 Billion. Capturing just 1% gives us an $850 Million business.",
    partnerRoast:
      "Instant pass in 30 seconds. 'Just 1% of a huge market' is the hallmark of first-time founders who don't know who their actual first 100 paying customers are. Top-down Gartner reports impress nobody on an investment committee.",
    highConvictionFix:
      "Bottom-up unit economics: '42,000 independent freight forwarding agencies in North America × $800/mo ACV = $403M initial serviceable beachhead.' Bottom-up ICP math beats generic Gartner fantasy every time.",
    scoreBonus: 22,
    redFlagCount: 4,
  },
  {
    id: "moat",
    slideNumber: 6,
    title: "Defensibility & Moat",
    category: "Competitive Wedge",
    severity: "high",
    founderClaim: "We have first-mover advantage and our AI models are proprietary.",
    partnerRoast:
      "First-mover is an obituary, not a moat. Calling an OpenAI or Claude wrapper 'proprietary AI' is an instant credibility red flag in 2026. What happens when an incumbent adds this as a free feature next quarter?",
    highConvictionFix:
      "Highlight technical switching costs & data loops: 'Proprietary dispatch telemetry trained on 1.2M historical loads. Every dispatch increases quote accuracy by 4%, creating a localized network effect incumbents cannot replicate.'",
    scoreBonus: 20,
    redFlagCount: 3,
  },
  {
    id: "traction",
    slideNumber: 8,
    title: "Traction & Velocity",
    category: "Execution Evidence",
    severity: "critical",
    founderClaim: "Over 5,000 waitlist signups and immense inbound interest from enterprise pilots.",
    partnerRoast:
      "A free waitlist is worthless vanity. VCs look for willingness to pay, active daily retention, and signed pilots with non-refundable deposits. Unconverted email leads prove curiosity, not product-market fit.",
    highConvictionFix:
      "Lead with paid validation and engagement: '14 paid pilots generating $22k MRR with 114% net dollar retention and 84% daily dispatcher active usage.' Hard, verifiable telemetry answers the only question partners care about.",
    scoreBonus: 24,
    redFlagCount: 4,
  },
  {
    id: "ask",
    slideNumber: 10,
    title: "The Capital Ask",
    category: "Runway & Milestones",
    severity: "warning",
    founderClaim: "Raising $1.5M for marketing, sales, and platform development over the next 18 months.",
    partnerRoast:
      "Generic allocation buckets tell the committee you have no financial model. Where specifically does the money go? What specific valuation milestone does this round unlock before Series A?",
    highConvictionFix:
      "Milestone-based capital discipline: '$1.5M Seed round to reach $1.2M ARR in 14 months: 3 senior backend engineers, SOC-2 Type II certification, and 60 freight carrier contracts.' Clear, measurable de-risking milestones.",
    scoreBonus: 16,
    redFlagCount: 2,
  },
];
