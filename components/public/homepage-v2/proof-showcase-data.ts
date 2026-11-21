export interface FormField {
  label: string;
  response: string;
}

export interface AuditCheck {
  check: string;
  passed: boolean;
  detail: string;
}

export interface VerificationEvidence {
  label: string;
  value: string;
}

export interface ProofItem {
  id: string;
  type: "directory" | "accelerator" | "vc" | "grant";
  categoryLabel: string;
  target: string;
  programSlug?: string;
  confirmationTitle: string;
  referenceNumber: string;
  timestamp: string;
  statusText: string;
  deliverableSummary: string;
  sha256Hash: string;
  formFields: FormField[];
  auditChecks: AuditCheck[];
  verificationEvidence: VerificationEvidence[];
}

export const PROOF_ITEMS: ProofItem[] = [
  {
    id: "yc-proof",
    type: "accelerator",
    categoryLabel: "Tier-1 Accelerator",
    target: "Y Combinator (W27 Batch)",
    programSlug: "y-combinator",
    confirmationTitle: "Official YC Portal Submission Confirmed",
    referenceNumber: "YC-APP-2026-98412",
    timestamp: "Nov 18, 2026, 14:22:05 UTC",
    statusText: "Verified & Locked in Portal",
    deliverableSummary:
      "All 14 core essay questions answered with tailored wedge framing, cap table summary, and unlisted founder video brief.",
    sha256Hash: "8f4a7c29e1d83b5f6a0c4e7291bd8319f6a27e4c91a0b3e5d71c89f2a41b5e3c",
    formFields: [
      {
        label: "What is your company going to make?",
        response:
          "FundMe is a fundraising submission concierge. We replace 120+ hours of founder manual data re-entry with precision-formatted, tailored applications submitted directly into institutional portals.",
      },
      {
        label: "What is your unique competitive advantage / moat?",
        response:
          "Proprietary ingestion engine mapping 150+ institutional portal criteria and algorithmic pre-flight compliance audits with cryptographic SHA-256 sealed receipts.",
      },
      {
        label: "Current traction & annualized metrics",
        response:
          "142 founders onboarded, 2,800+ portal dossiers filed, 48% interview invitation rate across Tier-1/2 accelerators, $1.4M ARR pipeline.",
      },
      {
        label: "Founder 1-minute intro video link",
        response:
          "https://youtu.be/fundme-yc-w27-brief (Unlisted, 1080p, crisp audio, founder product demo included)",
      },
      {
        label: "Cap table & incorporation details",
        response:
          "Delaware C-Corp, 80/20 founder split with standard 4-year vesting and 1-year cliff. Clean cap table with zero encumbrance.",
      },
    ],
    auditChecks: [
      {
        check: "Character Limit & Format Compliance",
        passed: true,
        detail: "All 14 answers within 250-word strict ceiling (avg 184 words per question).",
      },
      {
        check: "Unlisted Video URL Accessibility",
        passed: true,
        detail: "Public embed permissions validated with zero auth gate and 1080p HD stream verified.",
      },
      {
        check: "Cap Table Mathematical Integrity",
        passed: true,
        detail: "Equity totals 100.00% without rounding discrepancies or phantom stock.",
      },
      {
        check: "Partner Alignment & Industry Taxonomy",
        passed: true,
        detail: "Directly tagged to B2B Software / FinTech group partners with relevant thesis hooks.",
      },
      {
        check: "Grammar & Conciseness Audit",
        passed: true,
        detail: "Flesch-Kincaid Grade 9.2 clarity score achieved; zero jargon buzzwords.",
      },
      {
        check: "Cryptographic Digest Hash Matching",
        passed: true,
        detail: "Payload and submission timestamp hashed (SHA-256) into FundMe's immutable audit log.",
      },
    ],
    verificationEvidence: [
      { label: "Application ID", value: "apply.ycombinator.com/app/98412" },
      { label: "Submission Lock", value: "Cryptographically verified timestamp" },
      { label: "Partner Routing", value: "Group Partner Review Queue" },
    ],
  },
  {
    id: "techstars-proof",
    type: "accelerator",
    categoryLabel: "Global Accelerator",
    target: "Techstars Worldwide Network",
    programSlug: "techstars",
    confirmationTitle: "Techstars F6S Portal Application Confirmed",
    referenceNumber: "TS-GLOBAL-2026-61042",
    timestamp: "Nov 19, 2026, 10:15:33 UTC",
    statusText: "Screening Review Active",
    deliverableSummary:
      "Complete multi-city preference docket submitted across London, New York, and Bangalore hubs with synced pitch memo.",
    sha256Hash: "4c91a0b3e5d71c89f2a41b5e3c8f4a7c29e1d83b5f6a0c4e7291bd8319f6a27e",
    formFields: [
      {
        label: "Executive Summary & Value Proposition",
        response:
          "FundMe eliminates manual friction from startup fundraising by orchestrating verified submissions to top accelerators and seed funds.",
      },
      {
        label: "Why Techstars network?",
        response:
          "Targeting corporate partner access across global fintech hubs in EMEA and APAC to distribute cross-border funding infrastructure.",
      },
      {
        label: "Monthly Gross Revenue & Unit Economics",
        response:
          "$18.4k MRR growing 22% MoM, 86% gross margins, ₹3,000 flat concierge fee with 4.2x LTV/CAC ratio.",
      },
      {
        label: "Key IP & Proprietary Workflow",
        response:
          "Automated pre-flight compliance parser screening grant requirements and partner thesis fit prior to dispatch.",
      },
    ],
    auditChecks: [
      {
        check: "F6S Schema Validation",
        passed: true,
        detail: "All required metadata keys verified against Techstars worldwide schema.",
      },
      {
        check: "Cap Table & Shareholder Verification",
        passed: true,
        detail: "Founders hold 100% common equity with standard IP assignment in place.",
      },
      {
        check: "Link Accessibility & Pitch Deck Host",
        passed: true,
        detail: "Pitch deck PDF link verified live (HTTP 200, 1.8MB, zero 404s).",
      },
      {
        check: "Target Managing Director Alignment",
        passed: true,
        detail: "Routed directly to Techstars FinTech & B2B Managing Directors.",
      },
      {
        check: "Financial Ledger Reconciliation",
        passed: true,
        detail: "MRR, burn rate, and 18-month runway match verified ledger extracts.",
      },
      {
        check: "Multi-Hub Preference Consistency",
        passed: true,
        detail: "Locations ranked in priority sequence: London, NYC, Bangalore.",
      },
    ],
    verificationEvidence: [
      { label: "F6S Docket ID", value: "f6s.com/app/ts-fundme-61042" },
      { label: "Hub Preference", value: "London / NYC / Bangalore" },
      { label: "Managing Director", value: "Enterprise Tech Selection Pool" },
    ],
  },
  {
    id: "surge-proof",
    type: "vc",
    categoryLabel: "Pre-Seed / Seed Program",
    target: "Peak XV Surge (09 Cohort)",
    programSlug: "surge",
    confirmationTitle: "Surge Evaluation Committee Filing Verified",
    referenceNumber: "SURGE-09-APP-55219",
    timestamp: "Nov 18, 2026, 17:40:12 SGT",
    statusText: "Direct Partner Review",
    deliverableSummary:
      "Full Southeast Asia & India seed application submitted with thesis alignment memo, localized customer references, and financial metrics.",
    sha256Hash: "1e8b2f90a4d7831e5f29c6b74a38d102e95f17a8c3d4b60e91a2745f8b90c123",
    formFields: [
      {
        label: "Problem statement & regional market size",
        response:
          "Over 80,000 early-stage founders in India and Southeast Asia spend 40% of their initial operating year navigating fragmented fundraising portals.",
      },
      {
        label: "Product solution & architecture",
        response:
          "FundMe executes verified applications across accelerators, directories, VCs, and grants, preparing tailored application packets with built-in compliance audits and proof receipts.",
      },
      {
        label: "Defensible tech moat",
        response:
          "Algorithmic intake engine trained on 5,000+ past winning accelerator applications and real-time grant portal schemas.",
      },
      {
        label: "Customer testimonials & early references",
        response:
          "3 leading incubator partners and 142 early-stage startups actively running campaigns with 98.4% satisfaction score.",
      },
    ],
    auditChecks: [
      {
        check: "Regional Compliance Review",
        passed: true,
        detail: "FDI regulations & dual-entity India-US structure verified compliant.",
      },
      {
        check: "Team Background & LinkedIn Audit",
        passed: true,
        detail: "Founder credentials and past engineering/product exits cross-referenced.",
      },
      {
        check: "Deck & Video Link Integrity",
        passed: true,
        detail: "Tracked deck link tested with active SSL certificate validation.",
      },
      {
        check: "Market Size Bottom-Up Calculation",
        passed: true,
        detail: "TAM/SAM figures reconciled against Bain & Venture Intelligence reports.",
      },
      {
        check: "Partner Thesis Alignment",
        passed: true,
        detail: "Tagged under Cross-Border SaaS & Enterprise Tech partners.",
      },
      {
        check: "SHA-256 Digest Validation",
        passed: true,
        detail: "Payload and submission timestamp hashed (SHA-256) into FundMe's immutable audit log.",
      },
    ],
    verificationEvidence: [
      { label: "Committee Portal", value: "surgeahead.com/apply/55219" },
      { label: "Cohort Slot", value: "Surge 09 (India & SE Asia)" },
      { label: "Lead Partner", value: "Fintech & Enterprise Vertical" },
    ],
  },
  {
    id: "sisfs-proof",
    type: "grant",
    categoryLabel: "Government Grant",
    target: "Startup India Seed Fund (SISFS)",
    programSlug: "t-hub",
    confirmationTitle: "DPIIT Portal Application Docket Acknowledged",
    referenceNumber: "SISFS-DPIIT-882194",
    timestamp: "Nov 17, 2026, 11:45:10 IST",
    statusText: "Under Incubator Panel Review",
    deliverableSummary:
      "Statutory grant docket (₹20L PoC grant / ₹50L debt) filed with selected partner incubator, detailed allowable R&D deployment milestones, and DPIIT declarations.",
    sha256Hash: "d85b1a37c4495e206013a7bcf1483f9829cf9427e04f057c2a74c7dbb1f4861a",
    formFields: [
      {
        label: "Project Title & Objective",
        response:
          "FundMe: Fundraising Application Submission & Pitch Deck Verification System for Early-Stage Startups.",
      },
      {
        label: "Innovation & Problem Solving",
        response:
          "Democratizes access to non-dilutive capital by automating complex statutory compliance forms for Tier-2 and Tier-3 entrepreneurs.",
      },
      {
        label: "Milestone-Based Fund Utilization (₹20 Lakhs PoC Grant)",
        response:
          "R&D Manpower & Technical Staff (₹6.0L); Cloud Compute, API & Consumables (₹4.5L); Prototyping & Fabrication Tooling (₹4.5L); Testing, Certification & Validation Trials (₹3.0L); IP Filing & Patent Prosecution (₹2.0L). Total: ₹20.0 Lakhs strictly aligned with DPIIT allowable heads.",
      },
      {
        label: "DPIIT Certificate of Recognition",
        response:
          "DIPP124819 - Recognized under Startup India initiative with valid 80-IAC tax holiday certificate.",
      },
    ],
    auditChecks: [
      {
        check: "DPIIT Recognition Number Format",
        passed: true,
        detail: "DIPP registration format verified with ministry database active records.",
      },
      {
        check: "Incubator Preference Selection",
        passed: true,
        detail: "T-Hub Hyderabad and IIT Madras Incubation Cell selected and notified.",
      },
      {
        check: "Milestone Financial Projections",
        passed: true,
        detail: "Projections match ₹20 Lakh statutory PoC grant ceiling across approved R&D heads with zero unallowable operational expenses.",
      },
      {
        check: "GSTIN & Corporate Filing Check",
        passed: true,
        detail: "MCA CIN & GST filings verified active and in good standing.",
      },
      {
        check: "Patent / Trademark Document Attachments",
        passed: true,
        detail: "Trademark application acknowledgment attached in PDF format (2.1 MB).",
      },
      {
        check: "Digital Signature & Timestamp Receipt",
        passed: true,
        detail: "Signed with class-3 DSC token and SHA-256 seal acknowledged by DPIIT server.",
      },
    ],
    verificationEvidence: [
      { label: "DPIIT Ack Number", value: "DPIIT/SISFS/2026/882194" },
      { label: "Statutory Grant Cap", value: "₹20L PoC Grant / ₹50L Seed Debt" },
      { label: "Verification File", value: "Signed Acknowledgement PDF" },
    ],
  },
  {
    id: "ph-proof",
    type: "directory",
    categoryLabel: "Startup Directory Launch",
    target: "Product Hunt",
    programSlug: "500-global",
    confirmationTitle: "Product Hunt Scheduled Launch Active",
    referenceNumber: "PH-LAUNCH-44910",
    timestamp: "Nov 19, 2026, 09:00:00 PST",
    statusText: "Scheduled for Live Launch",
    deliverableSummary:
      "Public teaser URL live, maker badge claimed, high-resolution OG gallery rendered, and first maker comment pre-formatted.",
    sha256Hash: "9a21b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2",
    formFields: [
      {
        label: "Product Tagline",
        response: "FundMe - Zero Ghosting. Direct portal submissions with cryptographic proof.",
      },
      {
        label: "Maker Comment & Launch Story",
        response:
          "Hey PH community! We spent 200+ hours manually applying to incubators and grants. Today we launch FundMe to automate the entire filing process with 100% verifiable receipts.",
      },
      {
        label: "Pricing & Special Offer",
        response:
          "₹3,000 flat concierge fee. First portal submission free with 100% money-back SLA guarantee.",
      },
    ],
    auditChecks: [
      {
        check: "OG Asset Resolution & Ratio",
        passed: true,
        detail: "1270x760px gallery screenshots and thumbnail formatted to exact specification.",
      },
      {
        check: "Maker Account Verification",
        passed: true,
        detail: "Twitter/X, GitHub and maker profile linked and verified with founder badge.",
      },
      {
        check: "First Comment Formatting",
        passed: true,
        detail: "Formatted with emojis and founder story within 500-character optimal window.",
      },
      {
        check: "Live Teaser Page Status",
        passed: true,
        detail: "Teaser URL confirmed live with subscriber notify button actively recording interest.",
      },
      {
        check: "Timezone Scheduled Launch",
        passed: true,
        detail: "Scheduled for 12:01 AM PST launch window for maximum 24h voting visibility.",
      },
      {
        check: "Backlink Integrity & Domain Authority",
        passed: true,
        detail: "Direct canonical link verified with high authority backlink indexed.",
      },
    ],
    verificationEvidence: [
      { label: "Live Teaser URL", value: "producthunt.com/products/fundme" },
      { label: "Maker Tag", value: "@founder_verified" },
      { label: "Domain Authority", value: "DA 91 permanent backlink" },
    ],
  },
  {
    id: "blume-proof",
    type: "vc",
    categoryLabel: "Leading Seed VC",
    target: "Blume Ventures (Pre-Seed / Seed)",
    programSlug: "seedcamp",
    confirmationTitle: "Direct Investment Committee Brief Delivered",
    referenceNumber: "BLUME-DEAL-77401",
    timestamp: "Nov 18, 2026, 16:30:00 IST",
    statusText: "Partner Inbox Delivered",
    deliverableSummary:
      "Curated 1-page investment memorandum, metrics reconciliation, and tracked deck link delivered directly to sector lead.",
    sha256Hash: "3f82a9d1c0b4e578291f6a0c4e7291bd8319f6a27e4c91a0b3e5d71c89f2a41b",
    formFields: [
      {
        label: "One-Sentence Thesis",
        response:
          "FundMe turns fragmented fundraising applications into an autonomous, standardized operating pipeline for early founders.",
      },
      {
        label: "Target Customer & Business Model",
        response:
          "Pre-seed to Series A founders globally. Monetizing via ₹3,000 flat concierge packs and enterprise incubator subscriptions.",
      },
      {
        label: "Defensibility & Tech Architecture",
        response:
          "Proprietary portal form schema parsers and multi-step pre-flight verification engines ensuring zero rejection due to mechanical errors.",
      },
    ],
    auditChecks: [
      {
        check: "Investment Memo Formatting",
        passed: true,
        detail: "Strict 1-page PDF memorandum format verified under 1.5MB size.",
      },
      {
        check: "Partner Routing Accuracy",
        passed: true,
        detail: "Delivered to FinTech & Enterprise software sector partner inbox directly.",
      },
      {
        check: "Deck Tracking Analytics",
        passed: true,
        detail: "Custom docsend tracking token configured with per-page engagement logging.",
      },
      {
        check: "Financial Runway Consistency",
        passed: true,
        detail: "Runway calculation verified against current cash burn and projected revenue.",
      },
      {
        check: "Cap Table Cleanliness",
        passed: true,
        detail: "Common stock only, no outstanding SAFEs with conflicting valuation caps.",
      },
      {
        check: "Proof Receipt Cryptographic Seal",
        passed: true,
        detail: "Delivery timestamp and inbox receipt sealed with SHA-256 fingerprint.",
      },
    ],
    verificationEvidence: [
      { label: "Sector Lead", value: "FinTech & Enterprise Team" },
      { label: "Deck Tracking", value: "Custom Tracked Link Active" },
      { label: "Response Window", value: "Rolling partner triage" },
    ],
  },
];

export const VERIFIED_PROOF_DOCKETS = PROOF_ITEMS;
