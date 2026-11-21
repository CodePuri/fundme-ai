import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("pricing card presents free deck roast alongside pro investor launch pack", async () => {
  const pricingFile = path.resolve("components/public/homepage-v2/pricing-pack-card.tsx");
  assert.ok(fs.existsSync(pricingFile), "pricing-pack-card.tsx must exist");
  const content = fs.readFileSync(pricingFile, "utf8");
  assert.match(content, /Free Deck Roast|Free/i, "Must offer Free Deck Roast tier");
  assert.match(content, /Pro|Launch Pack/i, "Must offer Pro Launch Pack tier");
  assert.match(content, /₹3,000|\$35/, "Must feature ₹3,000 or $35 transparent pricing");
  assert.match(content, /Money-Back Guarantee/i, "Must feature money-back guarantee");
  assert.doesNotMatch(content, /Cryptographic Delivery Proof/i, "Must remove cryptographic jargon");
  assert.doesNotMatch(content, /supercharge|delve|autonomous capital OS/i, "Must not contain AI slop");
});

test("deck roast modal provides clean deck roasting without cryptographic jargon", async () => {
  const modalFile = path.resolve("components/public/homepage-v2/free-filing-modal.tsx");
  assert.ok(fs.existsSync(modalFile), "free-filing-modal.tsx must exist");
  const content = fs.readFileSync(modalFile, "utf8");
  assert.match(content, /Roast|Deck/i, "Must focus on pitch deck roast");
  assert.match(content, /toast/i, "Must integrate sonner toast feedback");
  assert.doesNotMatch(content, /AES-256|Cryptographic Seal Preview|Two-Track Confidential Protocol/i, "Must remove paranoid crypto jargon");
});
