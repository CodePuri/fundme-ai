export type MatchLabel = "Strong Match" | "Good Match" | "Possible Match";
export type ProgramStatus =
  | "Drafting"
  | "Ready"
  | "Submitted"
  | "Interview Scheduled"
  | "Accepted"
  | "Rejected";

export type Opportunity = {
  slug: string;
  name: string;
  shortName: string;
  domain: string;
  type: string;
  category: string;
  location: string;
  deadline: string;
  description: string;
  fitScore: number;
  fitLabel: MatchLabel;
  why: string;
  overview: string;
  requirements: string[];
  gaps: string[];
  signals: string[];
  status: ProgramStatus;
  intelligence: string | null;
  lastUpdated: string;
  lastEdited: string;
  questionCount: number;
  questionsCompleted: number;
  tracked: boolean;
};

export type StartupProfile = {
  companyName: string;
  tagline: string;
  stage: string;
  sector: string;
  location: string;
  teamSize: string;
  traction: string;
  problem: string;
  solution: string;
  businessModel: string;
  competitiveEdge: string;
  fundraisingAsk: string;
  useOfFunds: string;
  uploadedAssets: string[];
  missingInfo: string[];
  missingFieldCount?: number;
};

export type FounderProfile = {
  name: string;
  role: string;
  location: string;
  linkedIn: string;
  background: string;
  domainExpertise: string;
  previousStartupInfo: string;
  skills: string[];
  credibility: string;
  missingInfo: string[];
  missingFieldCount?: number;
};

export type ApplicationQuestion = {
  id: string;
  question: string;
  answer: string;
  variants: string[];
  ready: boolean;
  lastSaved: string;
  sourceSnippets: string[];
};

export type ApplicationSession = {
  programSlug: string;
  questions: ApplicationQuestion[];
  lastOpenedAt: string;
};

export type GmailEmail = {
  id: string;
  subject: string;
  from: string;
  preview: string;
  programSlug: string;
  suggestedStatus: ProgramStatus;
  receivedAt: string;
};

export const defaultStartupProfile: StartupProfile = {
  companyName: "Totem Interactive",
  tagline: "Software development company building products across AI, apps, platforms.",
  stage: "Seed",
  sector: "AI & Digital Solutions",
  location: "Mumbai, India",
  teamSize: "12",
  traction: "Building products across AI, SaaS, and digital ecosystem. Makers of Velocity.",
  problem: "Product development and AI integration are highly fragmented, leading to slow execution for founders and enterprises.",
  solution: "Totem Interactive builds rapid digital solutions and AI workflows to accelerate product scaling and business execution.",
  businessModel: "B2B SaaS / Services.",
  competitiveEdge: "We have deep execution experience blending AI with traditional software pipelines.",
  fundraisingAsk: "$1M seed",
  useOfFunds: "Product Expansion (60%), Go-To-Market (40%)",
  uploadedAssets: ["totem_interactive_deck.pdf", "velocity_memo.docx"],
  missingInfo: ["Prior funding history", "Cofounder details"],
};

export const defaultFounderProfile: FounderProfile = {
  name: "Aakash Puri",
  role: "CEO & Founder",
  location: "Mumbai, India",
  linkedIn: "https://www.linkedin.com/in/aakash-puri-a44aa594/",
  background: "I have extensive experience running technical teams and building software products across multiple domains including AI and platforms.",
  domainExpertise: "Software Development, AI Workflows, Product Strategy, and Operations.",
  previousStartupInfo: "Makers of Velocity, an AI prompt-improvement product.",
  skills: [
    "Product Management",
    "Digital Strategy",
    "Enterprise Solutions",
    "AI Integration",
    "Team Leadership",
  ],
  credibility: "Founded Totem Interactive in 2022 and shipped multiple complex digital products.",
  missingInfo: ["Co-founder details"],
};

export const defaultOpportunities: Opportunity[] = [
  {
    slug: "yc-w26",
    shortName: "YC",
    name: "YC W26",
    domain: "ycombinator.com",
    type: "Accelerator",
    category: "Batch",
    location: "San Francisco / Remote",
    deadline: "May 12, 2026",
    description: "The most competitive startup accelerator for founders with sharp conviction and early momentum.",
    fitScore: 91,
    fitLabel: "Strong Match",
    why: "The wedge is sharp, the founder-market fit is obvious, and the traction is strong enough to feel believable fast.",
    overview: "YC supports founders with pre-seed funding, intense batch sessions, and access to the world's most valuable alumni network.",
    requirements: [
      "Technical co-founder",
      "High scalability and category leadership potential",
      "Clear distribution advantage",
    ],
    gaps: ["Needs a more explicit competitive moat strategy"],
    signals: [
      "Local founder with direct customer access",
      "Painful workflow problem with measurable ROI",
      "Pre-seed stage fits the program well",
    ],
    status: "Interview Scheduled",
    intelligence: "Interview invite received",
    lastUpdated: "2026-04-05T12:34:00.000Z",
    lastEdited: "2026-04-04T18:10:00.000Z",
    questionCount: 5,
    questionsCompleted: 1,
    tracked: true,
  },
  {
    slug: "google-for-startups",
    shortName: "G",
    name: "Google for Startups",
    domain: "startup.google.com",
    type: "Program",
    category: "Credits + Mentorship",
    location: "India",
    deadline: "June 3, 2026",
    description: "Operator support, product guidance, and cloud advantages for promising early startups.",
    fitScore: 78,
    fitLabel: "Good Match",
    why: "A credible AI workflow product with infrastructure needs and a strong case for operator-focused product mentorship.",
    overview: "Google for Startups is strongest for technical products with real build requirements and a believable growth path.",
    requirements: ["Technical ambition", "Clear product direction", "A compelling early growth story"],
    gaps: ["Make the AI workflow and product architecture more explicit"],
    signals: ["AI-native product", "Operational SaaS model", "Early user demand"],
    status: "Drafting",
    intelligence: null,
    lastUpdated: "2026-04-04T15:20:00.000Z",
    lastEdited: "2026-04-03T12:10:00.000Z",
    questionCount: 5,
    questionsCompleted: 0,
    tracked: true,
  },
  {
    slug: "aws-activate",
    shortName: "A",
    name: "AWS Activate",
    domain: "aws.amazon.com",
    type: "Credits",
    category: "Infrastructure",
    location: "Global",
    deadline: "Rolling",
    description: "Non-dilutive cloud credits and startup tooling support for technical teams building fast.",
    fitScore: 55,
    fitLabel: "Possible Match",
    why: "Useful support for cloud spend and a clean non-dilutive win, even if it is not the hero part of the story.",
    overview: "AWS Activate is a practical support program for startups with a credible cloud-heavy product roadmap.",
    requirements: ["Company details", "Product use case", "Cloud need"],
    gaps: ["Add incorporation details to complete the application"],
    signals: ["AI workload", "Infra credits are useful immediately"],
    status: "Ready",
    intelligence: "Draft complete",
    lastUpdated: "2026-04-04T08:54:00.000Z",
    lastEdited: "2026-04-05T07:50:00.000Z",
    questionCount: 5,
    questionsCompleted: 5,
    tracked: true,
  },
];

