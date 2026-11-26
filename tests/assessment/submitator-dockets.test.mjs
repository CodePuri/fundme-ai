import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";

import {
  parseSubmitBatchPayload,
  resolveSubmitatorTargets,
  renderSubmitatorBatchEmail,
  parseInboundReplyPayload,
  escapeHtml,
} from "../../lib/applications/submitator.ts";
import { officialOpportunities } from "../../lib/opportunities/inventory.ts";
import { DIRECTORY_PLATFORMS } from "../../components/public/homepage-v2/submitator-data.ts";

test("Neon migration 005 defines RLS-protected tables and grants SECURITY DEFINER RPCs to fundme_runtime", () => {
  const sql = fs.readFileSync(path.resolve("database/neon/005-submitator-dockets-and-perks.sql"), "utf8");
  assert.ok(sql.includes("CREATE TABLE IF NOT EXISTS public.submission_batches"));
  assert.ok(sql.includes("CREATE TABLE IF NOT EXISTS public.submission_dockets"));
  assert.ok(sql.includes("CREATE TABLE IF NOT EXISTS public.partner_replies"));
  assert.ok(sql.includes("ENABLE ROW LEVEL SECURITY"));
  assert.ok(sql.includes("REVOKE ALL ON TABLE public.submission_batches, public.submission_dockets, public.partner_replies FROM PUBLIC"));

  for (const fn of [
    "create_submitator_batch",
    "get_public_docket_proof",
    "list_tracker_dockets",
    "record_partner_reply",
    "list_due_fundme_subscription_intents",
    "flag_due_submission_batch_sla",
  ]) {
    assert.ok(sql.includes(`public.${fn}`), `Missing RPC ${fn} in 005 migration`);
  }
  assert.ok(sql.includes("TO fundme_runtime"), "Must grant execute permissions to fundme_runtime");
  assert.ok(
    !sql.includes("v_docket record") && !sql.includes("v_app record"),
    "record_partner_reply must use typed scalar variables instead of unassigned record variables (SQLSTATE 55000)",
  );
  assert.ok(sql.includes("v_docket_id uuid := NULL"));
  assert.ok(sql.includes("v_app_id uuid := NULL"));
});

test("parseSubmitBatchPayload validates tagline length <= 60, URL, and target slugs", () => {
  const tooLongTagline = parseSubmitBatchPayload({
    companyName: "PayPilot",
    tagline: "A".repeat(61),
    description: "Automated GST reconciliation for SMEs across India.",
    websiteUrl: "paypilot.ai",
    category: "FinTech",
    targetSlugs: ["product-hunt"],
  });
  assert.equal(tooLongTagline.ok, false);

  const badUrl = parseSubmitBatchPayload({
    companyName: "PayPilot",
    tagline: "Automated GST ops",
    description: "Automated GST reconciliation for SMEs across India.",
    websiteUrl: "javascript:alert(1)",
    category: "FinTech",
    targetSlugs: ["product-hunt"],
  });
  assert.equal(badUrl.ok, false);

  const valid = parseSubmitBatchPayload({
    companyName: "PayPilot",
    tagline: "Automated GST ops",
    description: "Automated GST reconciliation for SMEs across India.",
    websiteUrl: "paypilot.ai",
    category: "FinTech",
    targetSlugs: ["product-hunt", "betalist", "product-hunt"],
    tailorWithAi: true,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.websiteUrl, "https://paypilot.ai/");
    assert.deepEqual(valid.data.targetSlugs, ["product-hunt", "betalist"]);
  }
});

