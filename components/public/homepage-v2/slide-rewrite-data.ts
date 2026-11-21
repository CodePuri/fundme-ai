export interface SlideRewriteCallout {
  text: string;
  explanation: string;
  type: "fatal" | "conviction";
}

export interface SlideRewriteItem {
  id: string;
  tabLabel: string;
  slideNumber: string;
  title: string;
  before: {
    label: string;
    sublabel: string;
    headline: string;
    body: string;
    score: number;
    scoreLabel: string;
    callouts: SlideRewriteCallout[];
  };
  after: {
    label: string;
    sublabel: string;
    headline: string;
    body: string;
    score: number;
    scoreLabel: string;
    callouts: SlideRewriteCallout[];
  };
}

export const SLIDE_REWRITE_DATA: SlideRewriteItem[] = [
  {
    id: "tam",
    tabLabel: "Market Size (TAM)",
    slideNumber: "Slide 03",
    title: "Market Sizing & Opportunity Wedge",
    before: {
      label: "Ghosted Draft",
      sublabel: "Figma/Canva Pitch Deck",
      headline: "\"We capture 1% of the $85B global AI market.\"",
      body: "The enterprise AI market is growing at 38% CAGR. Capturing even 1% creates an $850M ARR business with massive venture returns.",
      score: 18,
      scoreLabel: "Fatal Deal-Killer",
      callouts: [
        {
          text: "1% of $85B Top-Down TAM",
          explanation: "Top-down hand-waving. VCs immediately discount this as lack of market research.",
          type: "fatal",
        },
        {
          text: "Generic Industry CAGR",
          explanation: "Industry-wide tailwinds do not prove your company has pricing power or defensibility.",
          type: "fatal",
        },
        {
          text: "Zero Customer Unit Math",
          explanation: "No average contract value (ACV), no target account count, zero bottoms-up realism.",
          type: "fatal",
        },
      ],
    },
    after: {
      label: "Partner-Ready Rewrite",
      sublabel: "FundMe Concierge Dossier",
      headline: "\"Bottom-up beachhead: $180M serviceable niche expanding into $3.2B adjacent TAM.\"",
      body: "12,000 mid-market engineering teams @ $15,000 ACV = $180M initial beachhead. Adjacent expansion into SOC-2 compliance unlocks $3.2B enterprise tier.",
      score: 94,
      scoreLabel: "Partner Conviction",
      callouts: [
        {
          text: "Bottom-Up Beachhead Model",
          explanation: "Rigorous account math: exactly who pays, how many exist, and what contract size they sign.",
          type: "conviction",
        },
        {
          text: "$15k ACV x 12k Target Accounts",
          explanation: "Defensible unit pricing benchmarked against validated customer budgets.",
          type: "conviction",
        },
        {
          text: "Sequenced Expansion Path",
          explanation: "Clear logical expansion step without jumping from 0 to global enterprise domination.",
          type: "conviction",
        },
      ],
    },
  },
  {
    id: "traction",
    tabLabel: "Traction & Telemetry",
    slideNumber: "Slide 04",
    title: "Traction & Commercial Validation",
    before: {
      label: "Ghosted Draft",
      sublabel: "Figma/Canva Pitch Deck",
      headline: "\"5,000+ waitlist signups and high Twitter engagement.\"",
      body: "Strong viral reception on social media with 450 Product Hunt upvotes and 5,000 founders signed up on our early beta landing page.",
      score: 22,
      scoreLabel: "Fatal Deal-Killer",
      callouts: [
        {
          text: "Vanity Waitlist",
          explanation: "Unpaid email signups have >90% dropoff and prove zero customer willingness to pay.",
          type: "fatal",
        },
        {
          text: "Social Upvotes vs Usage",
          explanation: "Upvotes measure community novelty, not enterprise utility or daily recurring workflow.",
          type: "fatal",
        },
        {
          text: "Zero Retention Telemetry",
          explanation: "Hides retention curves. Investors assume 30-day cohort retention is near zero.",
          type: "fatal",
        },
      ],
    },
    after: {
      label: "Partner-Ready Rewrite",
      sublabel: "FundMe Concierge Dossier",
      headline: "\"42% weekly recurring usage across 18 paid enterprise pilots.\"",
      body: "₹38L contracted run-rate with 114% net revenue retention. 6 pilots converted to annual prepay ($18k avg) within 45 days of deployment.",
      score: 96,
      scoreLabel: "Partner Conviction",
      callouts: [
        {
          text: "42% Weekly Recurring Usage",
          explanation: "Hard usage telemetry proving the product is an indispensable daily workflow.",
          type: "conviction",
        },
        {
          text: "18 Paid Enterprise Pilots",
          explanation: "Real budgets committed with procurement signoff, not free tire-kickers.",
          type: "conviction",
        },
        {
          text: "114% Net Revenue Retention",
          explanation: "Existing accounts expand their spend; proves organic expansion and zero churn.",
          type: "conviction",
        },
      ],
    },
  },
  {
    id: "wedge",
    tabLabel: "The Wedge & Moat",
    slideNumber: "Slide 05",
    title: "Defensibility & Switching Barrier",
    before: {
      label: "Ghosted Draft",
      sublabel: "Figma/Canva Pitch Deck",
      headline: "\"First-mover advantage with proprietary AI wrapper.\"",
      body: "Our intuitive UI and fast execution makes it hard for competitors to copy. We are first to market in automated AI form processing.",
      score: 15,
      scoreLabel: "Fatal Deal-Killer",
      callouts: [
        {
          text: "Commoditized AI Wrapper",
          explanation: "Can be cloned in a weekend or rendered obsolete by base model foundation updates.",
          type: "fatal",
        },
        {
          text: "'First-Mover' Fallacy",
          explanation: "First-movers without switching barriers get crushed by fast-followers with distribution.",
          type: "fatal",
        },
        {
          text: "No Data Feedback Loop",
          explanation: "Zero compounding advantage; every query costs the same and teaches the system nothing.",
          type: "fatal",
        },
      ],
    },
    after: {
      label: "Partner-Ready Rewrite",
      sublabel: "FundMe Concierge Dossier",
      headline: "\"Proprietary telemetry loop creates compounding switching costs.\"",
      body: "Trained on 45,000 verified institutional submission dockets with client-side Zero Data Retention. 98.4% form compliance rate creates insurmountable switching barrier.",
      score: 92,
      scoreLabel: "Partner Conviction",
      callouts: [
        {
          text: "Proprietary Telemetry Loop",
          explanation: "Each submission refines edge-case compliance across 15+ institutional portal schemas.",
          type: "conviction",
        },
        {
          text: "Enterprise ZDR Security Moat",
          explanation: "Zero Data Retention architecture clears corporate security audits in 48 hours.",
          type: "conviction",
        },
        {
          text: "98.4% Compliance SLA",
          explanation: "Guaranteed submission acceptance creates irreversible workflow integration.",
          type: "conviction",
        },
      ],
    },
  },
];
