import { clerkClient } from "@clerk/nextjs/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import { readPublishedCatalog } from "@/lib/opportunities/catalog-server";
import type { OfficialOpportunity } from "@/lib/opportunities/inventory";
import { readStartupProfile } from "@/lib/opportunities/server";
import { sendTransactionalEmail } from "./brevo";
import { digestOpportunities, digestTitle, emailSchedule, updateJobs, type UpdateKind } from "./digest";
import { defaultEmailPreferences, type EmailPreferences } from "./preferences";
import { emailUnsubscribeToken, recipientHash, verifiedPrimaryEmail, type UnsubscribeScope } from "./security";

type PreferenceRow = {
  owner: string;
  city: string;
  niche: string;
  deadline_days: number;
  recipient_hash: string | null;
  alerts_consent: string | null;
  newsletter_consent: string | null;
  updated_at: string;
};

const lifecycle = {
  welcome: ["Welcome to FundMe", "Your startup workspace is ready. You can review your profile and find opportunities to explore."],
  receipt: ["FundMe verified your application receipt", "Our team verified an application delivery receipt. View it in your tracker. Delivery does not imply acceptance or funding."],
  payment_receipt: ["FundMe payment confirmed", "FundMe confirmed your payment. Review your credit balance and subscription details in settings."],
  renewal: ["FundMe renewal confirmed", "FundMe confirmed your renewal payment. Review your current cycle in settings."],
  payment_failed: ["FundMe subscription payment needs attention", "The provider reported a payment issue. Review your subscription in settings."],
  cancellation: ["FundMe subscription cancelled", "The provider confirmed your cancellation. You can check your remaining balance and paid-through date in settings."],
  low_credit: ["FundMe filing credit balance is low", "You have one or fewer available paid filing credits. Review your remaining balance in settings."],
} as const;

type Job = {
  id: string;
  owner: string;
  kind: keyof typeof lifecycle | UpdateKind;
  event_key: string;
  consent: string | null;
  lease: string;
};

export function readEmailPreferences(row: PreferenceRow | null, emailHash = row?.recipient_hash): EmailPreferences {
  return row ? {
    city: row.city, niche: row.niche, deadlineDays: row.deadline_days,
    alerts: Boolean(emailHash && row.recipient_hash === emailHash && row.alerts_consent),
    newsletter: Boolean(emailHash && row.recipient_hash === emailHash && row.newsletter_consent),
  } : defaultEmailPreferences;
}

export async function getEmailPreferences(db: SupabaseClient, owner: string) {
  const { data, error } = await db.from("fundme_email_preferences").select("*").eq("owner", owner).maybeSingle<PreferenceRow>();
  if (error) throw new Error("Email preferences unavailable.");
  return data;
}

export async function emailDigestPreview(db: SupabaseClient, owner: string, preferences: EmailPreferences, now: number, catalog?: readonly OfficialOpportunity[]) {
  const [{ profile }, published] = await Promise.all([readStartupProfile(db, owner), catalog ?? readPublishedCatalog(db)]);
  return digestOpportunities(preferences, profile, now, published);
}

async function writeUpdates(db: SupabaseClient, row: PreferenceRow, now: number, newsletterOnly: boolean, catalog: readonly OfficialOpportunity[]) {
  const preferences = readEmailPreferences(row);
  const opportunities = await emailDigestPreview(db, row.owner, preferences, now, catalog);
  const jobs = updateJobs(preferences, opportunities, emailSchedule(now).week)
    .filter(({ kind }) => !newsletterOnly || kind === "newsletter");
  if (!jobs.length) return 0;
  const { error, data } = await db.rpc("queue_fundme_email_updates", {
    p_owner: row.owner, p_preferences_at: row.updated_at, p_jobs: jobs,
  });
  if (error) throw new Error("Email jobs could not be queued.");
  return typeof data === "number" ? data : 0;
}

