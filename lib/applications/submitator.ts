import { isApplicationUuid } from "./contract.ts";
import { findOfficialOpportunity, officialOpportunities, type OfficialOpportunity } from "../opportunities/inventory.ts";

export type DocketStatus =
  | "queued"
  | "processing"
  | "submitted"
  | "delivery_verified"
  | "action_needed"
  | "delivery_failed";

export type GuaranteeStatus = "active" | "fulfilled" | "refund_eligible" | "refunded";
export type ReplySentiment = "interested" | "info_requested" | "passed" | "receipt";

export type SubmitatorTarget = {
  slug: string;
  name: string;
  kind: string;
  submissionUrl: string;
  tailoredPitch?: string;
};

export type ValidatedSubmitBatchInput = {
  companyName: string;
  tagline: string;
  description: string;
  websiteUrl: string;
  category: string;
  stage: string;
  founderEmail: string | null;
  targetSlugs: string[];
  tailorWithAi: boolean;
  requestId: string | null;
};

export type SubmitatorDocket = {
  id: string;
  docketCode: string;
  batchId?: string;
  targetSlug: string;
  targetName: string;
  targetKind: string;
  status: DocketStatus;
  submissionUrl: string | null;
  proofUrl: string;
  confirmationRef?: string | null;
  slaDeadlineAt?: string;
  guaranteeStatus?: GuaranteeStatus;
  createdAt: string;
  updatedAt: string;
};

export type SubmitatorBatchSummary = {
  id: string;
  companyName: string;
  directorySlugs: string[];
  creditsUsed: number;
  freeCreditUsed: boolean;
  slaDeadlineAt: string;
  guaranteeStatus: GuaranteeStatus;
  createdAt: string;
  updatedAt: string;
};

export type PartnerReplyRecord = {
  id: string;
  applicationId: string | null;
  docketId: string | null;
  docketCode: string | null;
  targetName: string;
  senderEmail: string;
  subject: string;
  snippet: string;
  sentiment: ReplySentiment;
  receivedAt: string;
};

export type PublicDocketProof = {
  docketCode: string;
  targetSlug: string;
  targetName: string;
  targetKind: string;
  status: DocketStatus;
  submissionUrl: string | null;
  proofUrl: string;
  hasConfirmationReceipt: boolean;
  receiptFingerprint: string;
  startupLabel: string;
  category: string | null;
  batchTargetCount: number;
  slaDeadlineAt: string;
  guaranteeStatus: GuaranteeStatus;
  createdAt: string;
  updatedAt: string;
};

export type TrackerDocketsResult = {
  batches: SubmitatorBatchSummary[];
  dockets: SubmitatorDocket[];
  replies: PartnerReplyRecord[];
};

export type CreateSubmitatorBatchResult = {
  ok: boolean;
  idempotent: boolean;
  batchId: string;
  slaDeadlineAt: string;
  guaranteeStatus: GuaranteeStatus;
  creditsUsed: number;
  freeCreditUsed: boolean;
  remainingCredits?: number;
  dockets: SubmitatorDocket[];
};

export type RecordPartnerReplyResult = {
  ok: boolean;
  matched: boolean;
  duplicate?: boolean;
  replyId?: string;
  docketId?: string | null;
  applicationId?: string | null;
  reason?: string;
};

export const DOCKET_STATUS_META: Record<
  DocketStatus,
  { label: string; description: string; tone: "neutral" | "blue" | "green" | "amber"; step: number }
> = {
  queued: {
    label: "Queued",
    description: "Validated payload queued for concierge portal submission.",
    tone: "neutral",
    step: 1,
  },
  processing: {
    label: "Processing",
    description: "Concierge is formatting assets and validating portal criteria.",
    tone: "blue",
    step: 2,
  },
  submitted: {
    label: "Submitted",
    description: "Submitted to the destination portal; awaiting confirmation receipt.",
    tone: "amber",
    step: 3,
  },
  delivery_verified: {
    label: "Live & Verified",
    description: "Portal submission confirmed and proof receipt recorded.",
    tone: "green",
    step: 4,
  },
  action_needed: {
    label: "Action Needed",
    description: "Partner or portal requested founder verification or follow-up details.",
    tone: "amber",
    step: 3,
  },
  delivery_failed: {
    label: "Delivery Failed",
    description: "Submission could not be verified within SLA window (eligible for guarantee).",
    tone: "amber",
    step: 4,
  },
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\0/g, "").replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export function normalizeSubmitatorUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.replace(/\0/g, "").trim();
  if (!trimmed || trimmed.length > 500) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = URL.parse(candidate);
  if (
    !parsed
    || !["http:", "https:"].includes(parsed.protocol)
    || parsed.username
    || parsed.password
    || !parsed.hostname.includes(".")
  ) {
    return null;
  }
  return parsed.href;
}

