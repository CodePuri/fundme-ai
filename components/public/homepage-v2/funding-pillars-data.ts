import {
  findOfficialOpportunity,
  getOpportunityAvailability,
  officialOpportunities,
  type Availability,
} from "@/lib/opportunities/inventory";

export type FundingPillarId =
  | "government-grants"
  | "top-accelerators"
  | "venture-capital"
  | "startup-peers"
  | "startup-perks";

export interface FundingOpportunity {
  id: string;
  name: string;
  slug?: string;
  inventorySlug?: string;
  mark?: "antler" | "aws";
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
  availability?: Availability;
  cycleNote?: string;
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

function withInventoryTruth(opportunity: FundingOpportunity): FundingOpportunity {
  const lookupSlug = opportunity.inventorySlug ?? opportunity.slug;
  const record = lookupSlug ? findOfficialOpportunity(lookupSlug, officialOpportunities) : null;
  if (!record) return opportunity;

  const availability = getOpportunityAvailability(record);
  const officialUrl = record.intake.url || record.sourceUrl || opportunity.officialUrl;
  const cycleNote =
    availability === "closed"
      ? "Recorded cycle closed — alternative active grants matched below"
      : availability === "open"
        ? record.intake.window
        : opportunity.cycleNote ?? record.intake.window;

  return {
    ...opportunity,
    officialUrl,
    availability,
    cycleNote,
  };
}

const PERK_CARD_DETAILS: Record<
  string,
  Pick<
    FundingOpportunity,
    "id" | "mark" | "badge" | "checkInr" | "checkUsd" | "dilution" | "turnaroundSla" | "focus" | "partnerThesis" | "dealKillers" | "winningSignals"
  >
> = {
  "aws-activate": {
    id: "aws-activate",
    mark: "aws",
    badge: "Cloud Compute Credits",
    checkInr: "Up to ₹84L ($100k)",
    checkUsd: "Up to $100,000 Credits",
    dilution: "0% Equity Dilution",
    turnaroundSla: "48-Hour Org Check",
    focus: "EC2, RDS, Bedrock & Startup Infrastructure",
    partnerThesis:
      "Reduces pre-seed burn by covering AWS compute, database, and Bedrock AI costs via Founders or Portfolio provider tiers.",
    dealKillers: [
      "Missing live company domain or verified AWS billing organization ID",
      "Applying to Portfolio tier without an eligible Activate Provider ID",
    ],
    winningSignals: [
      "Clean company website matched to founder domain email",
      "Active architecture ready for immediate cloud workload deployment",
    ],
  },
  "google-cloud-startups": {
    id: "google-cloud-startups",
    badge: "GCP & Vertex AI Credits",
    checkInr: "Up to ₹1.7 Cr ($200k)",
    checkUsd: "Up to $200,000 ($350k AI)",
    dilution: "0% Equity Dilution",
    turnaroundSla: "3–5 Days Review",
    focus: "Vertex AI, Gemini API, GKE & Cloud SQL",
    partnerThesis:
      "Supports bootstrapped Start tier and equity-backed Scale or AI tiers with dedicated Google Cloud and AI infrastructure credits.",
    dealKillers: [
      "Personal Gmail billing account instead of verified business domain",
      "Expired Series A window or previously redeemed GCP startup credits",
    ],
    winningSignals: [
      "Active Gemini or Vertex AI production workload on a company domain",
      "Verified pre-seed or seed institutional backing for Scale/AI tier",
    ],
  },
  "microsoft-for-startups": {
    id: "microsoft-for-startups",
    badge: "Azure & OpenAI Credits",
    checkInr: "Up to ₹1.25 Cr ($150k)",
    checkUsd: "Up to $150,000 Credits",
    dilution: "0% Equity Dilution",
    turnaroundSla: "Rolling Founders Hub",
    focus: "Azure Compute, OpenAI API & GitHub Enterprise",
    partnerThesis:
      "Available without prior VC backing through Founders Hub, unlocking progressive Azure credits, OpenAI API usage, and developer tooling.",
    dealKillers: [
      "Non-software consulting agencies or crypto mining workloads",
      "Unverified LinkedIn founder profile or missing product description",
    ],
    winningSignals: [
      "Working software product repo or cloud MVP demo ready for review",
      "Clear Azure AI or API consumption roadmap across the next 12 months",
    ],
  },
  "notion-startups": {
    id: "notion-startups",
    badge: "Workspace & AI Credits",
    checkInr: "6 Months Plus + AI",
    checkUsd: "Up to 6 Months Free",
    dilution: "0% Equity Dilution",
    turnaroundSla: "2–5 Days Activation",
    focus: "Product Docs, Roadmaps & Data Rooms",
    partnerThesis:
      "Eliminates early workspace software costs for teams under 100 employees setting up investor data rooms and product docs.",
    dealKillers: [
      "Existing paid Notion subscription on the target workspace",
      "Headcount above the 100-employee startup threshold",
    ],
    winningSignals: [
      "New company-domain workspace with active founder email verification",
      "Partner referral code from an eligible accelerator or VC network",
    ],
  },
  "stripe-atlas-perks": {
    id: "stripe-atlas-perks",
    badge: "Delaware C-Corp + Perks",
    checkInr: "$50k+ Partner Perks",
    checkUsd: "$50,000+ Partner Perks",
    dilution: "Standard Entity Setup",
    turnaroundSla: "Rolling Incorporation",
    focus: "U.S. C-Corp Formation, EIN & Partner Bundle",
    partnerThesis:
      "Equips global founders selling to U.S. customers or raising SAFE notes with Delaware incorporation plus bundled partner credits.",
    dealKillers: [
      "Incomplete KYC or mismatched beneficial ownership disclosures",
      "Businesses outside Stripe-supported incorporation categories",
    ],
    winningSignals: [
      "Clear founder equity split and clean IP assignment ready at formation",
      "Global B2B SaaS or AI distribution targeting international customers",
    ],
  },
};

const RAW_FUNDING_PILLARS: FundingPillarCategory[] = [
  {
    id: "government-grants",
    label: "Government Grants",
    shortLabel: "Grants",
    eyebrow: "Non-Dilutive Capital",
    tagline: "Active non-dilutive grants from ₹10L to ₹1.5 Cr with 0% equity dilution.",
    description:
      "Statutory grant programs backed by MoD iDEX, Karnataka Startup Cell, DST, and BIRAC. Closed cycles like SISFS are flagged explicitly alongside active open grants.",
    statBadge: "₹10L–₹1.5 Cr Non-Dilutive",
    opportunities: [
      {
        id: "idex-open-challenge",
        name: "iDEX Open Challenge",
        slug: "idex-open-challenge",
        inventorySlug: "idex-open-challenge",
        badge: "Year-Round Active Grant",
        pillarId: "government-grants",
        checkInr: "Up to ₹1.5 Cr Grant",
        checkUsd: "Up to $180,000 Grant",
        dilution: "0% Equity Dilution",
        turnaroundSla: "Open Year-Round",
        eligibility: "DPIIT startups, Indian MSMEs & innovators with majority Indian stake",
        focus: "Defence, Aerospace, Autonomous Tech & Dual-Use R&D",
        partnerThesis:
          "Supports indigenous prototypes and dual-use engineering innovations addressing defence and aerospace operational challenges.",
        dealKillers: [
          "Commercial software or SaaS with no defence or dual-use problem fit",
          "Foreign majority ownership, joint ventures, or consortium bids",
        ],
        winningSignals: [
          "Working prototype or clear TRL progression mapped to Service needs",
          "Majority Indian shareholding and clean IP ownership",
        ],
        officialUrl: "https://idex.gov.in/open-challenge",
      },
      {
        id: "karnataka-elevate-nxt",
        name: "Karnataka ELEVATE NxT",
        slug: "karnataka-elevate-nxt",
        inventorySlug: "karnataka-elevate-nxt",
        badge: "Active DeepTech Grant Call",
        pillarId: "government-grants",
        checkInr: "Up to ₹50 Lakhs",
        checkUsd: "Up to $60,000",
        dilution: "0% Equity Dilution",
        turnaroundSla: "Active Call",
        eligibility: "Indian entities with qualifying deep-tech innovation & revenue limits",
        focus: "DeepTech Commercialization, R&D & Prototype Validation",
        partnerThesis:
          "Grant-in-aid backing high-conviction Indian deep-tech ventures transitioning from R&D validation toward commercial pilots.",
        dealKillers: [
          "Standard commercial SaaS or agencies lacking deep-tech differentiation",
          "Prior ELEVATE grant recipient within the last 3 years",
        ],
        winningSignals: [
          "Defensible technical IP, lab benchmarks, and pilot validation plan",
          "Clean entity documentation ready for notarized grant affidavit",
        ],
        officialUrl: "https://elevate.startupkarnataka.in/public/",
      },
      {
        id: "nidhi-prayas",
        name: "DST NIDHI-PRAYAS 2.0",
        slug: "nidhi-prayas",
        inventorySlug: "nidhi-prayas",
        badge: "Hardware Prototype Grant",
        pillarId: "government-grants",
        checkInr: "Up to ₹10 Lakhs",
        checkUsd: "Up to $12,000",
        dilution: "0% Equity Dilution",
        turnaroundSla: "Centre-Specific Calls",
        eligibility: "Hardware, robotics, and physical engineering innovators in India",
        focus: "Hardware Prototyping, Fab Lab Access, Fabrication",
        partnerThesis:
          "Bridges idea to working physical hardware prototype through participating PRAYAS incubator centres across India.",
        dealKillers: [
          "Pure software or digital app concepts without physical hardware",
          "No clear bill of materials (BOM) or prototyping milestone plan",
        ],
        winningSignals: [
          "Detailed hardware schematic and component sourcing sheet",
          "Alignment with a participating PRAYAS centre open call",
        ],
        officialUrl: "https://nidhi.dst.gov.in/nidhiprayas/",
      },
      {
        id: "birac-big",
        name: "BIRAC BIG (Biotech Ignition)",
        slug: "birac-big",
        inventorySlug: "birac-big",
        badge: "BioTech & MedTech · Call Pending",
        pillarId: "government-grants",
        checkInr: "Up to ₹50 Lakhs",
        checkUsd: "Up to $60,000",
        dilution: "0% Equity Dilution",
        turnaroundSla: "Pending Next Call",
        eligibility: "Indian biotech, medtech, and life-science entities (<5 yrs old)",
        focus: "Proof of Concept, Clinical Pre-Trials, Bio-IP",
        partnerThesis:
          "Backs high-risk biotechnology and healthcare proof-of-concept validation led by a qualified Indian Project Leader.",
        dealKillers: [
          "Non-biotech software/SaaS ideas outside life-sciences scope",
          "Inadequate wet-lab access or biosafety protocol compliance",
        ],
        winningSignals: [
          "Preliminary in-vitro or bench validation data attached",
          "Clear regulatory roadmap (CDSCO / FDA pathway)",
        ],
        officialUrl: "https://www.birac.nic.in/cfp.php",
      },
      {
        id: "sisfs",
        name: "Startup India Seed Fund (SISFS)",
        slug: "startup-india-seed-fund",
        inventorySlug: "startup-india-seed-fund",
        badge: "DPIIT Statutory Seed Fund · Cycle Closed",
        pillarId: "government-grants",
        checkInr: "₹20L Grant / ₹50L Debt",
        checkUsd: "$25k – $60k Non-Dilutive",
        dilution: "0% Equity Dilution",
        turnaroundSla: "Closed May 31, 2026",
        eligibility: "DPIIT-recognized startups under 2 years old (when cycle reopens)",
        focus: "R&D Manpower, Prototyping, Testing/Certification, IP",
        partnerThesis:
          "Proof-of-Concept validation and prototype commercialization through approved incubators. Recorded cycle closed May 31, 2026 — review active iDEX and ELEVATE alternatives above.",
        dealKillers: [
          "Recorded startup intake window closed May 31, 2026",
          "Marketing or ad-spend budgets (non-allowable under SISFS rules)",
        ],
        winningSignals: [
          "DPR structured around allowable prototyping and testing heads",
          "Track iDEX Open Challenge and Karnataka ELEVATE NxT while closed",
        ],
        officialUrl: "https://seedfund.startupindia.gov.in/startup",
      },
    ],
  },
  {
    id: "top-accelerators",
    label: "Top Accelerators",
    shortLabel: "Accelerators",
    eyebrow: "Elite Founder Cohorts",
    tagline: "Direct network access, $120k to $3M capital, and strong institutional signaling.",
    description:
      "Tier-1 accelerator cohorts that compress fundraising and customer distribution into 12 weeks, paired with live intake verification from our audited catalog.",
    statBadge: "$120k–$3M Capital",
    opportunities: [
      {
        id: "yc",
        name: "Y Combinator",
        slug: "y-combinator",
        inventorySlug: "y-combinator",
        badge: "Global Standard • Late Applications Open",
        pillarId: "top-accelerators",
        checkInr: "₹4.2 Cr ($500,000)",
        checkUsd: "$500,000 ($125k + $375k MFN)",
        dilution: "7% + Uncapped MFN SAFE",
        turnaroundSla: "Rolling Late Review",
        eligibility: "Early-stage software, AI, and technical founders worldwide",
        focus: "Technical Co-founders, Rapid Shipping Cadence",
        partnerThesis:
          "Make something people want. Partners evaluate technical velocity, concise problem clarity, and direct user conversations.",
        dealKillers: [
          "Unbalanced non-technical teams with outsourced engineering",
          "Jargon-laden AI claims without concrete usage numbers",
          "Vanity TAM calculations (e.g. '1% of an $85B market')",
        ],
        winningSignals: [
          "Clear one-sentence description understandable by a 10-year-old",
          "Weekly active customer growth or verified pilot commits",
          "Founders who wrote the code themselves",
        ],
        officialUrl: "https://apply.ycombinator.com/",
      },
      {
        id: "surge",
        name: "Peak XV Surge",
        slug: "surge",
        inventorySlug: "peak-xv-surge",
        badge: "Tier-1 India & SEA • Rolling Open",
        pillarId: "top-accelerators",
        checkInr: "₹8 Cr – ₹25 Cr ($1M–$3M)",
        checkUsd: "$1M – $3M Seed Capital",
        dilution: "Standard Equity Round",
        turnaroundSla: "Rolling Review",
        eligibility: "India, Southeast Asia, and cross-border early-stage startups",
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
        officialUrl: "https://surge.peakxv.com/apply",
      },
      {
        id: "ef-bangalore",
        name: "Entrepreneurs First Bangalore",
        slug: "entrepreneurs-first",
        inventorySlug: "entrepreneur-first-bangalore",
        badge: "Winter 2027 • Deadline Dec 4",
        pillarId: "top-accelerators",
        checkInr: "₹1 Cr – ₹2 Cr",
        checkUsd: "$125,000 – $250,000",
        dilution: "Pre-Seed Founder Track",
        turnaroundSla: "Deadline Dec 4, 2026",
        eligibility: "Individual technical builders in India (pre-company or idea)",
        focus: "Co-founder Pairing, Bengaluru + San Francisco Track",
        partnerThesis:
          "Backs individual founders before company formation, pairing technical talent in Bengaluru before scaling globally.",
        dealKillers: [
          "Unable to participate full-time and in person in Bengaluru",
          "Applying as an already-scaled late-stage team",
        ],
        winningSignals: [
          "Deep technical execution history and shipped side projects",
          "Clarity on edge-of-domain technology insights",
        ],
        officialUrl: "https://apply.joinef.com/",
      },
      {
        id: "sosv-hax",
        name: "SOSV HAX",
        slug: "sosv",
        inventorySlug: "sosv-hax",
        badge: "HardTech Pre-Seed • Rolling Open",
        pillarId: "top-accelerators",
        checkInr: "₹2 Cr – ₹4.2 Cr",
        checkUsd: "$250,000 – $500,000",
        dilution: "Pre-Seed Package",
        turnaroundSla: "Rolling Review",
        eligibility: "Pre-seed hardware, robotics, and industrial engineering founders",
        focus: "Engineering Labs, Prototyping, Global Supply Chain",
        partnerThesis:
          "Backs pre-seed science and hard-tech teams moving from bench prototype toward manufacturing and commercial deployment.",
        dealKillers: [
          "Pure software or SaaS products without physical hardware",
          "Solo founders unwilling to add a co-founder prior to funding",
        ],
        winningSignals: [
          "Working physical bench prototype with clear technical risk reduction",
          "Willingness for on-site engineering residency and U.S. entity setup",
        ],
        officialUrl: "https://sosv.com/apply/hax/",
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
      "Direct partner intros and tailored application dossiers for seed funds in India and the US, calibrated against real partner memo rubrics.",
    statBadge: "$150k–$1.5M Lead Checks",
    opportunities: [
      {
        id: "100x",
        name: "100X.VC",
        slug: "100x-vc",
        inventorySlug: "100x-vc",
        badge: "First Institutional Check Pioneer",
        pillarId: "venture-capital",
        checkInr: "₹1.25 Cr ($150,000)",
        checkUsd: "$150,000 iSAFE",
        dilution: "iSAFE Note Standard",
        turnaroundSla: "Cohort / Referral",
        eligibility: "High-growth Indian startups at pre-seed",
        focus: "Speed of Execution, Rapid Founder Decisions",
        partnerThesis:
          "First institutional investor to believe. Partners look for hunger, clear TAM thesis, and clean corporate governance.",
        dealKillers: [
          "Over-complicated, encumbered cap tables",
          "Indecisive founders who drag out diligence responses",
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
        inventorySlug: "blume-ventures",
        badge: "Pioneer Indian Seed VC",
        pillarId: "venture-capital",
        checkInr: "₹4 Cr – ₹12 Cr ($500k–$1.5M)",
        checkUsd: "$500,000 – $1,500,000",
        dilution: "15%–20% Seed Round",
        turnaroundSla: "Direct / Warm Outreach",
        eligibility: "B2B SaaS, Deeptech, FinTech, and Consumer Tech",
        focus: "Unit Economics, Margin Discipline, Export Tech",
        partnerThesis:
          "Backing entrepreneurs building for India's core markets or exporting B2B SaaS from India to global buyers.",
        dealKillers: [
          "Poor gross margins with heavy hidden manual labor",
          "Weak customer retention curves",
        ],
        winningSignals: [
          "Net Revenue Retention > 110% in initial customer cohort",
          "Strong capital efficiency with < 1.2x burn multiple",
        ],
        officialUrl: "https://blume.vc/contact-us",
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
        turnaroundSla: "Cohort Evaluation",
        eligibility: "Pre-seed AI & developer tooling startups",
        focus: "Specialized AI Agents, Enterprise Workflows, Developer Platforms",
        partnerThesis:
          "Provide early founders with non-restrictive capital, 1:1 mentorship from Accel partners, and clean cap table terms.",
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
          "Commodity hardware assembled from off-the-shelf kits",
          "No proprietary intellectual property or patent strategy",
        ],
        winningSignals: [
          "Published research or patent-pending claims",
          "Strong technical founder pedigree (ISRO/IISc/IIT research)",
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
    tagline: "$25k to $150k operator angel checks and vertical founder syndicates.",
    description:
      "Curated vertical networks of experienced founders and angel syndicates who write fast first checks and open enterprise pilot intros in your domain.",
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
          "Angel syndicates of CTOs and VP Engineers who test developer tooling in production and write direct angel checks.",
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
          "Experienced SaaS founders sharing exact sales compensation, qualification, and enterprise pricing models.",
        dealKillers: [
          "Unclear ideal customer profile (ICP) chasing everyone",
          "Under-pricing contracts ($10/mo for mission-critical software)",
        ],
        winningSignals: [
          "3+ referenceable customer logos on contracted pilots",
          "Clear ROI calculation proving measurable payback",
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
          "Experienced hardware founders helping navigate manufacturing tooling, PCB fabrication, and defense test ranges.",
        dealKillers: [
          "Unrealistic unit manufacturing cost assumptions",
          "Single-source supply chain risk without backup vendors",
        ],
        winningSignals: [
          "Working physical bench test video with live telemetry",
          "Signed LOIs from defense or industrial manufacturing buyers",
        ],
      },
    ],
  },
  {
    id: "startup-perks",
    label: "Startup Perks",
    shortLabel: "Perks",
    eyebrow: "Verified Cloud & SaaS Credits",
    tagline: "$450k+ in verified cloud compute, AI API, and company-formation perks.",
    description:
      "Non-dilutive infrastructure credits from AWS Activate, Google Cloud, Microsoft Founders Hub, Notion, and Stripe Atlas — pulled straight from our verified inventory.",
    statBadge: "$450k+ Credits",
    opportunities: officialOpportunities
      .filter((record) => record.kind === "cloud_credits")
      .map((record) => {
        const meta = PERK_CARD_DETAILS[record.slug];
        return {
          id: meta?.id ?? record.slug,
          name: record.name,
          slug: record.slug,
          inventorySlug: record.slug,
          mark: meta?.mark,
          badge: meta?.badge ?? "Verified Startup Perk",
          pillarId: "startup-perks" as const,
          checkInr: meta?.checkInr ?? record.valueHighlight ?? "Verified Credits",
          checkUsd: meta?.checkUsd ?? record.valueHighlight ?? "Verified Credits",
          dilution: meta?.dilution ?? "0% Equity Dilution",
          turnaroundSla: meta?.turnaroundSla ?? "Rolling Intake",
          eligibility: record.stage,
          focus: meta?.focus ?? record.location,
          partnerThesis: meta?.partnerThesis ?? record.eligibility,
          dealKillers: meta?.dealKillers ?? ["Unverified company domain"],
          winningSignals: meta?.winningSignals ?? ["Active product website and domain email"],
          officialUrl: record.intake.url || record.sourceUrl,
        };
      }),
  },
];

export const FUNDING_PILLARS: FundingPillarCategory[] = RAW_FUNDING_PILLARS.map((pillar) => ({
  ...pillar,
  opportunities: pillar.opportunities.map(withInventoryTruth),
}));
