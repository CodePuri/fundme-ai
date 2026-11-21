import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("investor match modal provides detailed thesis and fatal red flags per fund", async () => {
  const modalFile = path.resolve("components/public/homepage-v2/investor-match-modal.tsx");
  assert.ok(fs.existsSync(modalFile), "investor-match-modal.tsx must exist");
  const modalContent = fs.readFileSync(modalFile, "utf8");

  assert.match(modalContent, /InvestorMatchModal/, "Must export InvestorMatchModal component");
  assert.match(modalContent, /drawerSlide/, "Must use EMIL_SPRINGS.drawerSlide for smooth presentation");
  assert.match(modalContent, /Partner Investment Thesis & Stage Match|Investment Thesis/i, "Must display investment thesis header");
  assert.match(modalContent, /Deal Killers & Fatal Red Flags|Fatal Red Flags/i, "Must display deal killers header");
  assert.match(modalContent, /Roast My Deck for/i, "Must include targeted roast CTA button");
  assert.match(modalContent, /Peak XV Surge|Surge/i, "Must support Peak XV Surge");
  assert.match(modalContent, /Accel Atoms/i, "Must support Accel Atoms");
  assert.match(modalContent, /Speciale Invest/i, "Must support Speciale Invest");
  assert.match(modalContent, /100X\.VC/i, "Must support 100X.VC");
  assert.match(modalContent, /Blume Ventures/i, "Must support Blume Ventures");

  const matcherFile = path.resolve("components/public/homepage-v2/venture-syndicate-matcher.tsx");
  assert.ok(fs.existsSync(matcherFile), "venture-syndicate-matcher.tsx must exist");
  const matcherContent = fs.readFileSync(matcherFile, "utf8");
  assert.match(matcherContent, /InvestorMatchModal/, "VentureSyndicateMatcher must import and render InvestorMatchModal");
  assert.match(matcherContent, /selectedModalFund|activeModalFund|selectedFund/i, "Matcher must track selected modal fund state");
});