export function parseSubmitBatchPayload(
  input: unknown,
): { ok: true; data: ValidatedSubmitBatchInput } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Invalid JSON submission payload." };
  }
  const obj = input as Record<string, unknown>;
  const companyName = cleanText(obj.companyName, 120);
  if (!companyName || companyName.length < 2) {
    return { ok: false, error: "Enter your company name (2–120 characters)." };
  }

  const tagline = cleanText(obj.tagline, 120);
  if (!tagline) {
    return { ok: false, error: "Enter a concise product tagline (max 60 characters)." };
  }
  if (tagline.length > 60) {
    return { ok: false, error: "Tagline must be 60 characters or fewer for directory submission forms." };
  }

  const description = typeof obj.description === "string"
    ? obj.description.replace(/\0/g, "").trim()
    : "";
  if (description.length < 10 || description.length > 2000) {
    return { ok: false, error: "Enter a clear startup description (10–2000 characters)." };
  }

  const websiteUrl = normalizeSubmitatorUrl(obj.websiteUrl);
  if (!websiteUrl) {
    return { ok: false, error: "Enter a valid company website URL (e.g. https://yourstartup.com)." };
  }

  const category = cleanText(obj.category, 80) || "B2B SaaS & AI";
  const stage = cleanText(obj.stage, 60) || "early_revenue";

  let founderEmail: string | null = null;
  if (typeof obj.founderEmail === "string" && obj.founderEmail.trim()) {
    const email = obj.founderEmail.trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return { ok: false, error: "Enter a valid founder contact email." };
    }
    founderEmail = email;
  }

  const rawSlugs = Array.isArray(obj.targetSlugs) ? obj.targetSlugs : [];
  const targetSlugs: string[] = [];
  const seen = new Set<string>();
  for (const rawSlug of rawSlugs) {
    if (typeof rawSlug !== "string") continue;
    const slug = rawSlug.trim().toLowerCase();
    if (!slug) continue;
    if (slug.length > 120 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      return { ok: false, error: `Invalid target directory slug: ${slug}` };
    }
    if (!seen.has(slug)) {
      seen.add(slug);
      targetSlugs.push(slug);
    }
  }

  if (targetSlugs.length < 1 || targetSlugs.length > 50) {
    return { ok: false, error: "Select between 1 and 50 verified targets to queue." };
  }

  let requestId: string | null = null;
  if (obj.requestId !== undefined && obj.requestId !== null && obj.requestId !== "") {
    if (!isApplicationUuid(obj.requestId)) {
      return { ok: false, error: "Invalid requestId format." };
    }
    requestId = obj.requestId;
  }

  return {
    ok: true,
    data: {
      companyName,
      tagline,
      description,
      websiteUrl,
      category,
      stage,
      founderEmail,
      targetSlugs,
      tailorWithAi: obj.tailorWithAi === true,
      requestId,
    },
  };
}

export function resolveSubmitatorTargets(
  targetSlugs: string[],
  catalog: readonly OfficialOpportunity[] = officialOpportunities,
): { ok: true; targets: SubmitatorTarget[] } | { ok: false; error: string } {
  const targets: SubmitatorTarget[] = [];
  for (const slug of targetSlugs) {
    const opportunity = findOfficialOpportunity(slug, catalog);
    if (!opportunity) {
      return { ok: false, error: `Unknown submission target: ${slug}` };
    }
    if (opportunity.intake.status === "closed") {
      return { ok: false, error: `${opportunity.name} is currently closed for submissions.` };
    }
    const rawUrl = opportunity.intake.url || opportunity.sourceUrl;
    const parsedUrl = URL.parse(rawUrl);
    const submissionUrl = parsedUrl && parsedUrl.protocol === "https:" ? parsedUrl.href : opportunity.sourceUrl;
    targets.push({
      slug: opportunity.slug,
      name: opportunity.name,
      kind: opportunity.kind,
      submissionUrl,
    });
  }
  return { ok: true, targets };
}

