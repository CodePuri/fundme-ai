import type { LucideIcon } from "lucide-react";
import { Cpu, FileCheck2, Lock, KeyRound } from "lucide-react";

export interface IpSecurityGuarantee {
  id: string;
  icon: LucideIcon;
  title: string;
  badge: string;
  headline: string;
  body: string;
  auditSpec: string;
}

export const IP_SECURITY_GUARANTEES: IpSecurityGuarantee[] = [
  {
    id: "zdr",
    icon: Cpu,
    title: "1. Zero Data Retention & Zero LLM Training",
    badge: "ZDR Enterprise SLA",
    headline: "Your technical narratives, source code, and pitch decks are never fed to train AI models.",
    body: "Every pre-flight check and prompt formatting pass executes strictly through enterprise endpoints governed by binding Zero Data Retention (ZDR) agreements. Data is held only in ephemeral memory during execution and wiped immediately upon completion.",
    auditSpec: "Strict Ephemeral RAM Buffer • Zero Model Weight Fine-Tuning • Enterprise ZDR Certified",
  },
  {
    id: "nda",
    icon: FileCheck2,
    title: "2. Automated Bilateral Mutual NDA",
    badge: "Enforceable Legal Shield",
    headline: "Formal bilateral confidentiality executed before any human concierge review.",
    body: "Before any certified concierge touches your application materials, financial models, or cap table breakdown, a legally binding mutual non-disclosure agreement is attached and cryptographically bound to your docket reference.",
    auditSpec: "Bilateral Trade Secret Protection • Digital Signature Verified • 5-Year Survival Term",
  },
  {
    id: "rls",
    icon: Lock,
    title: "3. Row-Level Security & AES-256-GCM Vault",
    badge: "Bank-Grade Encryption",
    headline: "Multi-tenant cryptographic isolation at rest and in transit.",
    body: "All application packets, pitch decks, and financial statements are encrypted at rest with envelope AES-256-GCM using tenant-specific key rotation. Strict database Row-Level Security (RLS) ensures cross-tenant data leakage is structurally impossible.",
    auditSpec: "AES-256-GCM Envelope Encryption • TLS 1.3 In-Flight • Postgres Multi-Tenant RLS",
  },
  {
    id: "two-track",
    icon: KeyRound,
    title: "4. Two-Track Confidential Submission Protocol",
    badge: "Zero Credential Sharing",
    headline: "We never ask for your Google, GitHub, or 2FA passwords.",
    body: "We bifurcate execution into two secure tracks: for public directories and registries, our certified concierge team submits using verified agent seats. For high-stakes portals (apply.ycombinator.com, government grant ERPs), we generate an audited Turnkey Pre-Flight Dossier and submit via official collaborator invites or 1-click clipboard matrices.",
    auditSpec: "Official Collaborator Handshake • Zero 2FA Interception • Founder Approval Gate",
  },
];

export const SAMPLE_SHA256_SEAL = "4f8b2c9d1a3e5f7a0b2c4e6f8a1d3c5e7b9a0f2d4e6b8c0a2e4f6a8c0e2d4f6a";
