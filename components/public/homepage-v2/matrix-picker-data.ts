export interface Destination {
  id: string;
  name: string;
  reach: string;
  proofType: string;
  turnaround: string;
  tag: string;
  description: string;
  defaultSelected: boolean;
}

export interface SubmissionCategory {
  id: "directories" | "accelerators" | "vcs" | "grants";
  name: string;
  eyebrow: string;
  summary: string;
  estimatedAudience: string;
  proofSLA: string;
  destinations: Destination[];
}

export const SUBMISSION_CATEGORIES: SubmissionCategory[] = [
  {
    id: "directories",
    name: "Startup Directories",
    eyebrow: "Immediate SEO & Backlink Velocity",
    summary: "High-DA founder communities and product search engines to kickstart organic traffic.",
    estimatedAudience: "300,000+ Monthly Visitors",
    proofSLA: "Within 48 hours of pack activation",
    destinations: [
      {
        id: "producthunt",
        name: "Product Hunt",
        reach: "250,000+ daily makers",
        proofType: "Scheduled Launch URL & Maker Profile Link",
        turnaround: "48 hours",
        tag: "High DA 91",
        description: "Official launch scheduling, optimized maker tagline, and media assets staged.",
        defaultSelected: true,
      },
      {
        id: "betalist",
        name: "BetaList",
        reach: "50,000+ early adopters",
        proofType: "Published Queue Link & Dashboard Screenshot",
        turnaround: "48 hours",
        tag: "High DA 79",
        description: "Early-stage beta submission with founder interview snippets.",
        defaultSelected: true,
      },
      {
        id: "saashub",
        name: "SaaSHub",
        reach: "80,000+ software buyers",
        proofType: "Verified Software Profile URL",
        turnaround: "24 hours",
        tag: "High DA 76",
        description: "Competitor alternative indexing, category tagging, and pricing matrix.",
        defaultSelected: true,
      },
      {
        id: "launchingnext",
        name: "Launching Next",
        reach: "35,000+ startup scouts",
        proofType: "Listing Confirmation Snapshot",
        turnaround: "24 hours",
        tag: "DA 64",
        description: "Featured daily startup spotlight entry and newsletter inclusion.",
        defaultSelected: true,
      },
      {
        id: "startupbase",
        name: "StartupBase",
        reach: "35,000+ tech builders",
        proofType: "Profile Page & Backlink Verification",
        turnaround: "48 hours",
        tag: "DA 61",
        description: "Community discussion post and structured profile backlink.",
        defaultSelected: true,
      },
    ],
  },
  {
    id: "accelerators",
    name: "Top Accelerators",
    eyebrow: "World-Class Mentorship & Capital",
    summary: "Premier global programs that write $125k–$500k standard checks.",
    estimatedAudience: "Top 1% Global Partners",
    proofSLA: "Next active batch deadline",
    destinations: [
      {
        id: "yc",
        name: "Y Combinator",
        reach: "Global Tier 1 ($500k check)",
        proofType: "Official Hacker News Portal Submission Receipt",
        turnaround: "Next Batch",
        tag: "Standard Deal $500k",
        description: "Tailored answers to 14 core questions with 1-min video brief guidance.",
        defaultSelected: true,
      },
      {
        id: "techstars",
        name: "Techstars",
        reach: "Worldwide Network ($120k)",
        proofType: "Application ID & Confirmation Email Record",
        turnaround: "Rolling",
        tag: "Worldwide $120k",
        description: "City and thematic accelerator matching with tailored thesis answers.",
        defaultSelected: true,
      },
      {
        id: "500global",
        name: "500 Global",
        reach: "Global Seed Program",
        proofType: "Portal Confirmation & Submission Docket",
        turnaround: "Next Batch",
        tag: "Seed $150k",
        description: "Growth-focused application dossier focusing on early user traction.",
        defaultSelected: true,
      },
      {
        id: "antler",
        name: "Antler",
        reach: "Day Zero Founder Capital",
        proofType: "Founder Portal Acknowledgement",
        turnaround: "Rolling Cohorts",
        tag: "Pre-Seed $100k-$150k",
        description: "Founder-problem alignment dossier and localized cohort routing.",
        defaultSelected: true,
      },
    ],
  },
  {
    id: "vcs",
    name: "Pre-Seed & Seed VCs",
    eyebrow: "Active Institutional Cheques",
    summary: "Curated sector-matched institutional funds actively leading pre-seed rounds.",
    estimatedAudience: "Active Investment Committees",
    proofSLA: "Within 7 business days",
    destinations: [
      {
        id: "blume",
        name: "Blume Ventures",
        reach: "Leading India Seed Fund",
        proofType: "Direct Investment Team Pitch Receipt",
        turnaround: "5-7 Days",
        tag: "Cheque $250k-$1M",
        description: "Customized 1-page investment memo targeting relevant sector partner.",
        defaultSelected: true,
      },
      {
        id: "100x",
        name: "100X.VC",
        reach: "First Institutional Cheque",
        proofType: "Pitch Submission Confirmation Record",
        turnaround: "Rolling",
        tag: "Class Model ₹1.25 Cr",
        description: "iSAFE note presentation, cap table snapshot, and ICP validation.",
        defaultSelected: true,
      },
      {
        id: "surge",
        name: "Peak XV Surge",
        reach: "Early-Stage India & SEA",
        proofType: "Surge Application Portal Receipt",
        turnaround: "Cohort Window",
        tag: "Cheque $1M-$3M",
        description: "Detailed unit metrics breakdown and structural moat narrative.",
        defaultSelected: true,
      },
      {
        id: "speciale",
        name: "Speciale Invest",
        reach: "Deep Tech & Enterprise",
        proofType: "Submission Record & Technology Brief",
        turnaround: "5-7 Days",
        tag: "Cheque $200k-$500k",
        description: "IP defensibility packet, engineering architecture, and pilot traction.",
        defaultSelected: true,
      },
    ],
  },
  {
    id: "grants",
    name: "Government Grants",
    eyebrow: "Non-Dilutive Capital (₹7L - ₹50L)",
    summary: "Government-backed non-dilutive equity-free grant programs.",
    estimatedAudience: "Official Evaluation Panels",
    proofSLA: "Within 10 business days",
    destinations: [
      {
        id: "startup_india",
        name: "Startup India Seed Fund (SISFS)",
        reach: "Non-dilutive grant up to ₹20L-₹50L",
        proofType: "DPIIT Portal Application Number & Timestamp",
        turnaround: "Quarterly",
        tag: "Up to ₹50 Lakhs",
        description: "Incubator selection matching and compliance verification checklist.",
        defaultSelected: true,
      },
      {
        id: "meity_tide",
        name: "MeitY TIDE 2.0",
        reach: "Emerging Tech Grant (₹7L-₹40L)",
        proofType: "Center of Excellence Registration Receipt",
        turnaround: "Quarterly",
        tag: "₹7L - ₹40L",
        description: "IoT, AI, and Electronics grant filing with prototype milestone budget.",
        defaultSelected: true,
      },
      {
        id: "birac_big",
        name: "BIRAC BIG Scheme",
        reach: "Biotech / HealthTech up to ₹50L",
        proofType: "Official BIRAC Docket Acknowledgement",
        turnaround: "Bi-annual",
        tag: "Up to ₹50 Lakhs",
        description: "Translational research and clinical milestone compliance filing.",
        defaultSelected: true,
      },
      {
        id: "dst_nidhi",
        name: "DST NIDHI PRAYAS / EIR",
        reach: "Hardware / Science Prototyping",
        proofType: "NIDHI Scheme Application ID & Proof",
        turnaround: "Quarterly",
        tag: "Up to ₹10L - ₹30L",
        description: "Proof-of-concept prototyping support for patentable hardware/software.",
        defaultSelected: true,
      },
    ],
  },
];