function getSubmitatorAiConfig(): { provider: "gemini" | "groq" | null; apiKey: string; model: string } {
  const geminiKey =
    process.env.GEMINI_API_KEY
    || process.env.GOOGLE_AI_API_KEY
    || process.env.GOOGLE_GENERATIVE_AI_API_KEY
    || "";
  const groqKey = process.env.GROQ_API_KEY || "";
  const preferred = (process.env.AI_PRIMARY_PROVIDER || "").toLowerCase();

  if (preferred === "gemini" && geminiKey) {
    return { provider: "gemini", apiKey: geminiKey, model: "gemini-2.0-flash" };
  }
  if (preferred === "groq" && groqKey) {
    return { provider: "groq", apiKey: groqKey, model: "openai/gpt-oss-120b" };
  }
  if (groqKey) {
    return { provider: "groq", apiKey: groqKey, model: "openai/gpt-oss-120b" };
  }
  if (geminiKey) {
    return { provider: "gemini", apiKey: geminiKey, model: "gemini-2.0-flash" };
  }
  return { provider: null, apiKey: "", model: "deterministic" };
}

export async function tailorSubmitatorPitches(
  payload: ValidatedSubmitBatchInput,
  targets: SubmitatorTarget[],
): Promise<{ targets: SubmitatorTarget[]; tailoredWithAi: boolean; model: string }> {
  const deterministicPitch = (target: SubmitatorTarget) =>
    `${payload.companyName} — ${payload.tagline}. ${payload.description.slice(0, 240)} (${target.kind === "directory" ? "Launch profile" : "Application summary"}: ${payload.websiteUrl})`;

  const fallbackTargets = targets.map((target) => ({
    ...target,
    tailoredPitch: deterministicPitch(target),
  }));

  if (!payload.tailorWithAi) {
    return { targets: fallbackTargets, tailoredWithAi: false, model: "deterministic" };
  }

  const config = getSubmitatorAiConfig();
  if (!config.provider || !config.apiKey) {
    return { targets: fallbackTargets, tailoredWithAi: false, model: "deterministic" };
  }

  const systemPrompt = `You are the FundMe Submission Concierge formatter.
Write crisp, accurate submission blurbs (max 280 chars each) tailored for each target platform using ONLY facts provided by the founder. Never invent traction, revenue, or investors.
Return ONLY valid JSON: { "pitches": { "<slug>": "<tailored 1-2 sentence pitch>" } }.`;

  const userPrompt = JSON.stringify({
    companyName: payload.companyName,
    tagline: payload.tagline,
    category: payload.category,
    websiteUrl: payload.websiteUrl,
    description: payload.description.slice(0, 1200),
    targets: targets.map((t) => ({ slug: t.slug, name: t.name, kind: t.kind })),
  });

  try {
    const signal = AbortSignal.timeout(8_000);
    let rawJsonText = "";
    if (config.provider === "groq") {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: config.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
          temperature: 0.2,
        }),
        signal,
      });
      if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
      const data = await res.json();
      rawJsonText = data?.choices?.[0]?.message?.content || "";
    } else {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent?key=${config.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
          }),
          signal,
        },
      );
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = await res.json();
      rawJsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    }

    const parsed = JSON.parse(rawJsonText) as { pitches?: Record<string, unknown> };
    const pitchMap = parsed?.pitches && typeof parsed.pitches === "object" ? parsed.pitches : {};
    return {
      targets: targets.map((target) => {
        const candidate = pitchMap[target.slug];
        const clean = typeof candidate === "string" ? candidate.replace(/\0/g, "").trim().slice(0, 600) : "";
        return {
          ...target,
          tailoredPitch: clean || deterministicPitch(target),
        };
      }),
      tailoredWithAi: true,
      model: config.model,
    };
  } catch {
    return { targets: fallbackTargets, tailoredWithAi: false, model: "deterministic" };
  }
}