test("resolveSubmitatorTargets syncs with official-inventory.json and rejects closed or unknown slugs", () => {
  const inventoryDirs = officialOpportunities
    .filter((o) => o.kind === "directory" && o.intake.status !== "closed")
    .map((o) => o.slug);

  assert.deepEqual(
    DIRECTORY_PLATFORMS.map((d) => d.id),
    inventoryDirs,
    "submitator-data.ts DIRECTORY_PLATFORMS must stay synced 1:1 with official-inventory.json directories",
  );

  const resolved = resolveSubmitatorTargets(["product-hunt", "saashub"]);
  assert.equal(resolved.ok, true);
  if (resolved.ok) {
    assert.equal(resolved.targets.length, 2);
    assert.ok(resolved.targets[0].submissionUrl.startsWith("https://"));
  }

  const closedRejected = resolveSubmitatorTargets(["startup-india-seed-fund"]);
  assert.equal(closedRejected.ok, false);

  const unknownRejected = resolveSubmitatorTargets(["nonexistent-directory"]);
  assert.equal(unknownRejected.ok, false);
});

test("renderSubmitatorBatchEmail escapes HTML and includes /proof and /app/tracker links", () => {
  assert.equal(escapeHtml(`<script>alert("x")</script>`), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");

  const email = renderSubmitatorBatchEmail({
    origin: "https://tryfundme.in",
    companyName: `<img src=x onerror="alert(1)"> Acme`,
    dockets: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        docketCode: "FD-SUB-AB12CD34",
        targetSlug: "product-hunt",
        targetName: "Product Hunt",
        targetKind: "directory",
        status: "queued",
        submissionUrl: "https://www.producthunt.com/posts/new",
        proofUrl: "/proof/FD-SUB-AB12CD34",
        createdAt: "2026-11-26T10:00:00Z",
        updatedAt: "2026-11-26T10:00:00Z",
      },
    ],
    slaDeadlineAt: "2026-11-28T10:00:00Z",
    creditsUsed: 0,
    freeCreditUsed: true,
  });

  assert.ok(!email.html.includes("<img src=x"), "Founder company name must be HTML-escaped");
  assert.ok(email.html.includes("https://tryfundme.in/proof/FD-SUB-AB12CD34"), "Must link public proof URL");
  assert.ok(email.html.includes("https://tryfundme.in/app/tracker"), "Must link tracker URL");
});

test("parseInboundReplyPayload extracts docketCode/applicationId and classifies sentiment", () => {
  const replies = parseInboundReplyPayload({
    items: [
      {
        MessageId: "<msg-123@brevo.test>",
        From: { Address: "Partner@Surge.example", Name: "Surge Team" },
        To: [{ Address: "reply+FD-SUB-AB12CD34@email.tryfundme.in" }],
        Subject: "Re: Application Docket FD-SUB-AB12CD34",
        ExtractedMarkdownMessage: "We'd love to schedule a call for next week's partner screening!",
      },
      {
        "message-id": "msg-456",
        senderEmail: "grant-office@nidhi.example",
        applicationId: "22222222-2222-4222-8222-222222222222",
        subject: "Additional details requested",
        text: "Please provide your incorporation certificate to verify eligibility.",
      },
    ],
  });

  assert.equal(replies.length, 2);
  assert.equal(replies[0].docketCode, "FD-SUB-AB12CD34");
  assert.equal(replies[0].sentiment, "interested");
  assert.equal(replies[0].senderEmail, "partner@surge.example");
  assert.equal(replies[1].applicationId, "22222222-2222-4222-8222-222222222222");
  assert.equal(replies[1].sentiment, "info_requested");

  const nestedSenders = parseInboundReplyPayload({
    items: [
      {
        sender: { email: "partner@ycombinator.com" },
        subject: "Re: Startup Application [FD-SUB-TEST9999]",
        text: "Thank you for applying...",
        "message-id": "<judge-test-inbound@example.com>",
      },
      {
        Sender: { Address: "Accelerator Desk <desk@techstars.example>" },
        subject: "Re: Application FD-SUB-ABCD1234",
        text: "Received your pitch.",
        "message-id": "<ts-inbound@example.com>",
      },
      {
        from: { address: "grants@birac.example" },
        applicationId: "33333333-3333-4333-8333-333333333333",
        subject: "BIRAC acknowledgement",
        text: "Application logged.",
      },
    ],
  });

  assert.equal(nestedSenders.length, 3);
  assert.equal(nestedSenders[0].senderEmail, "partner@ycombinator.com");
  assert.equal(nestedSenders[0].docketCode, "FD-SUB-TEST9999");
  assert.equal(nestedSenders[0].providerMessageId, "<judge-test-inbound@example.com>");
  assert.equal(nestedSenders[1].senderEmail, "desk@techstars.example");
  assert.equal(nestedSenders[1].docketCode, "FD-SUB-ABCD1234");
  assert.equal(nestedSenders[2].senderEmail, "grants@birac.example");
  assert.equal(nestedSenders[2].applicationId, "33333333-3333-4333-8333-333333333333");
});

