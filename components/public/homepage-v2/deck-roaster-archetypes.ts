import { RoastSlide } from "./deck-roaster-data";

export interface SectorArchetype {
  id: "ai-agents" | "b2b-saas" | "fintech" | "deeptech";
  name: string;
  shortLabel: string;
  tagline: string;
  defaultInputExample: string;
  slides: RoastSlide[];
}

export const SECTOR_ARCHETYPES: SectorArchetype[] = [
  {
    id: "ai-agents",
    name: "AI Agents & Dev Infra",
    shortLabel: "AI Agents",
    tagline: "Autonomous coding workflows, LLM orchestration, evaluation infrastructure",
    defaultInputExample: "https://github.com/agent-infra/deck.pdf",
    slides: [
      {
        id: "problem",
        slideNumber: 2,
        title: "Problem Statement",
        category: "Agent Reliability & Flakiness",
        severity: "critical",
        founderClaim: "Developers spend too much time prompting LLMs and managing context windows manually.",
        partnerRoast:
          "Vague productivity complaint. 'Developers spend too much time' is not a fatal workflow blocker. Cursor, Claude, and Copilot are shipping context caching natively. What is the breaking enterprise cost when an agent hallucinates in production?",
        highConvictionFix:
          "Quantify the fatal production failure cost: 'Fortune 500 engineering teams suffer a 38% agent task drop-off rate, costing $220k/quarter in failed regression CI pipelines.' High urgency, non-trivial, and impossible for a partner to wave away as a prompt wrapper.",
        scoreBonus: 18,
        redFlagCount: 3,
      },
      {
        id: "tam",
        slideNumber: 4,
        title: "Market Sizing & TAM",
        category: "Dev Infra Compute Spend",
        severity: "critical",
        founderClaim: "The global AI developer tools market will exceed $60 Billion by 2030. Capturing 2% gives us a $1.2B business.",
        partnerRoast:
          "Gartner top-down hand-waving. VCs immediately pass when founders use 2% of a projected market for developer tooling. Who is the actual ICP? DevRel? VP of Platform? How many target repos exist today with >$50k annual LLM API bills?",
        highConvictionFix:
          "Bottom-up ICP compute math: '18,400 enterprise GitHub orgs spending >$4,000/mo on token inference × $1,200/mo orchestration license = $265M immediate serviceable beachhead.' Real accounts with verifiable billing pain.",
        scoreBonus: 22,
        redFlagCount: 4,
      },
      {
        id: "moat",
        slideNumber: 6,
        title: "Defensibility & Moat",
        category: "Execution Telemetry & Evals",
        severity: "high",
        founderClaim: "We use fine-tuned open-source models and have proprietary agent routing prompts.",
        partnerRoast:
          "Instant deal-killer. Fine-tuned Llama weights and system prompts are obsolete within 90 days every time Frontier models drop. What is your defensible flywheel when OpenAI releases this capability natively next month?",
        highConvictionFix:
          "Proprietary eval datasets & tool execution graphs: 'Over 4.8M human-in-the-loop agent trace executions. Our deterministic state verification engine catches tool failure loops with 99.4% recall, creating proprietary telemetry frontier models cannot replicate.'",
        scoreBonus: 20,
        redFlagCount: 3,
      },
      {
        id: "traction",
        slideNumber: 8,
        title: "Traction & Velocity",
        category: "API Usage & Enterprise Pilots",
        severity: "critical",
        founderClaim: "Over 12,000 developer waitlist signups and 4,500 Discord members testing our sandbox.",
        partnerRoast:
          "Discord member counts and free sandbox tokens are worthless vanity metrics in AI. Are developers integrating this into production CI? Are they paying on credit cards after the free trial token credits run dry?",
        highConvictionFix:
          "Production SDK call volume and paid retention: '28 engineering teams in production running 1.4M daily agent calls with 126% net dollar expansion and $34k paid MRR.' True production lock-in.",
        scoreBonus: 24,
        redFlagCount: 4,
      },
      {
        id: "ask",
        slideNumber: 10,
        title: "The Capital Ask",
        category: "Runway & Milestones",
        severity: "warning",
        founderClaim: "Raising $2M Seed to hire AI researchers and scale compute infrastructure.",
        partnerRoast:
          "Pre-seed startups hiring pure AI researchers burn cash and build science fair demos. Investors want infrastructure engineers who ship stable SDKs and sales engineers who close enterprise security reviews.",
        highConvictionFix:
          "Milestone-based milestone de-risking: '$2M Seed to reach $1.5M ARR in 14 months: 2 distributed systems engineers, SOC-2 Type II audit, and 40 enterprise production contracts.'",
        scoreBonus: 16,
        redFlagCount: 2,
      },
    ],
  },
  {
    id: "b2b-saas",
    name: "Vertical B2B SaaS",
    shortLabel: "B2B SaaS",
    tagline: "Workflow automation, ERP replacements, unbundled legacy industry software",
    defaultInputExample: "https://docsend.com/view/saas-demo",
    slides: [
      {
        id: "problem",
        slideNumber: 2,
        title: "Problem Statement",
        category: "Workflow Disconnection",
        severity: "critical",
        founderClaim: "Mid-market logistics brokers struggle to manage carrier updates across 10 disconnected chat apps.",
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
        category: "Vertical Beachhead",
        severity: "critical",
        founderClaim: "The global supply chain and ERP software market is $85 Billion. Capturing 1% gives us an $850M business.",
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
        category: "System of Record Switching Cost",
        severity: "high",
        founderClaim: "We have first-mover advantage and our UI is much cleaner than legacy ERP systems.",
        partnerRoast:
          "First-mover is an obituary, not a moat. Clean UI gets you initial demos, not high retention. Once incumbent vendors update their web portals, why won't legacy customers churn back to their existing contracts?",
        highConvictionFix:
          "System-of-record operational integration: 'Deep API bidirectional sync with McLeod and MercuryGate. Once operational dispatch history exceeds 60 days, ripping out our workflow causes freight delivery downtime.'",
        scoreBonus: 20,
        redFlagCount: 3,
      },
      {
        id: "traction",
        slideNumber: 8,
        title: "Traction & Velocity",
        category: "Revenue & Net Expansion",
        severity: "critical",
        founderClaim: "Over 5,000 waitlist signups and immense inbound interest from regional logistics operators.",
        partnerRoast:
          "A free waitlist is worthless vanity in enterprise SaaS. VCs look for willingness to pay, ACV trajectory, and signed annual contracts with upfront payment.",
        highConvictionFix:
          "Lead with paid ACV and net retention: '14 paid mid-market pilots generating $22k MRR with 114% net dollar retention and 84% daily dispatcher active usage.' Hard, verifiable telemetry.",
        scoreBonus: 24,
        redFlagCount: 4,
      },
      {
        id: "ask",
        slideNumber: 10,
        title: "The Capital Ask",
        category: "Go-To-Market Execution",
        severity: "warning",
        founderClaim: "Raising $1.5M for marketing, sales, and platform development over the next 18 months.",
        partnerRoast:
          "Generic allocation buckets tell the committee you have no financial model. Where specifically does the money go? What specific valuation milestone does this round unlock before Series A?",
        highConvictionFix:
          "Milestone-based capital discipline: '$1.5M Seed round to reach $1.2M ARR in 14 months: 2 senior enterprise AEs, SOC-2 Type II audit, and 60 mid-market carrier accounts.'",
        scoreBonus: 16,
        redFlagCount: 2,
      },
    ],
  },
  {
    id: "fintech",
    name: "FinTech & Embedded Lending",
    shortLabel: "FinTech",
    tagline: "Cross-border payments, underwriting engines, embedded credit, compliance APIs",
    defaultInputExample: "https://drive.google.com/file/d/fintech-deck",
    slides: [
      {
        id: "problem",
        slideNumber: 2,
        title: "Problem Statement",
        category: "Capital Bottleneck & Underwriting",
        severity: "critical",
        founderClaim: "Small business merchants cannot access affordable working capital from traditional retail banks.",
        partnerRoast:
          "Every fintech deck has this exact same slide. Banks don't lend to SMBs because default risk is high and balance sheets are volatile. Why do you have an informational advantage over banks with $100B balance sheets?",
        highConvictionFix:
          "Anchor on real-time data asymmetry: 'Tier-2 merchants experience 42-day invoice payment delays, yet banks require 3 years of audited P&Ls. We underwrite against real-time GSTN e-way bills and UPI merchant settlement streams.'",
        scoreBonus: 18,
        redFlagCount: 3,
      },
      {
        id: "tam",
        slideNumber: 4,
        title: "Market Sizing & TAM",
        category: "Loan Disbursal & Take-Rate",
        severity: "critical",
        founderClaim: "The SME credit gap in emerging markets is $5.2 Trillion. We will capture a fraction of this massive market.",
        partnerRoast:
          "Macro sizing is meaningless in credit. Your TAM is not the credit gap; it's the net interest margin and origination fee take-rate on underwritten volume you can fund with existing NBFC capital lines.",
        highConvictionFix:
          "Bottom-up origination take-rate: '340,000 GST-registered manufacturing suppliers with >₹50L annual GMV × 2.8% net origination spread = $190M immediate annual take-rate revenue pool.'",
        scoreBonus: 22,
        redFlagCount: 4,
      },
      {
        id: "moat",
        slideNumber: 6,
        title: "Defensibility & Moat",
        category: "FLDG & Regulatory Moat",
        severity: "high",
        founderClaim: "Our proprietary AI scoring model predicts repayment better than FICO scores.",
        partnerRoast:
          "Partners hear 'proprietary AI credit scoring' daily until credit cycles turn and non-performing assets surge. Who bears the first loss default guarantee (FLDG)? Do you have formal lending partner agreements or are you operating in regulatory gray areas?",
        highConvictionFix:
          "Regulatory-compliant debt capital partnerships: 'Tri-party co-lending agreement with 2 RBI-regulated NBFCs at an 11.2% blended cost of debt, backed by escrow auto-debit and e-NACH mandate compliance.'",
        scoreBonus: 20,
        redFlagCount: 3,
      },
      {
        id: "traction",
        slideNumber: 8,
        title: "Traction & Velocity",
        category: "Cohort Performance & 90-Day DPD",
        severity: "critical",
        founderClaim: "Over ₹15 Cr in loan applications received and 8,000 registered merchant borrowers.",
        partnerRoast:
          "Application volume is completely irrelevant in lending—giving money away is easy, collecting it back is what matters. What is your 90+ DPD default rate across historical cohorts? What is your net collection efficiency?",
        highConvictionFix:
          "Cohort repayment discipline: '₹6.2 Cr cumulative originations across 420 borrowers with 99.2% on-time repayment and zero 90+ DPD delinquencies over 12 vintage cohorts.'",
        scoreBonus: 24,
        redFlagCount: 4,
      },
      {
        id: "ask",
        slideNumber: 10,
        title: "The Capital Ask",
        category: "Equity vs Debt Facilities",
        severity: "warning",
        founderClaim: "Raising $3M Seed to expand our loan book and build automated collection features.",
        partnerRoast:
          "Using expensive equity to fund loan books is financial suicide. Equity is for product, compliance, and headcount; warehouse debt lines are for disbursals. Any partner will reject mixing balance sheet risk with equity.",
        highConvictionFix:
          "Bifurcated capital structure: '$1.5M equity Seed round for regulatory compliance, risk engineering, and underwriting automation, matched with a $5M committed institutional debt warehouse facility.'",
        scoreBonus: 16,
        redFlagCount: 2,
      },
    ],
  },
  {
    id: "deeptech",
    name: "DeepTech & Applied Robotics",
    shortLabel: "DeepTech",
    tagline: "Novel hardware, advanced materials, industrial robotics, space & photonics",
    defaultInputExample: "https://canva.com/design/deeptech-pitch",
    slides: [
      {
        id: "problem",
        slideNumber: 2,
        title: "Problem Statement",
        category: "Physics & Engineering Bottleneck",
        severity: "critical",
        founderClaim: "Industrial warehouse logistics relies heavily on manual forklift operators which leads to workplace injuries.",
        partnerRoast:
          "Workplace safety is important, but industrial facilities won't deploy capital-intensive robotics solely for safety compliance. What is the operational throughput bottleneck? What is the downtime cost per dock door per hour?",
        highConvictionFix:
          "Throughput and labor cost parity: 'Distribution centers lose $410k/dock/year to unloader shortages, capping pallet throughput at 18 turns/hr vs 45 turns/hr required by modern automated sortation systems.'",
        scoreBonus: 18,
        redFlagCount: 3,
      },
      {
        id: "tam",
        slideNumber: 4,
        title: "Market Sizing & TAM",
        category: "Capex & RaaS Model",
        severity: "critical",
        founderClaim: "The global industrial robotics and automation market will reach $110 Billion by 2032.",
        partnerRoast:
          "Macro reports include industrial automotive robotic arms from Fanuc and ABB that have nothing to do with your startup. How many actual warehouse facilities match your exact ceiling height, payload weight, and optical specs?",
        highConvictionFix:
          "Target facility fleet deployment math: '8,200 cold-storage facilities in North America & Europe × 4 autonomous pallet robots per facility × $3,500/mo RaaS fee = $1.37B accessible beachhead.'",
        scoreBonus: 22,
        redFlagCount: 4,
      },
      {
        id: "moat",
        slideNumber: 6,
        title: "Defensibility & Moat",
        category: "BOM Cost & Patent Portfolio",
        severity: "high",
        founderClaim: "We have novel computer vision algorithms and a team of PhD roboticists.",
        partnerRoast:
          "PhD pedigrees don't solve hardware unit economics. If your bill of materials (BOM) cost is $80k while your customer's payback threshold is 18 months, you won't scale. What are your granted patents and target gross margins at volume?",
        highConvictionFix:
          "Hardware architecture and BOM scaling: '2 granted patents on dynamic hybrid LiDAR-vision fusion allowing $9,400 BOM cost (68% lower than legacy AGVs), achieving an 11-month customer payback at 64% hardware gross margin.'",
        scoreBonus: 20,
        redFlagCount: 3,
      },
      {
        id: "traction",
        slideNumber: 8,
        title: "Traction & Velocity",
        category: "Signed LOIs & Field Trials",
        severity: "critical",
        founderClaim: "We successfully demonstrated our lab prototype and have verbal interest from 10 tier-1 manufacturing executives.",
        partnerRoast:
          "Verbal interest from manufacturing executives means zero. Hardware VCs require binding commercial pilots with pre-paid deployment fees and documented uptime benchmarks under continuous 24/7 operating stress.",
        highConvictionFix:
          "Documented commercial deployment: '2 live on-site industrial pilots with $180k paid deployment milestone fees, completing 14,000 autonomous dock transfers with 99.7% MTBF over 90 consecutive days.'",
        scoreBonus: 24,
        redFlagCount: 4,
      },
      {
        id: "ask",
        slideNumber: 10,
        title: "The Capital Ask",
        category: "Hardware Milestone De-Risking",
        severity: "warning",
        founderClaim: "Raising $4M to build our next prototype and expand our engineering team.",
        partnerRoast:
          "Hardware startups that raise money just to 'build another prototype' enter an endless science experiment. Investors want to fund DFM (Design for Manufacturing), safety certifications (CE/UL), and first customer fleet deliveries.",
        highConvictionFix:
          "Manufacturing & certification roadmap: '$4M Seed to complete DFM tooling, achieve ISO 3691-4 industrial safety certification, and deliver 12 production commercial fleet units to convert $840k in contracted ARR.'",
        scoreBonus: 16,
        redFlagCount: 2,
      },
    ],
  },
];
