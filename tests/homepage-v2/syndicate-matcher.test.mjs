import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  SYNDICATE_FUNDS,
  PARTNER_CRITERIA,
  SYNDICATE_STAGES,
  SYNDICATE_SECTORS,
} from "../../components/public/homepage-v2/venture-syndicate-data.ts";

function resolvePath(relative) {
  const fromCwd = path.resolve(relative);
  if (fs.existsSync(fromCwd)) return fromCwd;
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../", relative);
}

test("venture syndicate matcher data provides authentic institutional funds and partner criteria", async () => {
  assert.ok(SYNDICATE_FUNDS.length >= 5, "Must include at least 5 institutional funds");

  const fundNames = SYNDICATE_FUNDS.map((f) => f.name);
  assert.ok(fundNames.some((n) => n.includes("Peak XV Surge")), "Must include Peak XV Surge");
  assert.ok(fundNames.some((n) => n.includes("Blume")), "Must include Blume Ventures");
  assert.ok(fundNames.some((n) => n.includes("100X.VC")), "Must include 100X.VC");
  assert.ok(fundNames.some((n) => n.includes("Accel Atoms")), "Must include Accel Atoms");
  assert.ok(fundNames.some((n) => n.includes("Speciale")), "Must include Speciale Invest");

  // Verify partner criteria
  assert.equal(PARTNER_CRITERIA.length, 6, "Must define exactly 6 institutional partner memo criteria");
  const totalWeight = PARTNER_CRITERIA.reduce((sum, c) => sum + c.weight, 0);
  assert.equal(totalWeight, 100, "Criteria weights must sum to 100%");

  // Stages & Sectors
  const stageLabels = SYNDICATE_STAGES.map((s) => s.label);
  assert.ok(stageLabels.includes("Pre-Seed"));
  assert.ok(stageLabels.includes("Seed"));
  assert.ok(stageLabels.includes("Non-Dilutive Grants"));

  const sectorLabels = SYNDICATE_SECTORS.map((s) => s.label);
  assert.ok(sectorLabels.includes("AI & Developer Infra"));
  assert.ok(sectorLabels.includes("DeepTech & Hardware"));
});

test("venture syndicate matcher component enforces Emil springs and zero AI slop", async () => {
  const compFile = resolvePath("components/public/homepage-v2/venture-syndicate-matcher.tsx");
  assert.ok(fs.existsSync(compFile), "Component file must exist");
  const content = fs.readFileSync(compFile, "utf8");

  // Spring physics checks
  assert.match(content, /EMIL_SPRINGS\.pillSnap/, "Must use EMIL_SPRINGS.pillSnap for pill tabs");
  assert.match(content, /EMIL_SPRINGS\.tactileTap/, "Must use EMIL_SPRINGS.tactileTap for micro-interactions");
  assert.match(content, /EMIL_SPRINGS\.gaugeSpring/, "Must use EMIL_SPRINGS.gaugeSpring for readiness score gauge");

  // Integration with data
  assert.match(content, /SYNDICATE_STAGES/, "Must render SYNDICATE_STAGES");
  assert.match(content, /SYNDICATE_SECTORS/, "Must render SYNDICATE_SECTORS");
  assert.match(content, /PARTNER_CRITERIA/, "Must evaluate PARTNER_CRITERIA");
  assert.match(content, /Partner Memo Readiness/, "Must feature Partner Memo Readiness");

  // Zero AI slop checks
  assert.doesNotMatch(content, /supercharge|seamless|leverage|tapestry|empower|cutting-edge/i, "Must have zero AI slop");
});