test("tracker-summary, inbound-reply, /proof/[docketId], and SubmitatorEngine use real DB/API contracts", () => {
  const summary = fs.readFileSync(path.resolve("app/api/applications/tracker-summary/route.ts"), "utf8");
  assert.ok(!summary.includes('"ready_to_file"'), "Must not filter on nonexistent ready_to_file DB status");
  assert.ok(summary.includes("list_tracker_dockets"), "Must combine submission_dockets & partner_replies");

  const inbound = fs.readFileSync(path.resolve("app/api/email/inbound-reply/route.ts"), "utf8");
  assert.ok(inbound.includes("BREVO_WEBHOOK_SECRET"));
  assert.ok(inbound.includes("authorizedEmailRequest"));
  assert.ok(inbound.includes("record_partner_reply"));

  const proofPage = fs.readFileSync(path.resolve("app/proof/[docketId]/page.tsx"), "utf8");
  assert.ok(proofPage.includes("get_public_docket_proof"));
  assert.ok(!proofPage.includes("owner_clerk_id"));
  assert.ok(!proofPage.includes("founderEmail"));

  const engine = fs.readFileSync(path.resolve("components/public/homepage-v2/submitator-engine.tsx"), "utf8");
  assert.ok(!engine.includes("setTimeout("), "SubmitatorEngine must call real API instead of setTimeout fake docket");
  assert.ok(!engine.includes("FD-SUB-9402"), "Fake hardcoded docket ID must be removed");
  assert.ok(engine.includes("/api/applications/submit-batch"));
  assert.ok(engine.includes("toast.promise("));
  assert.ok(engine.includes("/sign-up?redirect_url="));
});