export function renderSubmitatorBatchEmail(params: {
  origin: string;
  companyName: string;
  dockets: SubmitatorDocket[];
  slaDeadlineAt: string;
  creditsUsed: number;
  freeCreditUsed: boolean;
}): { subject: string; html: string; text: string } {
  const cleanOrigin = params.origin.replace(/\/+$/, "");
  const safeCompany = escapeHtml(params.companyName);
  const trackerUrl = `${cleanOrigin}/app/tracker`;
  const slaFormatted = new Date(params.slaDeadlineAt).toUTCString();
  const creditSummary = params.freeCreditUsed
    ? params.creditsUsed > 0
      ? `1st free filing + ${params.creditsUsed} pack credits`
      : "1st free filing used"
    : `${params.creditsUsed} submission credit${params.creditsUsed === 1 ? "" : "s"}`;

  const docketRowsHtml = params.dockets
    .map((docket) => {
      const proofLink = `${cleanOrigin}${docket.proofUrl.startsWith("/") ? docket.proofUrl : `/proof/${docket.docketCode}`}`;
      return `<li style="margin-bottom:8px;">
        <strong>${escapeHtml(docket.targetName)}</strong> —
        <span style="font-family:monospace;color:#ff6b3d;">${escapeHtml(docket.docketCode)}</span>
        (<a href="${escapeHtml(proofLink)}" style="color:#171513;font-weight:600;">Verify Public Proof →</a>)
      </li>`;
    })
    .join("");

  const docketLinesText = params.dockets
    .map((docket) => {
      const proofLink = `${cleanOrigin}${docket.proofUrl.startsWith("/") ? docket.proofUrl : `/proof/${docket.docketCode}`}`;
      return `- ${docket.targetName}: ${docket.docketCode} (${proofLink})`;
    })
    .join("\n");

  const subject = `FundMe Submitator Batch Queued (${params.dockets.length} Dockets) — ${params.companyName.replace(/[\r\n]+/g, " ")}`;
  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background-color:#fcfaf7;color:#171513;padding:24px;">
  <div style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid rgba(23,21,19,0.1);padding:32px;">
    <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#ff6b3d;margin-bottom:8px;">
      FundMe • Submitator Concierge
    </div>
    <h1 style="font-size:22px;font-weight:800;margin:0 0 8px 0;">
      ${params.dockets.length} Submission Docket${params.dockets.length === 1 ? "" : "s"} Queued for ${safeCompany}
    </h1>
    <p style="font-size:14px;color:#5e5750;line-height:1.6;margin:0 0 18px 0;">
      Quota allocated: <strong>${escapeHtml(creditSummary)}</strong>. Your 48-hour delivery guarantee window runs through <strong>${escapeHtml(slaFormatted)}</strong>.
    </p>
    <div style="background:#faf8f5;border:1px solid #ede8e1;border-radius:12px;padding:16px;margin-bottom:20px;">
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#171513;margin-bottom:10px;">
        Trackable Proof Receipts
      </div>
      <ul style="font-size:13px;color:#171513;margin:0;padding-left:18px;line-height:1.5;">
        ${docketRowsHtml}
      </ul>
    </div>
    <a href="${escapeHtml(trackerUrl)}" style="display:inline-block;background-color:#171513;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 24px;border-radius:12px;">
      Open Unified Application Tracker →
    </a>
    <p style="font-size:11px;color:#746b61;margin-top:24px;border-top:1px solid #ede8e1;padding-top:14px;">
      100% Money-Back Guarantee: if any queued target lacks verifiable submission proof within 48 hours, it is flagged automatically for refund.
    </p>
  </div>
</body>
</html>`;

  const text = `FundMe Submitator Batch Queued — ${params.companyName}
Dockets queued (${params.dockets.length}) | Allocation: ${creditSummary}
48h Guarantee SLA Deadline: ${slaFormatted}

Proof Dockets:
${docketLinesText}

Open your unified tracker:
${trackerUrl}
`;

  return { subject, html, text };
}

export type ParsedInboundReply = {
  senderEmail: string;
  subject: string;
  snippet: string;
  sentiment: ReplySentiment;
  docketCode: string | null;
  applicationId: string | null;
  providerMessageId: string | null;
};

export function classifyReplySentiment(subject: string, text: string, explicit?: unknown): ReplySentiment {
  if (explicit === "interested" || explicit === "info_requested" || explicit === "passed" || explicit === "receipt") {
    return explicit;
  }
  const combined = `${subject}\n${text}`.toLowerCase();
  if (/\b(not a fit|decided to pass|unable to move forward|unfortunately|cannot proceed|not proceeding|declined)\b/.test(combined)) {
    return "passed";
  }
  if (/\b(schedule a call|office hours|partner call|calendar|calendly|love to chat|excited to learn|next round|accepted|approved|invited)\b/.test(combined)) {
    return "interested";
  }
  if (/\b(need more info|additional details|please provide|clarify|missing|verify|follow[- ]?up|send your deck|upload)\b/.test(combined)) {
    return "info_requested";
  }
  return "receipt";
}

function stripHtmlToText(input: string): string {
  return input
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractEmailString(candidate: unknown): string | null {
  if (typeof candidate === "string") {
    const angleMatch = candidate.match(/<([^<>\s@]+@[^<>\s@]+\.[^<>\s@]+)>/);
    const email = (angleMatch ? angleMatch[1] : candidate).trim().toLowerCase();
    if (email && email.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return email;
    }
    return null;
  }
  if (Array.isArray(candidate)) {
    for (const entry of candidate) {
      const extracted = extractEmailString(entry);
      if (extracted) return extracted;
    }
    return null;
  }
  if (candidate && typeof candidate === "object") {
    const obj = candidate as Record<string, unknown>;
    for (const key of ["email", "Email", "address", "Address"]) {
      const extracted = extractEmailString(obj[key]);
      if (extracted) return extracted;
    }
  }
  return null;
}

function extractSenderEmail(item: Record<string, unknown>): string | null {
  const candidates: unknown[] = [
    item.senderEmail,
    item.sender_email,
    item.sender,
    item.Sender,
    item.from,
    item.From,
    item.email,
    item.Email,
  ];
  for (const candidate of candidates) {
    const email = extractEmailString(candidate);
    if (email) return email;
  }
  return null;
}

function collectInboundSearchStrings(item: Record<string, unknown>): string[] {
  const strings: string[] = [];
  const push = (val: unknown) => {
    if (typeof val === "string" && val.trim()) strings.push(val);
    else if (Array.isArray(val)) val.forEach(push);
    else if (val && typeof val === "object") {
      Object.values(val as Record<string, unknown>).forEach(push);
    }
  };
  push(item.docketCode);
  push(item.docket_code);
  push(item.applicationId);
  push(item.application_id);
  push(item.to);
  push(item.To);
  push(item.replyTo);
  push(item.ReplyTo);
  push(item.subject);
  push(item.Subject);
  push(item.headers);
  push(item.Headers);
  push(item.text);
  push(item.snippet);
  push(item.RawTextBody);
  push(item.ExtractedMarkdownMessage);
  return strings;
}

export function parseInboundReplyPayload(body: unknown): ParsedInboundReply[] {
  if (!body || typeof body !== "object") return [];
  const root = body as Record<string, unknown>;
  const rawItems = Array.isArray(root.items) ? root.items : [root];
  const parsed: ParsedInboundReply[] = [];

  for (const rawItem of rawItems) {
    if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) continue;
    const item = rawItem as Record<string, unknown>;
    const senderEmail = extractSenderEmail(item);
    if (!senderEmail) continue;

    const subject = cleanText(item.subject ?? item.Subject ?? "", 300);
    const rawBody =
      (typeof item.snippet === "string" && item.snippet)
      || (typeof item.ExtractedMarkdownMessage === "string" && item.ExtractedMarkdownMessage)
      || (typeof item.text === "string" && item.text)
      || (typeof item.RawTextBody === "string" && item.RawTextBody)
      || (typeof item.RawHtmlBody === "string" ? stripHtmlToText(item.RawHtmlBody) : "")
      || "";
    const snippet = rawBody.replace(/\0/g, "").replace(/\s+/g, " ").trim().slice(0, 600);

    const searchCorpus = collectInboundSearchStrings(item).join("\n");
    const explicitDocket = typeof (item.docketCode ?? item.docket_code) === "string"
      ? String(item.docketCode ?? item.docket_code).trim().toUpperCase()
      : null;
    const docketMatch = explicitDocket && /^FD-SUB-[A-Z0-9-]{4,32}$/.test(explicitDocket)
      ? explicitDocket
      : searchCorpus.match(/\b(FD-SUB-[A-Z0-9-]{4,32})\b/i)?.[1]?.toUpperCase() ?? null;

    const explicitAppId = item.applicationId ?? item.application_id;
    let applicationId: string | null = isApplicationUuid(explicitAppId) ? explicitAppId : null;
    if (!applicationId) {
      const uuidMatch = searchCorpus.match(/\b([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\b/i);
      if (uuidMatch && isApplicationUuid(uuidMatch[1])) {
        applicationId = uuidMatch[1].toLowerCase();
      }
    }

    const providerMsgRaw = item.providerMessageId ?? item.MessageId ?? item["message-id"];
    const providerMessageId = typeof providerMsgRaw === "string" && providerMsgRaw.trim()
      ? providerMsgRaw.trim().slice(0, 250)
      : null;

    parsed.push({
      senderEmail,
      subject,
      snippet,
      sentiment: classifyReplySentiment(subject, snippet, item.sentiment),
      docketCode: docketMatch,
      applicationId,
      providerMessageId,
    });
  }

  return parsed;
}
