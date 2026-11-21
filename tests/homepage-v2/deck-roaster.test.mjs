import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("deck roaster data provides 5 core slides with founder claims, partner roasts, and concrete fixes", async () => {
  const dataFile = path.resolve("components/public/homepage-v2/deck-roaster-data.ts");
  assert.ok(fs.existsSync(dataFile), "deck-roaster-data.ts must exist");
  const content = fs.readFileSync(dataFile, "utf8");
  assert.match(content, /Problem Statement/i, "Must cover Problem slide");
  assert.match(content, /Market Sizing|TAM/i, "Must cover Market Sizing slide");
  assert.match(content, /Defensibility|Moat/i, "Must cover Moat slide");
  assert.match(content, /Traction/i, "Must cover Traction slide");
  assert.match(content, /The Ask|Capital Ask/i, "Must cover Capital Ask slide");
  assert.match(content, /founderClaim/i, "Must define founder claim");
  assert.match(content, /partnerRoast/i, "Must define partner roast");
  assert.match(content, /highConvictionFix/i, "Must define high conviction fix");
});

test("deck roaster widget provides interactive slide breakdown and spring-driven readiness gauge", async () => {
  const widgetFile = path.resolve("components/public/homepage-v2/deck-roaster-widget.tsx");
  assert.ok(fs.existsSync(widgetFile), "deck-roaster-widget.tsx must exist");
  const content = fs.readFileSync(widgetFile, "utf8");
  assert.match(content, /DeckRoasterWidget/i, "Must export DeckRoasterWidget");
  assert.match(content, /EMIL_SPRINGS/i, "Must use EMIL_SPRINGS");
  assert.match(content, /gaugeSpring/i, "Must animate gauge with spring");
  assert.doesNotMatch(content, /supercharge|delve|autonomous capital OS/i, "Must not contain AI slop");
});
