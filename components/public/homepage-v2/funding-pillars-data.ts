export type FundingPillarId =
  | "government-grants"
  | "top-accelerators"
  | "venture-capital"
  | "startup-peers";

export interface FundingOpportunity {
  id: string;
  name: string;
  slug?: string;
  badge: string;
  pillarId: FundingPillarId;
  checkInr: string;
  checkUsd: string;
  dilution: string;
  turnaroundSla: string;
  eligibility: string;
  focus: string;
  partnerThesis: string;
  dealKillers: string[];
  winningSignals: string[];
  officialUrl?: string;
}

export interface FundingPillarCategory {
  id: FundingPillarId;
  label: string;
  shortLabel: string;
  eyebrow: string;
  tagline: string;
  description: string;
  statBadge: string;
  opportunities: FundingOpportunity[];
}

export const FUNDING_PILLARS: FundingPillarCategory[] = [
  {
    id: "government-grants",
    label: "Government Grants",
    shortLabel: "Grants",
    eyebrow: "Non-Dilutive Capital",
    tagline: "Statutory grants from ₹20L to ₹50L with 0% equity dilution.",
    description:
      "Statutory non-dilutive grant capital backed by DPIIT, DST, and MeitY. Ideal for proof-of-concept validation, allowable R&D manpower, prototyping, and patent filings without giving up equity.",
    statBadge: "₹20L–₹50L Non-Dilutive",
    opportunities: [
      {
        id: "sisfs",
        name: "Startup India Seed Fund (SISFS)",
        slug: "startup-india-seed-fund",
        badge: "DPIIT Statutory Seed Fund",
        pillarId: "government-grants",
        checkInr: "₹20L Grant / ₹50L Debt",
        checkUsd: "$25k – $60k Non-Dilutive",
        dilution: "0% Equity Dilution",
        turnaroundSla: "30–45 Days to Panel",
        eligibility: "DPIIT-recognized startups under 2 years old",
        focus: "R&D Manpower, Prototyping, Testing/Certification, IP",
        partnerThesis:
          "Proof-of-Concept (PoC) validation, prototype development, product trials, market-entry and commercialization through approved incubators.",
        dealKillers: [
          "Marketing or ad-spend budgets (strictly non-allowable under SISFS guidelines)",
          "Entity older than 2 years at application date",
          "Lack of DPIIT recognition certificate",
        ],
        winningSignals: [
          "DPR with allowable heads (R&D manpower, prototyping, certifications)",
          "Incubator mentor alignment prior to presentation day",
          "Clear working prototype milestone within 12 months",
        ],
        officialUrl: "https://seedfund.startupindia.gov.in/",
      },
      {
        id: "nidhi-prayas",
        name: "DST NIDHI-PRAYAS",
        slug: "dst-nidhi-prayas",
        badge: "Hardware & DeepTech Grant",
        pillarId: "government-grants",
        checkInr: "Up to ₹10 Lakhs",
        checkUsd: "Up to $12,000",
        dilution: "0% Equity Dilution",
        turnaroundSla: "45–60 Days",
        eligibility: "Hardware, robotics, and deeptech physical innovators",
        focus: "Hardware Prototyping, Fab Lab Access, Fabrication",
        partnerThesis:
          "Bridge the gap between idea and tangible working hardware prototype for physical engineering breakthroughs.",
        dealKillers: [
          "Pure software or digital app concepts without physical engineering hardware",
          "No clear bill of materials (BOM) or fab plan",
        ],
        winningSignals: [
          "Detailed hardware schematic and component sourcing sheet",
          "Lab affiliation or prototyping center sponsorship",
        ],
        officialUrl: "https://www.nidhi-prayas.org/",
      },
      {
        id: "meity-tide",
        name: "MeitY TIDE 2.0 / GENESIS",
        slug: "meity-tide",
        badge: "Emerging Tech DeepTech Grant",
        pillarId: "government-grants",
        checkInr: "Up to ₹50 Lakhs",
        checkUsd: "Up to $60,000",
        dilution: "0% Equity Dilution",
        turnaroundSla: "30–60 Days",
        eligibility: "Startups using IoT, AI, Blockchain, or Robotics",
        focus: "Emerging Technologies, Tier-2/3 Regional Innovation",
        partnerThesis:
          "Promoting tech entrepreneurship through financial and technical support to incubators engaged in supporting ICT startups.",
        dealKillers: [
          "Generic services companies with zero proprietary algorithms or models",
          "No measurable impact in prioritized national domains",
        ],
        winningSignals: [
          "Proprietary algorithm benchmark against open standards",
          "Clear data security and Indian data sovereignty architecture",
        ],
        officialUrl: "https://meitystartuphub.in/",
      },
      {
        id: "birac-big",
        name: "BIRAC BIG (Biotech Ignition)",
        slug: "birac-big",
        badge: "BioTech & MedTech Flagship",
        pillarId: "government-grants",
        checkInr: "Up to ₹50 Lakhs",
        checkUsd: "Up to $60,000",
        dilution: "0% Equity Dilution",
        turnaroundSla: "60 Days Call Window",
        eligibility: "Biotech, medtech, diagnostics, and agri-tech innovators",
        focus: "Proof of Concept, Clinical Pre-Trials, Bio-IP",
        partnerThesis:
          "Foster generation of high-risk ideas towards proof-of-concept in biotechnology and healthcare.",
        dealKillers: [
          "Lack of formal scientific or clinical advisory board",
          "Inadequate lab access or biosafety protocol compliance",
        ],
        winningSignals: [
          "In vitro or preliminary lab validation data attached",
          "Clear regulatory roadmap (CDSCO / FDA pathway)",
        ],
        officialUrl: "https://birac.nic.in/",
      },
    ],
  },
  {
    id: "top-accelerators",
    label: "Top Accelerators",
    shortLabel: "Accelerators",
    eyebrow: "Elite Founder Cohorts",
    tagline: "World-class network, $120k to $500k capital, and instant institutional signaling.",
    description:
      "Tier-1 accelerator cohorts that compress 2 years of fundraising and commercial distribution into 12 intensive weeks. Verified application formatting and partner review preparation.",
    statBadge: "$120k–$500k Upfront",
    opportunities: [
      {
        id: "yc",
        name: "Y Combinator",
        slug: "y-combinator",
        badge: "Global Standard • W26 / S26",
        pillarId: "top-accelerators",
        checkInr: "₹4.2 Cr ($500,000)",
        checkUsd: "$500,000 ($125k + $375k MFN)",
        dilution: "7% + Uncapped MFN SAFE",
        turnaroundSla: "Batch Deadlines (May / Oct)",
        eligibility: "Early-stage software, AI, and technical founders globally",
        focus: "Technical Co-founders, Rapid Shipping Cadence",
        partnerThesis:
          "Make something people want. Partners evaluate technical velocity, concise problem clarity, and direct user conversations.",
        dealKillers: [
          "Unbalanced non-technical teams with outsourced engineering",
          "Jargon-laden AI buzzwords without concrete usage numbers",
          "Vanity TAM calculations (e.g. '1% of an $85B market')",
        ],
        winningSignals: [
          "Clear one-sentence description understandable by an 8-year-old",
          "Weekly active customer growth or verified pilot commits",
          "Founders who wrote the code themselves",
        ],
        officialUrl: "https://www.ycombinator.com/apply",
      },
      {
        id: "surge",
        name: "Peak XV Surge",
        slug: "surge",
        badge: "Tier-1 India & SEA Seed Cohort",
        pillarId: "top-accelerators",
        checkInr: "₹8 Cr – ₹25 Cr ($1M–$3M)",
        checkUsd: "$1M – $3M Seed Capital",
        dilution: "Standard Equity Round",
        turnaroundSla: "Rolling 21-Day Review",
        eligibility: "India, Southeast Asia, and cross-border SaaS/AI startups",
        focus: "Company-Building Support, Cross-Border Distribution",
        partnerThesis:
          "High-ambition technical founders building category-defining software from India and Southeast Asia for global markets.",
        dealKillers: [
          "Pure domestic copycats with zero differentiation",
          "Founders lacking deep domain or technical insight",
        ],
        winningSignals: [
          "Demonstrated global customer pull from day one",
          "Proprietary technical wedge or proprietary data pipeline",
        ],
        officialUrl: "https://www.surgeahead.com/",
      },
      {
        id: "techstars",
        name: "Techstars",
        slug: "techstars",
        badge: "Global Accelerator Network",
        pillarId: "top-accelerators",
        checkInr: "₹1 Cr ($120,000)",
        checkUsd: "$120,000 ($20k + $100k Note)",
        dilution: "6% Common Stock",
        turnaroundSla: "City Batch Cycles",
        eligibility: "Pre-seed and seed startups globally across 40+ cities",
        focus: "Mentor Network, Corporate Partnerships, Global Access",
        partnerThesis:
          "Team, team, team, market, progress, idea. Deep focus on founder coachability and high-velocity execution.",
        dealKillers: [
          "Solo founders without a core technical lead",
          "Defensive responses to critical mentor feedback",
        ],
        winningSignals: [
          "Relentless weekly iteration velocity",
          "Strong reference letters from beta pilots or design partners",
        ],
        officialUrl: "https://www.techstars.com/accelerators",
      },
      {
        id: "antler",
        name: "Antler Global",
        slug: "antler",
        badge: "Day-Zero Founder Platform",
        pillarId: "top-accelerators",
        checkInr: "₹1.5 Cr – ₹2.5 Cr",
        checkUsd: "$150,000 – $250,000",
        dilution: "10% Equity",
        turnaroundSla: "Residency Track (8–10 Weeks)",
        eligibility: "Exceptional operators and technical builders",
        focus: "Co-founder Matching, Pre-Seed IC Validation",
        partnerThesis:
          "Back exceptional founders before they even incorporate. Rigorous validation of problem urgency and founder-market fit.",
        dealKillers: [
          "Lack of commitment to full-time venture building",
          "Inability to validate user willingness to pay",
        ],
        winningSignals: [
          "High founder grit and specialized domain expertise",
          "Letters of intent (LOIs) signed during residency",
        ],
        officialUrl: "https://www.antler.co/",
      },
    ],
  },
  {
    id: "venture-capital",
    label: "Venture Capital",
    shortLabel: "VC Funds",
    eyebrow: "Institutional Seed Leads",
    tagline: "$150k to $1.5M institutional lead checks from active venture partners.",
    description:
      "Direct partner intros and tailored application dossiers for the most active seed funds in India and the US. Calibrated against real partner memo rubrics.",
    statBadge: "$150k–$1.5M Lead Checks",
    opportunities: [
      {
        id: "100x",
        name: "100X.VC",
        slug: "100x-vc",
        badge: "First Institutional Check Pioneer",
        pillarId: "venture-capital",
        checkInr: "₹1.25 Cr ($150,000)",
        checkUsd: "$150,000 iSAFE",
        dilution: "iSAFE Note Standard",
        turnaroundSla: "14-Day Term Sheet SLA",
        eligibility: "High-growth Indian startups at pre-seed",
        focus: "Speed of Execution, Rapid Founder Decisions",
        partnerThesis:
          "First institutional investor to believe. Partners look for immense hunger, clear TAM thesis, and clean corporate governance.",
        dealKillers: [
          "Over-complicated, encumbered cap tables",
          "Indecisive founders who take weeks to decide on term sheets",
        ],
        winningSignals: [
          "Clean corporate structure (Pvt Ltd / Delaware)",
          "Rapid turnaround on due diligence materials",
        ],
        officialUrl: "https://www.100x.vc/",
      },
      {
        id: "blume",
        name: "Blume Ventures",
        slug: "blume-ventures",
        badge: "Pioneer Indian Seed VC",
        pillarId: "venture-capital",
        checkInr: "₹4 Cr – ₹12 Cr ($500k–$1.5M)",
        checkUsd: "$500,000 – $1,500,000",
        dilution: "15%–20% Seed Round",
        turnaroundSla: "2–3 Weeks Partner Track",
        eligibility: "B2B SaaS, Deeptech, FinTech, and Consumer Tech",
        focus: "Unit Economics, Margin Discipline, Export Tech",
        partnerThesis:
          "Backing audacious entrepreneurs building for India's 100M consumers or export B2B SaaS from India to the world.",
        dealKillers: [
          "Poor gross margins with heavy hidden manual labor",
          "Weak customer retention curves",
        ],
        winningSignals: [
          "Net Revenue Retention > 110% in initial customer cohort",
          "Strong capital efficiency with < 1.2x burn multiple",
        ],
        officialUrl: "https://blume.vc/",
      },
      {
        id: "accel-atoms",
        name: "Accel Atoms",
        slug: "accel-atoms",
        badge: "Pre-Seed Program by Accel",
        pillarId: "venture-capital",
        checkInr: "₹4.2 Cr ($500,000)",
        checkUsd: "$500,000 Uncapped SAFE",
        dilution: "Uncapped SAFE + $300k Perks",
        turnaroundSla: "Rolling 21-Day Evaluation",
        eligibility: "Pre-seed AI & developer tooling startups",
        focus: "Specialized AI Agents, Enterprise Workflows, Developer Platforms",
        partnerThesis:
          "Provide early founders with non-restrictive capital, world-class 1:1 mentorship from Accel partners, and zero cap table clutter.",
        dealKillers: [
          "Thin AI wrappers without proprietary workflow defensibility",
          "Non-technical solo founders",
        ],
        winningSignals: [
          "Proprietary model evaluation benchmark",
          "Daily active usage by external software engineers",
        ],
        officialUrl: "https://atoms.accel.com/",
      },
      {
        id: "speciale",
        name: "Speciale Invest",
        slug: "speciale-invest",
        badge: "Leading DeepTech Seed VC",
        pillarId: "venture-capital",
        checkInr: "₹2 Cr – ₹6 Cr ($250k–$750k)",
        checkUsd: "$250,000 – $750,000",
        dilution: "10%–18% Seed Stake",
        turnaroundSla: "3–4 Weeks Diligence",
        eligibility: "Deep science, aerospace, photonics, and robotics",
        focus: "Hard Tech IP, Patent Pending Breakthroughs",
        partnerThesis:
          "Backing deep-tech and science innovators solving fundamental engineering challenges with defensible IP.",
        dealKillers: [
          "Commodity hardware assembled from off-the-shelf Chinese kits",
          "No proprietary intellectual property or patent strategy",
        ],
        winningSignals: [
          "Published research or patent-pending claims",
          "Strong technical founder pedigree (PhDs, ISRO/IISc/IIT alumni)",
        ],
        officialUrl: "https://specialeinvest.com/",
      },
    ],
  },
  {
    id: "startup-peers",
    label: "Niche Peer Networks",
    shortLabel: "Peer Networks",
    eyebrow: "Angel & Peer Syndicates",
    tagline: "$25k to $150k operator angel checks and high-velocity distribution syndicates.",
    description:
      "Curated vertical networks of successful founders and angel syndicates who write immediate checks and open door-die enterprise pilot intros in your exact domain.",
    statBadge: "$25k–$150k Angel Checks",
    opportunities: [
      {
        id: "ai-peer-syndicate",
        name: "AI & Developer Infra Syndicate",
        slug: "surge",
        badge: "AI Operator Syndicate",
        pillarId: "startup-peers",
        checkInr: "₹40L – ₹1.2 Cr ($50k–$150k)",
        checkUsd: "$50,000 – $150,000",
        dilution: "Standard SAFE",
        turnaroundSla: "7-Day Fast-Track",
        eligibility: "AI tooling, developer infra, and agent platforms",
        focus: "GitHub Distribution, Developer Adoption, Benchmarks",
        partnerThesis:
          "Angel syndicates of CTOs and VP Engineers who test your developer tooling in production and write direct angel checks.",
        dealKillers: [
          "Proprietary black-box architectures without developer documentation",
          "Complicated enterprise sales cycles for simple utility tools",
        ],
        winningSignals: [
          "GitHub stars with real developer issues and pull requests",
          "Active Discord or Slack community of developers",
        ],
      },
      {
        id: "saas-peer-network",
        name: "Vertical B2B SaaS Founders Network",
        slug: "blume-ventures",
        badge: "SaaS Operator Syndicate",
        pillarId: "startup-peers",
        checkInr: "₹25L – ₹80L ($30k–$100k)",
        checkUsd: "$30,000 – $100,000",
        dilution: "Standard SAFE",
        turnaroundSla: "10-Day Decision",
        eligibility: "B2B SaaS with initial pilot traction",
        focus: "Go-to-Market Wedge, Sales Playbooks, Pipeline",
        partnerThesis:
          "Experienced SaaS founders who provide the exact sales compensation, pipeline qualification, and enterprise pricing models that worked for them.",
        dealKillers: [
          "Unclear ideal customer profile (ICP) chasing everyone",
          "Under-pricing contracts ($10/mo for mission-critical software)",
        ],
        winningSignals: [
          "3+ referenceable customer logos on contracted pilots",
          "Clear ROI calculation proving 10x value over cost",
        ],
      },
      {
        id: "deeptech-peer-circle",
        name: "DeepTech & Hardware Builders Circle",
        slug: "speciale-invest",
        badge: "Hardware & Robotics Syndicate",
        pillarId: "startup-peers",
        checkInr: "₹40L – ₹1.5 Cr ($50k–$200k)",
        checkUsd: "$50,000 – $200,000",
        dilution: "Standard SAFE",
        turnaroundSla: "14-Day Diligence",
        eligibility: "Robotics, defense tech, aerospace, and energy",
        focus: "Supply Chain, Defense Procurement, Test Facilities",
        partnerThesis:
          "Experienced hardware founders who help you navigate manufacturing tooling, PCB fabrication, and government defense testing facilities.",
        dealKillers: [
          "Unrealistic unit manufacturing cost assumptions",
          "Single-source supply chain risk without second vendors",
        ],
        winningSignals: [
          "Working physical bench test video with live telemetry",
          "Signed LOIs from defense or industrial manufacturing buyers",
        ],
      },
    ],
  },
];
