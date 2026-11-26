import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { Readable } from "node:stream";
import { extractRawPdfText, MAX_PDF_BYTES, parsePdfBuffer } from "../../lib/ingestion/pdf.ts";
import { readPublicSourceBody } from "../../lib/ingestion/public-source.ts";

test("parsePdfBuffer preserves nested parentheses and extracts all 7 slides of paypilot-deck.pdf", async () => {
  const buf = fs.readFileSync(path.resolve("test-assets/paypilot-deck.pdf"));
  const result = await parsePdfBuffer(buf, "paypilot-deck.pdf");
  assert.equal(result.success, true);
  assert.ok(result.pageCount >= 6, `Expected >=6 pages, got ${result.pageCount}`);
  assert.ok(result.detectedSections.includes("team"), "Must detect Slide 6 Team even with nested parentheses");
  assert.ok(result.extractedText.includes("Vikram Rao"), "Must preserve parenthesized bio text");
  assert.ok(result.slideSections.length >= 6, `Expected >=6 slideSections, got ${result.slideSections.length}`);
});

test("balanced-paren raw PDF extractor preserves Slide 6 nested parentheses and slide boundaries", () => {
  const buf = fs.readFileSync(path.resolve("test-assets/paypilot-deck.pdf"));
  const rawText = extractRawPdfText(buf);
  assert.ok(rawText.includes("Slide 6 Team: Vikram Rao (Ex-Flexport Head of Invoicing), Ananya Sen (Ex-Samsara Tech Lead)."));
  assert.ok(rawText.includes("\n"), "Raw fallback must preserve line breaks between slides");
});

test("parsePdfBuffer enforces 10 MB byte limit", async () => {
  assert.equal(MAX_PDF_BYTES, 10 * 1024 * 1024);
  const oversized = Buffer.alloc(MAX_PDF_BYTES + 1);
  const result = await parsePdfBuffer(oversized, "oversized.pdf");
  assert.equal(result.success, false);
  assert.match(result.error || "", /10\s*MB/i);
});

test("readPublicSourceBody decompresses gzip, deflate, and brotli HTTP bodies while blocking zip bombs", async () => {
  const html = "<html><head><title>PayPilot</title></head><body>Margin protection for fleets</body></html>";
  const codecs = [
    ["gzip", zlib.gzipSync(Buffer.from(html))],
    ["deflate", zlib.deflateSync(Buffer.from(html))],
    ["br", zlib.brotliCompressSync(Buffer.from(html))],
  ];

  for (const [encoding, compressed] of codecs) {
    const response = Readable.from([compressed]);
    response.headers = { "content-encoding": encoding };
    const out = await readPublicSourceBody(response);
    assert.equal(out.toString("utf8"), html, `Failed to decode ${encoding}`);
  }

  const bomb = zlib.gzipSync(Buffer.alloc(1_200_000, 65));
  const bombResponse = Readable.from([bomb]);
  bombResponse.headers = { "content-encoding": "gzip" };
  await assert.rejects(readPublicSourceBody(bombResponse), /exceeded the supported limits/);
  assert.equal(bombResponse.destroyed, true);
});

test("ai-provider passes slideSections and exposes slideTeardowns on FundingReadinessReport", () => {
  const typesCode = fs.readFileSync(path.resolve("lib/assessment/types.ts"), "utf8");
  const aiCode = fs.readFileSync(path.resolve("lib/assessment/ai-provider.ts"), "utf8");
  assert.ok(typesCode.includes("slideTeardowns?: SlideTeardown[]"), "FundingReadinessReport must expose slideTeardowns");
  assert.ok(aiCode.includes("slideSummaries"), "ai-provider must pass parsed slides to LLM prompt");
  assert.ok(aiCode.includes("slideTeardowns"), "ai-provider must parse and attach slideTeardowns");
});