export async function queueDailyUpdates(db: SupabaseClient, now: number, newsletterOnly = false) {
  const day = emailSchedule(now).day;
  let query = db.from("fundme_email_preferences").select("*")
    .order("scanned_on", { ascending: true, nullsFirst: true }).order("owner").limit(50);
  query = newsletterOnly ? query.not("newsletter_consent", "is", null)
    : query.or("alerts_consent.not.is.null,newsletter_consent.not.is.null").or(`scanned_on.is.null,scanned_on.lt.${day}`);
  const { data, error } = await query.returns<PreferenceRow[]>();
  if (error) throw new Error("Email preference scan failed.");
  const catalog = data.length ? await readPublishedCatalog(db) : [];
  let queued = 0;
  for (let offset = 0; offset < data.length; offset += 5) {
    const counts = await Promise.all(data.slice(offset, offset + 5).map(async (row) => {
      const count = await writeUpdates(db, row, now, newsletterOnly, catalog);
      if (!newsletterOnly) {
        const { error: scanError } = await db.from("fundme_email_preferences").update({ scanned_on: day })
          .eq("owner", row.owner).eq("updated_at", row.updated_at);
        if (scanError) throw new Error("Email scan progress could not be recorded.");
      }
      return count;
    }));
    queued += counts.reduce((sum, count) => sum + count, 0);
  }
  return queued;
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function renderMessage(subject: string, content: string[], links: { label: string; url: string }[]) {
  return {
    subject,
    text: [...content, ...links.map(({ label, url }) => `${label}: ${url}`)].join("\n\n"),
    html: [
      ...content.map((line) => `<p>${escapeHtml(line)}</p>`),
      ...links.map(({ label, url }) => `<p><a href="${escapeHtml(url)}">${escapeHtml(label)}</a></p>`),
    ].join(""),
  };
}

async function jobMessage(db: SupabaseClient, job: Job, origin: URL, unsubscribeSecret: string, now: number) {
  if (!job.consent && Object.hasOwn(lifecycle, job.kind)) {
    const [subject, body] = lifecycle[job.kind as keyof typeof lifecycle];
    if (job.kind === "low_credit" || job.kind === "payment_failed") {
      const { data, error } = await db.rpc("application_credit_balance", { p_owner: job.owner });
      if (error) throw new Error("Credit balance unavailable.");
      if (job.kind === "low_credit" && (data?.credits > 1 || data?.free === "available")) return null;
      if (job.kind === "payment_failed" && !["pending", "halted"].includes(data?.subscription?.status)) return null;
    }
    const path = job.kind === "receipt" ? "/app/tracker" : job.kind === "welcome" ? "/app" : "/app/settings";
    return { message: renderMessage(subject, [body], [{ label: "Open FundMe", url: new URL(path, origin).href }]) };
  }
  if (!job.consent) return null;
  const prefs = await getEmailPreferences(db, job.owner);
  const scope: UnsubscribeScope = job.kind === "newsletter" ? "newsletter" : "alerts";
  if (!prefs || job.consent !== (scope === "newsletter" ? prefs.newsletter_consent : prefs.alerts_consent)) return null;
  const preferences = readEmailPreferences(prefs);
  const opportunities = await emailDigestPreview(db, job.owner, preferences, now);
  const items = scope === "newsletter" && job.event_key === emailSchedule(now).week ? opportunities.slice(0, 5)
    : opportunities.filter((item) => job.kind === "deadline" ? `${item.slug}:${item.deadline}` === job.event_key
      : job.kind === "new_opportunity" && item.isNew && item.slug === job.event_key);
  if (!items.length) return null;
  const path = `/email/unsubscribe/${emailUnsubscribeToken(job.consent, scope, unsubscribeSecret)}`;
  const title = scope === "newsletter" ? digestTitle(preferences) : job.kind === "deadline"
    ? `Upcoming opportunity deadline · ${items[0].name}` : `New opportunity in FundMe · ${items[0].name}`;
  return {
    preferencesAt: prefs.updated_at,
    message: renderMessage(title, [
      "Review the official window and eligibility terms before applying.",
      ...items.map(({ name, window }) => `${name}\n${window}`),
    ], [
      ...items.flatMap(({ slug, name, sourceUrl }) => [
        { label: `Review ${name} in FundMe`, url: new URL(`/search/${slug}/draft`, origin).href },
        { label: `Official source for ${name}`, url: sourceUrl },
      ]),
      { label: scope === "newsletter" ? "Unsubscribe from weekly digests" : "Unsubscribe from opportunity alerts", url: new URL(path, origin).href },
    ]),
  };
}

export async function processEmailJobs(db: SupabaseClient, origin: URL, unsubscribeSecret: string, now: number) {
  const { data, error } = await db.rpc("claim_fundme_email_jobs", { p_limit: 25 });
  if (error || !Array.isArray(data)) throw new Error("Email job claim failed.");
  const jobs = data as Job[];
  if (!jobs.length) return 0;
  const clerk = await clerkClient();
  const users = await clerk.users.getUserList({ userId: [...new Set(jobs.map(({ owner }) => owner))], limit: 25 });
  const recipients = new Map(users.data.map((user) => [
    user.id, verifiedPrimaryEmail(user)?.emailAddress ?? null,
  ]));
  const results = await Promise.allSettled(jobs.map(async (job) => {
    async function transition(state: string, fields: Record<string, string | null> = {}) {
      const result = await db.rpc("transition_fundme_email_job", { p_id: job.id, p_lease: job.lease, p_state: state, ...fields });
      if (result.error) throw new Error("Email job transition failed.");
      return result.data === true;
    }
    let prepared;
    try {
      prepared = await jobMessage(db, job, origin, unsubscribeSecret, now);
    } catch {
      await transition("retry", { p_outcome: "message_preparation_failed" });
      return;
    }
    const email = recipients.get(job.owner);
    if (!email || !prepared) {
      await transition("skipped", { p_outcome: email ? "no_longer_relevant" : "no_verified_recipient" });
      return;
    }
    if (!(await transition("dispatching", { p_email_hash: recipientHash(email), p_preferences_at: prepared.preferencesAt ?? null }))) return;
    const outcome = await sendTransactionalEmail(email, prepared.message, { idempotencyKey: job.id, correlation: `fundme-job:${job.id}` });
    if (outcome.ok) await transition("sent", { p_provider: outcome.messageId ?? null });
    else await transition(outcome.ambiguous ? "unknown" : outcome.retryable ? "retry" : "dead", { p_outcome: outcome.error });
  }));
  if (results.some(({ status }) => status === "rejected")) throw new Error("Email job processing failed.");
  return jobs.length;
}
