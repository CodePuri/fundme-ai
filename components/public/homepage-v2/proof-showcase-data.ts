export interface ProofItem {
  id: string;
  type: "directory" | "accelerator" | "vc" | "grant";
  categoryLabel: string;
  target: string;
  confirmationTitle: string;
  referenceNumber: string;
  timestamp: string;
  statusText: string;
  deliverableSummary: string;
  verificationEvidence: {
    label: string;
    value: string;
  }[];
}

export const PROOF_ITEMS: ProofItem[] = [
  {
    id: "yc-proof",
    type: "accelerator",
    categoryLabel: "Tier-1 Accelerator",
    target: "Y Combinator (W27 Batch)",
    confirmationTitle: "Official YC Portal Submission Confirmed",
    referenceNumber: "YC-APP-2026-98412",
    timestamp: "Nov 18, 2026, 14:22:05 UTC",
    statusText: "Verified & Locked in Portal",
    deliverableSummary:
      "All 14 core essay questions answered with tailored wedge framing, cap table summary, and unlisted founder video brief.",
    verificationEvidence: [
      { label: "Application ID", value: "apply.ycombinator.com/app/98412" },
      { label: "Submission Lock", value: "Cryptographically verified timestamp" },
      { label: "Partner Routing", value: "Group Partner Review Queue" },
    ],
  },
  {
    id: "ph-proof",
    type: "directory",
    categoryLabel: "Startup Directory Launch",
    target: "Product Hunt",
    confirmationTitle: "Product Hunt Scheduled Launch Active",
    referenceNumber: "PH-LAUNCH-44910",
    timestamp: "Nov 19, 2026, 09:00:00 PST",
    statusText: "Scheduled for Live Launch",
    deliverableSummary:
      "Public teaser URL live, maker badge claimed, high-resolution OG gallery rendered, and first maker comment pre-formatted.",
    verificationEvidence: [
      { label: "Live Teaser URL", value: "producthunt.com/products/fundme" },
      { label: "Maker Tag", value: "@founder_verified" },
      { label: "Domain Authority", value: "DA 91 permanent backlink" },
    ],
  },
  {
    id: "sisfs-proof",
    type: "grant",
    categoryLabel: "Government Grant",
    target: "Startup India Seed Fund (SISFS)",
    confirmationTitle: "DPIIT Portal Application Docket Acknowledged",
    referenceNumber: "SISFS-DPIIT-882194",
    timestamp: "Nov 17, 2026, 11:45:10 IST",
    statusText: "Under Incubator Panel Review",
    deliverableSummary:
      "Non-dilutive grant packet filed with selected partner incubator, detailed fund deployment milestones, and financial declarations.",
    verificationEvidence: [
      { label: "DPIIT Ack Number", value: "DPIIT/SISFS/2026/882194" },
      { label: "Grant Scale", value: "Up to ₹50 Lakhs (Non-dilutive)" },
      { label: "Verification File", value: "Signed Acknowledgement PDF" },
    ],
  },
  {
    id: "blume-proof",
    type: "vc",
    categoryLabel: "Leading Seed VC",
    target: "Blume Ventures (Pre-Seed / Seed)",
    confirmationTitle: "Direct Investment Committee Brief Delivered",
    referenceNumber: "BLUME-DEAL-77401",
    timestamp: "Nov 18, 2026, 16:30:00 IST",
    statusText: "Partner Inbox Delivered",
    deliverableSummary:
      "Curated 1-page investment memorandum, metrics reconciliation, and tracked deck link delivered directly to sector lead.",
    verificationEvidence: [
      { label: "Sector Lead", value: "FinTech & Enterprise Team" },
      { label: "Deck Tracking", value: "Custom Tracked Link Active" },
      { label: "Response Window", value: "Rolling partner triage" },
    ],
  },
];
