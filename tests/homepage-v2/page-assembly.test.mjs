import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../../", import.meta.url);

test("homepage-v2 contains restored original architecture bands and legal links", async () => {
  const [content, heroContent, pageContent] = await Promise.all([
    readFile(new URL("components/public/homepage-v2/homepage-v2.tsx", root), "utf8"),
    readFile(new URL("components/public/homepage-v2/hero-section.tsx", root), "utf8"),
    readFile(new URL("app/v2/page.tsx", root), "utf8"),
  ]);

  assert.ok(content.includes("HeroSection"));
  assert.ok(content.includes("DeckRoasterWidget"));
  assert.ok(content.includes("FundingPillarsMatcher"));
  assert.ok(content.includes("WinningApplicationsVault"));
  assert.ok(content.includes("SubmitatorEngine"));
  assert.ok(content.includes("PricingPackCard"));
  assert.ok(content.includes("One startup."));
  assert.ok(heroContent.includes("HeroFloatingCards"));
  assert.ok(heroContent.includes("logo-rail-strip"), "Must restore original warm marquee rail");
  assert.ok(heroContent.includes("--font-instrument"), "Must restore Instrument Serif editorial display contrast");
  assert.ok(content.includes('href="/terms"'));
  assert.ok(content.includes('href="/privacy"'));
  assert.ok(content.includes('href="/refunds"'));
  assert.ok(content.includes('href="/contact"'));

  assert.ok(pageContent.includes("HomepageV2"));
});

test("homepage-v2 integrates FreeFilingModal, InvestorMatchModal, and global conversion hooks", async () => {
  const modalPath = new URL("components/public/homepage-v2/free-filing-modal.tsx", root);
  assert.ok(fs.existsSync(modalPath), "FreeFilingModal component must exist");

  const homeFile = new URL("components/public/homepage-v2/homepage-v2.tsx", root);
  const homeContent = fs.readFileSync(homeFile, "utf8");

  assert.match(homeContent, /FreeFilingModal/, "Root homepage must import and render FreeFilingModal");
  assert.match(homeContent, /InvestorMatchModal/, "Root homepage must wire InvestorMatchModal for capital fit checks");
  assert.match(homeContent, /isFreeFilingOpen/, "Root homepage must control free filing modal state");
  assert.match(homeContent, /currency/, "Root homepage must manage global currency state");
});

test("FreeFilingModal provides zero-friction inputs, simulation, and docket confirmation", async () => {
  const modalPath = new URL("components/public/homepage-v2/free-filing-modal.tsx", root);
  assert.ok(fs.existsSync(modalPath), "FreeFilingModal component must exist");

  const modalContent = fs.readFileSync(modalPath, "utf8");
  assert.match(modalContent, /EMIL_SPRINGS\.drawerSlide/, "FreeFilingModal must use EMIL_SPRINGS.drawerSlide");
  assert.match(modalContent, /Startup Name|startupName/i, "Must capture startup name");
  assert.match(modalContent, /Website URL|websiteUrl/i, "Must capture website URL");
  assert.match(modalContent, /Work Email|email/i, "Must capture founder work email");
  assert.match(modalContent, /100% Free|zero credit card required/i, "Must emphasize 100% free with zero credit card");
  assert.match(modalContent, /docket/i, "Must display docket confirmation reference on submission");
});

test("pricing card and free filing modal provide transparent terms and zero-friction trial", async () => {
  const pricingFile = path.resolve("components/public/homepage-v2/pricing-pack-card.tsx");
  const pricingContent = fs.readFileSync(pricingFile, "utf8");
  assert.match(pricingContent, /3,000/, "Pricing card must display ₹3,000");
  assert.match(pricingContent, /100% Money-Back/, "Must feature 100% money-back guarantee");

  const modalFile = path.resolve("components/public/homepage-v2/free-filing-modal.tsx");
  assert.ok(fs.existsSync(modalFile), "free-filing-modal.tsx must exist");
  const modalContent = fs.readFileSync(modalFile, "utf8");
  assert.match(modalContent, /drawerSlide/, "Modal must use EMIL_SPRINGS.drawerSlide");
  assert.match(modalContent, /0 credit card|zero credit card|100% Free/i, "Must emphasize zero credit card required");
});
