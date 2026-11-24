export interface WinningApplication {
  id: string;
  companyName: string;
  program: "y-combinator" | "techstars" | "government-grants";
  batchOrGrant: string;
  category: string;
  checkSize: string;
  promptQuestion: string;
  winningAnswer: string;
  /** Why Partners Backed It */
  whyPartnersBackedIt: string;
  fatalFounderTrap: string;
  keyMetric: string;
}

export const WINNING_APPLICATIONS: WinningApplication[] = [
  {
    id: "airbnb-yc",
    companyName: "Airbnb",
    program: "y-combinator",
    batchOrGrant: "YC W09",
    category: "Peer-to-Peer Hospitality",
    checkSize: "$20,000 (Initial Seed)",
    promptQuestion: "What is your company going to make?",
    winningAnswer:
      "Airbed & breakfast is a web platform that enables people to rent out spare space to travelers looking for a place to stay. We created it when hotels in San Francisco were completely sold out during the IDSA design conference. We hosted 3 guests on airbeds on our living room floor, cooked them breakfast, and made $1,000 in one weekend.",
    whyPartnersBackedIt:
      "Paul Graham and the partners backed Brian and Joe not for market size estimates, but for raw founder resourcefulness and extreme customer proximity. When revenue plateaued at $200/week, they flew to NYC, personally photographed every host's apartment, and doubled weekly bookings within 7 days.",
    fatalFounderTrap:
      "Abstract marketing jargon: 'We are disrupting the multi-trillion dollar travel ecosystem with an innovative community-driven accommodation paradigm.' Zero mention of who paid them first, zero concrete proof of liquidity.",
    keyMetric: "3 paying guests in 48 hours with 0 marketing spend",
  },
  {
    id: "dropbox-yc",
    companyName: "Dropbox",
    program: "y-combinator",
    batchOrGrant: "YC S07",
    category: "Developer Tools & Cloud Infrastructure",
    checkSize: "$15,000 (Initial Seed)",
    promptQuestion: "Why will this be huge?",
    winningAnswer:
      "Storage problems are ubiquitous. Users want their files everywhere without carrying USB flash drives or emailing attachments to themselves. Existing backup solutions are clumsy, slow, and require manual uploading. Dropbox works invisibly inside the native OS file explorer—you drop a file in a folder, and it instantly syncs everywhere.",
    whyPartnersBackedIt:
      "Drew Houston didn't pitch a slide deck; he sent a 3-minute screencast demonstrating a working Windows driver that synced files sub-second. Partners backed the technical moat: building reliable bidirectional sync across operating systems is brutally difficult, and Drew had already solved it.",
    fatalFounderTrap:
      "Hand-wavy claims of being an 'all-in-one AI productivity workspace' without proving that the underlying storage sync protocol doesn't corrupt user files on network drops.",
    keyMetric: "75,000 waitlist signups in 24 hours from one demo video",
  },
  {
    id: "modern-agent-yc",
    companyName: "Veritas AI Agents",
    program: "y-combinator",
    batchOrGrant: "YC W25",
    category: "Enterprise AI & Autonomous Workflows",
    checkSize: "$500,000 (Standard YC Deal)",
    promptQuestion: "What is your company going to make? What is your unique technical insight?",
    winningAnswer:
      "Enterprise autonomous workflows fail at runtime edge cases. We do not prompt an LLM; we build deterministic verification guards over structured API schema contracts that drop tool-call hallucination from 18.2% to 0.04%. 3 enterprise logistics companies currently process 140,000 daily dispatch orders through our runtime.",
    whyPartnersBackedIt:
      "Partners saw verified production API telemetry and clear unit economics rather than a thin wrapper. The founders had daily commit cadence, customer pull, and commercial contracts signed before applying.",
    fatalFounderTrap:
      "Claiming to be 'the AI employee for enterprise operations' with zero deterministic telemetry or production pilot data.",
    keyMetric: "140,000 daily production API calls with 0.04% error rate",
  },
  {
    id: "sisfs-coldchain",
    companyName: "ThermaKisan",
    program: "government-grants",
    batchOrGrant: "Startup India SISFS (DST)",
    category: "AgriTech & Cold Chain Logistics",
    checkSize: "₹50 Lakhs (Non-Dilutive Grant)",
    promptQuestion: "How does the proposed technology solve an urgent domestic bottleneck?",
    winningAnswer:
      "Cold-chain milk spoilage causes 24% post-harvest wastage across tier-2 dairy cooperatives due to erratic 6-hour rural power outages. Our solar-thermal thermal-storage chiller maintains sub-4°C holding temperatures for 14 hours without diesel generators, cutting cooperative spoilage to <1.2% and saving ₹8.4 Lakhs per collection center annually.",
    whyPartnersBackedIt:
      "The expert committee approved the full ₹50 Lakh grant because the project directly solved an urgent national food-security priority, presented verified pilot telemetry from 4 field cooperatives, and had a proven 9-month capital expenditure payback period.",
    fatalFounderTrap:
      "Requesting grant money for digital marketing expenses, general software developer salaries, or unvalidated conceptual ideas lacking prototype data.",
    keyMetric: "₹8.4 Lakhs annual recurring savings per collection center",
  },
];