const ycQuestionTemplate: ApplicationQuestion[] = [
  {
    id: "q1",
    question: "What does your company do in one sentence?",
    answer: "Totem Interactive builds AI products, platforms, and digital solutions for enterprises.",
    variants: [
      "We accelerate business execution by building intelligent software and AI workflows.",
      "Thinkalocity.ai acts as an AI workflow layer for smarter founder and business execution.",
    ],
    ready: false,
    lastSaved: "2026-04-05T12:12:00.000Z",
    sourceSnippets: [
      "totem_deck.pdf, slide 3: 'Building products across AI, platforms, and digital.'",
    ],
  },
  {
    id: "q2",
    question: "What is your company going to make?",
    answer: "We build products across AI, apps, platforms, games, AR/VR, and digital solutions. Our core focus is launching products like Velocity, an AI prompt-improvement tool, and Thinkalocity, an AI workflow layer.",
    variants: [
      "We are building an AI workflow ecosystem that helps founders and businesses execute smarter through tools like Thinkalocity and Velocity.",
    ],
    ready: true,
    lastSaved: "2026-04-05T12:16:00.000Z",
    sourceSnippets: [
      "startup_memo.docx: 'Makers of Velocity, an AI prompt-improvement product.'",
    ],
  },
  {
    id: "q3",
    question: "Who are your competitors and what do you understand that they do not?",
    answer: "Most development agencies lack deep, proprietary product layers (like Thinkalocity). We don't just build software; we build AI-native execution workflows.",
    variants: [
      "Traditional agencies are purely service-oriented. We exist at the intersection of product incubation and service execution.",
    ],
    ready: false,
    lastSaved: "2026-04-05T12:21:00.000Z",
    sourceSnippets: [
      "Founder notes: 'We ship actual AI products instead of just selling hours.'",
    ],
  },
  {
    id: "q4",
    question: "Why are you the right person to build this?",
    answer: "I have been successfully operating Totem Interactive since 2022, securing strong talent in Mumbai, and shipping distinct AI products.",
    variants: [
      "With a strong background in software development and launching products like Velocity, I have the execution speed to build and scale Thinkalocity.",
    ],
    ready: false,
    lastSaved: "2026-04-05T12:24:00.000Z",
    sourceSnippets: [
      "Founder Profile: 'Successfully shipped AI workflow products.'",
    ],
  },
  {
    id: "q5",
    question: "How do you make money?",
    answer: "We generate revenue through high-end digital solutions, combined with potential SaaS subscriptions for our proprietary AI products.",
    variants: [
      "A blended model of recurring SaaS revenue from tools like Thinkalocity, backed by robust enterprise execution contracts.",
    ],
    ready: false,
    lastSaved: "2026-04-05T12:27:00.000Z",
    sourceSnippets: [
      "startup_memo.docx: 'Blended B2B service and SaaS.'",
    ],
  },
];

export function createApplicationQuestions(): ApplicationQuestion[] {
  return ycQuestionTemplate.map((question) => ({
    ...question,
    variants: [...question.variants],
    sourceSnippets: [...question.sourceSnippets],
  }));
}

export const ycQuestions: ApplicationQuestion[] = createApplicationQuestions();

export const gmailEmails: GmailEmail[] = [
  {
    id: "yc-received",
    subject: "Y Combinator application received",
    from: "apply@ycombinator.com",
    preview: "We've received your W26 application and will review it shortly.",
    programSlug: "yc-w26",
    suggestedStatus: "Submitted",
    receivedAt: "2026-04-05T13:08:00.000Z",
  },
  {
    id: "antler-invite",
    subject: "Antler India interview invite",
    from: "india@antler.co",
    preview: "We'd love to schedule a partner interview next week.",
    programSlug: "antler-india",
    suggestedStatus: "Interview Scheduled",
    receivedAt: "2026-04-05T12:34:00.000Z",
  },
];
