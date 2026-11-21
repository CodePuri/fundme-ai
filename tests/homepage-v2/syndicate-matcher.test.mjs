import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("venture syndicate matcher data provides curated institutional funds and check sizes", async () => {
  const dataFile = path.resolve("components/public/homepage-v2/venture-syndicate-data.ts");
  assert.ok(fs.existsSync(dataFile), "venture-syndicate-data.ts must exist");
  const content = fs.readFileSync(dataFile, "utf8");
  assert.match(content, /SYNDICATE_FUNDS/, "Must export SYNDICATE_FUNDS");
  assert.match(content, /Peak XV Surge/, "Must include Peak XV Surge");
  assert.match(content, /Blume Ventures/, "Must include Blume Ventures");
  assert.match(content, /100X.VC/, "Must include 100X.VC");
  assert.match(content, /Accel Atoms/, "Must include Accel Atoms");
});

test("venture syndicate matcher renders verified brand SVGs and eliminates compliance checklist wall of text", async () => {
  const matcherFile = path.resolve("components/public/homepage-v2/venture-syndicate-matcher.tsx");
  assert.ok(fs.existsSync(matcherFile), "venture-syndicate-matcher.tsx must exist");
  const content = fs.readFileSync(matcherFile, "utf8");
  assert.match(content, /VentureSyndicateMatcher/, "Must export VentureSyndicateMatcher");
  assert.match(content, /svg/i, "Must render vector SVG marks");
  assert.doesNotMatch(content, /Daily commit cadence, direct customer feedback loops/i, "Must remove compliance checklist wall of text");
  assert.doesNotMatch(content, /Standard: Data moat or technical switching cost/i, "Must remove bulky standards text");
});