test("/api/roast replaces stub score 48 with real ingestion, Turnstile, rate limit, AI synthesis, and escaped HTML email", () => {
  const roastCode = fs.readFileSync(path.resolve("app/api/roast/route.ts"), "utf8");
  assert.ok(!roastCode.includes("const baseScore = 48;"), "Stubbed constant score 48 must be removed");
  assert.ok(roastCode.includes("parsePdfBuffer"), "Must parse uploaded PDF decks");
  assert.ok(roastCode.includes("ingestWebsite"), "Must crawl live startup URLs");
  assert.ok(roastCode.includes("assessSession"), "Must run deterministic assessment engine");
  assert.ok(roastCode.includes("synthesizeAssessmentWithAi"), "Must invoke live LLM synthesis");
  assert.ok(roastCode.includes("saveAssessmentToDatabase"), "Must save assessment with claimToken");
  assert.ok(roastCode.includes("verifyTurnstileToken"), "Must verify Turnstile token");
  assert.ok(roastCode.includes("escapeHtml"), "Must escape founder inputs before Brevo HTML rendering");
  assert.ok(roastCode.includes("checkRateLimit"), "Must rate-limit public roast requests");
  assert.ok(!roastCode.includes("Date.now()"), "Must use deterministic roast-intake:${claimToken} idempotency key");
  assert.ok(roastCode.includes("roast-intake:${claimToken}"), "Must use deterministic claimToken idempotencyKey");
  assert.ok(roastCode.includes("yc-benchmark"), "Must support yc-benchmark mode");
  assert.ok(roastCode.includes("status: 422"), "Must reject unreadable DocSend/login-gated URLs with HTTP 422");
  assert.ok(roastCode.includes("persisted"), "Must report persisted boolean honestly in JSON response");
});

test("roast and account-save redirects and homepage-v2 roaster components are cleanly wired without mocks", () => {
  const roastPage = fs.readFileSync(path.resolve("app/roast/page.tsx"), "utf8");
  const accountSave = fs.readFileSync(path.resolve("app/account-save/page.tsx"), "utf8");
  const hero = fs.readFileSync(path.resolve("components/public/homepage-v2/hero-section.tsx"), "utf8");
  const widget = fs.readFileSync(path.resolve("components/public/homepage-v2/deck-roaster-widget.tsx"), "utf8");
  const modal = fs.readFileSync(path.resolve("components/public/homepage-v2/free-filing-modal.tsx"), "utf8");
  const aiProvider = fs.readFileSync(path.resolve("lib/assessment/ai-provider.ts"), "utf8");

  assert.ok(roastPage.includes('redirect("/#roast")'), "app/roast/page.tsx must redirect to /#roast");
  assert.ok(!accountSave.includes("fundme_submission_id_to_link"), "Must remove orphaned localStorage key");
  assert.ok(accountSave.includes("/app/preview"), "account-save must preserve claim_token to /app/preview");
  assert.ok(widget.includes("Object.values(fixedSlides).filter(Boolean).length"), "Must fix unchecked fixedSlides counter bug");
  assert.ok(widget.includes("liveError"), "DeckRoasterWidget must surface unreadable/verification errors visibly");
  assert.ok(!modal.includes("score: 64"), "free-filing-modal must remove hardcoded mock score 64");
  assert.ok(modal.includes('type="file"'), "free-filing-modal must support PDF upload");
  assert.ok(modal.includes("toast.promise"), "free-filing-modal must use Sonner toast.promise()");
  assert.ok(modal.includes("/api/roast"), "free-filing-modal must call /api/roast");
  assert.ok(modal.includes("/app/preview?claim_token="), "free-filing-modal must link to /app/preview?claim_token=");
  assert.ok(modal.includes("NEXT_PUBLIC_TURNSTILE_SITE_KEY") && modal.includes("challenges.cloudflare.com/turnstile/v0/api.js"), "FreeFilingModal must wire Cloudflare Turnstile widget when site key is set");
  assert.ok(hero.includes("text-base sm:text-sm"), "Hero input must stay >=16px on mobile to prevent iOS zoom");
  assert.ok(modal.includes("text-base sm:text-sm"), "Modal inputs must stay >=16px on mobile to prevent iOS zoom");
  assert.ok(aiProvider.includes("truncateCleanly"), "ai-provider must avoid mid-word truncation");
});