test("HTTP routes: submit-batch, inbound-reply, and tracker-summary enforce auth, credits, Brevo escaping, and DB contracts", async (context) => {
  const project = new URL("../../", import.meta.url);
  const batchId = randomUUID();
  const docketId = randomUUID();
  const recordedReplies = [];
  const recordedBatches = [];
  const brevoPayloads = [];

  globalThis.__submitatorAuthUser = null;
  globalThis.__submitatorBalance = { free: "available", credits: 0 };
  globalThis.__submitatorDb = {
    async application_credit_balance() {
      return { data: globalThis.__submitatorBalance, error: null };
    },
    async create_submitator_batch(p) {
      recordedBatches.push(p);
      return {
        data: {
          ok: true,
          idempotent: false,
          batchId,
          slaDeadlineAt: "2026-11-28T10:00:00Z",
          guaranteeStatus: "active",
          creditsUsed: 0,
          freeCreditUsed: true,
          remainingCredits: 0,
          dockets: [
            {
              id: docketId,
              docketCode: "FD-SUB-A1B2C3D4",
              targetSlug: "product-hunt",
              targetName: "Product Hunt",
              targetKind: "directory",
              status: "queued",
              submissionUrl: "https://www.producthunt.com/posts/new",
              proofUrl: "/proof/FD-SUB-A1B2C3D4",
              createdAt: "2026-11-26T10:00:00Z",
              updatedAt: "2026-11-26T10:00:00Z",
            },
          ],
        },
        error: null,
      };
    },
    async insertAnalytics() {
      return { data: [], error: null };
    },
    async record_partner_reply(p) {
      recordedReplies.push(p);
      return { data: { ok: true, matched: true, duplicate: false, replyId: randomUUID() }, error: null };
    },
    async list_funding_applications() {
      return {
        data: {
          hasStartup: true,
          applications: [
            {
              id: randomUUID(),
              opportunity_slug: "y-combinator",
              opportunity_name: "Y Combinator",
              workflow_slug: "yc-w26",
              destination_url: "https://www.ycombinator.com/apply",
              status: "founder_reported",
              packet_version: 1,
              updated_at: "2026-11-26T09:00:00Z",
            },
          ],
        },
        error: null,
      };
    },
    async list_tracker_dockets() {
      return {
        data: {
          batches: [],
          dockets: [
            {
              id: docketId,
              docketCode: "FD-SUB-A1B2C3D4",
              targetSlug: "product-hunt",
              targetName: "Product Hunt",
              targetKind: "directory",
              status: "queued",
              submissionUrl: "https://www.producthunt.com/posts/new",
              proofUrl: "/proof/FD-SUB-A1B2C3D4",
              guaranteeStatus: "active",
              createdAt: "2026-11-26T10:00:00Z",
              updatedAt: "2026-11-26T10:00:00Z",
            },
          ],
          replies: [
            {
              id: randomUUID(),
              applicationId: null,
              docketId,
              docketCode: "FD-SUB-A1B2C3D4",
              targetName: "Product Hunt",
              senderEmail: "team@producthunt.example",
              subject: "Launch queued",
              snippet: "Confirmed",
              sentiment: "receipt",
              receivedAt: "2026-11-26T10:05:00Z",
            },
          ],
        },
        error: null,
      };
    },
  };

  const hooks = registerHooks({
    resolve(specifier, options, nextResolve) {
      if (specifier === "@/lib/db/database") {
        return {
          url: "data:text/javascript,export function getDatabase(){return globalThis.__submitatorDb}",
          shortCircuit: true,
        };
      }
      if (specifier === "@clerk/nextjs/server") {
        return {
          url: "data:text/javascript,export async function auth(){return {userId:globalThis.__submitatorAuthUser}} export async function currentUser(){return globalThis.__submitatorAuthUser ? {primaryEmailAddress:{emailAddress:'founder@acme.ai',verification:{status:'verified'}}} : null}",
          shortCircuit: true,
        };
      }
      if (specifier === "next/server") return nextResolve("next/server.js", options);
      if (specifier.startsWith("@/")) {
        return nextResolve(new URL(`${specifier.slice(2)}.ts`, project).href, options);
      }
      if (
        specifier.startsWith(".")
        && options.parentURL?.startsWith(project.href)
        && !options.parentURL.includes("/node_modules/")
        && !/\.[a-z]+$/.test(specifier)
      ) {
        return nextResolve(`${specifier}.ts`, options);
      }
      return nextResolve(specifier, options);
    },
  });
  context.after(() => {
    hooks.deregister();
    delete globalThis.__submitatorDb;
    delete globalThis.__submitatorAuthUser;
    delete globalThis.__submitatorBalance;
  });

  const envBackup = new Map();
  const testEnv = {
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_synthetic",
    CLERK_SECRET_KEY: "sk_test_synthetic",
    BREVO_API_KEY: "xkeysib-synthetic-test-key",
    BREVO_FROM_EMAIL: "notifications@email.tryfundme.in",
    BREVO_WEBHOOK_SECRET: "brevo_webhook_secret_32_characters_long_1234",
    NEXT_PUBLIC_APP_URL: "https://tryfundme.in",
  };
  for (const [key, value] of Object.entries(testEnv)) {
    envBackup.set(key, process.env[key]);
    process.env[key] = value;
  }
  context.after(() => {
    for (const [key, prev] of envBackup.entries()) {
      if (prev === undefined) delete process.env[key];
      else process.env[key] = prev;
    }
  });

  context.mock.method(globalThis, "fetch", async (input, init) => {
    const url = new URL(String(input));
    if (url.hostname === "api.brevo.com") {
      brevoPayloads.push(JSON.parse(String(init.body)));
      return new Response(JSON.stringify({ messageId: "<brevo-msg-1>" }), { status: 201 });
    }
    throw new Error(`Unexpected fetch host: ${url.hostname}`);
  });

  const submitBatchRoute = await import("../../app/api/applications/submit-batch/route.ts");
  const inboundReplyRoute = await import("../../app/api/email/inbound-reply/route.ts");
  const trackerSummaryRoute = await import("../../app/api/applications/tracker-summary/route.ts");

  // 1. Unauthenticated submit-batch -> 401
  const unauthRes = await submitBatchRoute.POST(
    new Request("https://tryfundme.in/api/applications/submit-batch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    }),
  );
  assert.equal(unauthRes.status, 401);

  // 2. Unauthenticated tracker-summary -> sample benchmark
  const unauthSummaryRes = await trackerSummaryRoute.GET();
  assert.equal(unauthSummaryRes.status, 200);
  const unauthSummary = await unauthSummaryRes.json();
  assert.equal(unauthSummary.authenticated, false);
  assert.equal(unauthSummary.isSampleBenchmark, true);

  // 3. Authenticated insufficient credits -> 409 INSUFFICIENT_CREDITS
  globalThis.__submitatorAuthUser = "user_submitator_test";
  globalThis.__submitatorBalance = { free: "used", credits: 0 };
  const noCreditsRes = await submitBatchRoute.POST(
    new Request("https://tryfundme.in/api/applications/submit-batch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        companyName: "Acme <script>alert(1)</script>",
        tagline: "Fast GST filings",
        description: "Automated GST compliance for Indian SMBs across 10k businesses.",
        websiteUrl: "https://acme.ai",
        category: "FinTech",
        targetSlugs: ["product-hunt"],
      }),
    }),
  );
  assert.equal(noCreditsRes.status, 409);
  const noCreditsBody = await noCreditsRes.json();
  assert.equal(noCreditsBody.code, "INSUFFICIENT_CREDITS");
  assert.equal(noCreditsBody.checkoutUrl, "/app/settings?checkout=pack");

  // 4. Authenticated free slot available -> 200 + escaped Brevo email
  globalThis.__submitatorBalance = { free: "available", credits: 0 };
  const okRes = await submitBatchRoute.POST(
    new Request("https://tryfundme.in/api/applications/submit-batch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        companyName: "Acme <script>alert(1)</script>",
        tagline: "Fast GST filings",
        description: "Automated GST compliance for Indian SMBs across 10k businesses.",
        websiteUrl: "https://acme.ai",
        category: "FinTech",
        targetSlugs: ["product-hunt"],
      }),
    }),
  );
  assert.equal(okRes.status, 200);
  const okBody = await okRes.json();
  assert.equal(okBody.ok, true);
  assert.equal(okBody.dockets[0].docketCode, "FD-SUB-A1B2C3D4");
  assert.equal(okBody.proofUrl, "/proof/FD-SUB-A1B2C3D4");
  assert.equal(okBody.emailDispatched, true);
  assert.equal(recordedBatches.length, 1);
  assert.equal(brevoPayloads.length, 1);
  assert.ok(!brevoPayloads[0].htmlContent.includes("<script>alert(1)</script>"));
  assert.ok(brevoPayloads[0].htmlContent.includes("https://tryfundme.in/proof/FD-SUB-A1B2C3D4"));
  assert.ok(brevoPayloads[0].htmlContent.includes("https://tryfundme.in/app/tracker"));

  // 5. Authenticated tracker-summary combines funding_applications + submission_dockets + partner_replies
  const authSummaryRes = await trackerSummaryRoute.GET();
  assert.equal(authSummaryRes.status, 200);
  const authSummary = await authSummaryRes.json();
  assert.equal(authSummary.authenticated, true);
  assert.equal(authSummary.dockets.length, 1);
  assert.equal(authSummary.applications.length, 1);
  assert.equal(authSummary.replies.length, 1);
  assert.equal(authSummary.stats.docketsGenerated, 2);
  assert.equal(authSummary.stats.repliesReceived, 1);

  // 6. Inbound reply rejects invalid bearer and accepts valid bearer
  const unauthInbound = await inboundReplyRoute.POST(
    new Request("https://tryfundme.in/api/email/inbound-reply", {
      method: "POST",
      headers: { authorization: "Bearer wrong-secret", "content-type": "application/json" },
      body: JSON.stringify({}),
    }),
  );
  assert.equal(unauthInbound.status, 401);

  const okInbound = await inboundReplyRoute.POST(
    new Request("https://tryfundme.in/api/email/inbound-reply", {
      method: "POST",
      headers: { authorization: `Bearer ${testEnv.BREVO_WEBHOOK_SECRET}`, "content-type": "application/json" },
      body: JSON.stringify({
        senderEmail: "partner@surge.example",
        subject: "Re: FD-SUB-A1B2C3D4",
        text: "Let us schedule a partner call next Tuesday.",
        providerMessageId: "msg-inbound-1",
      }),
    }),
  );
  assert.equal(okInbound.status, 200);
  const okInboundBody = await okInbound.json();
  assert.equal(okInboundBody.ok, true);
  assert.equal(okInboundBody.matched, 1);
  assert.equal(recordedReplies.length, 1);
  assert.equal(recordedReplies[0].p_docket_code, "FD-SUB-A1B2C3D4");
  assert.equal(recordedReplies[0].p_application_id, null);
  assert.equal(recordedReplies[0].p_sentiment, "interested");

  // 7. Inbound reply accepts object-shaped { sender: { email } } and application-only null docketCode
  const objectSenderInbound = await inboundReplyRoute.POST(
    new Request("https://tryfundme.in/api/email/inbound-reply", {
      method: "POST",
      headers: { authorization: `Bearer ${testEnv.BREVO_WEBHOOK_SECRET}`, "content-type": "application/json" },
      body: JSON.stringify({
        sender: { email: "partner@ycombinator.com" },
        subject: "Re: Startup Application [FD-SUB-TEST9999]",
        text: "Thank you for applying...",
        "message-id": "<judge-test-inbound@example.com>",
      }),
    }),
  );
  assert.equal(objectSenderInbound.status, 200);
  const objectSenderBody = await objectSenderInbound.json();
  assert.equal(objectSenderBody.ok, true);
  assert.equal(objectSenderBody.processed, 1);
  assert.equal(objectSenderBody.matched, 1);
  assert.equal(recordedReplies.length, 2);
  assert.equal(recordedReplies[1].p_sender_email, "partner@ycombinator.com");
  assert.equal(recordedReplies[1].p_docket_code, "FD-SUB-TEST9999");
  assert.equal(recordedReplies[1].p_application_id, null);

  const appOnlyInbound = await inboundReplyRoute.POST(
    new Request("https://tryfundme.in/api/email/inbound-reply", {
      method: "POST",
      headers: { authorization: `Bearer ${testEnv.BREVO_WEBHOOK_SECRET}`, "content-type": "application/json" },
      body: JSON.stringify({
        Sender: { Address: "grant-office@nidhi.example" },
        applicationId: "44444444-4444-4444-8444-444444444444",
        subject: "Grant review update",
        text: "Thank you for applying.",
      }),
    }),
  );
  assert.equal(appOnlyInbound.status, 200);
  const appOnlyBody = await appOnlyInbound.json();
  assert.equal(appOnlyBody.processed, 1);
  assert.equal(recordedReplies.length, 3);
  assert.equal(recordedReplies[2].p_sender_email, "grant-office@nidhi.example");
  assert.equal(recordedReplies[2].p_docket_code, null);
  assert.equal(recordedReplies[2].p_application_id, "44444444-4444-4444-8444-444444444444");
});
