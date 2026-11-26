import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  findOfficialOpportunity,
  getOpportunityAvailability,
  officialOpportunities,
  opportunityKinds,
} from "../../lib/opportunities/inventory.ts";
import { assessOpportunity } from "../../lib/opportunities/matching.ts";
import inventoryJson from "../../lib/opportunities/official-inventory.json" with { type: "json" };

const launchNow = Date.parse("2026-11-25T16:30:00Z");
const day29AfterLaunch = Date.parse("2026-12-24T10:00:00Z");

test("catalog supports cloud_credits perks and directory kinds with verified records", () => {
  assert.ok(opportunityKinds.includes("cloud_credits"), "Must support cloud_credits perks");
  assert.ok(opportunityKinds.includes("directory"), "Must support directory launch destinations");

  const expectedPerkSlugs = [
    "aws-activate",
    "google-cloud-startups",
    "microsoft-for-startups",
    "notion-startups",
    "stripe-atlas-perks",
  ];
  const expectedDirectorySlugs = [
    "product-hunt",
    "betalist",
    "indie-hackers",
    "f6s",
    "saashub",
    "wellfound",
    "launching-next",
    "microlaunch",
  ];

  const perks = officialOpportunities.filter((o) => o.kind === "cloud_credits");
  const directories = officialOpportunities.filter((o) => o.kind === "directory");
  assert.ok(perks.length >= 5, `Expected >=5 perks, found ${perks.length}`);
  assert.ok(directories.length >= 8, `Expected >=8 directories, found ${directories.length}`);

  for (const slug of [...expectedPerkSlugs, ...expectedDirectorySlugs]) {
    const item = findOfficialOpportunity(slug);
    assert.ok(item, `Missing verified record: ${slug}`);
    assert.equal(item.checkedAt, "2026-11-25T10:00:00Z", `${slug} must carry refreshed checkedAt`);
    assert.equal(getOpportunityAvailability(item, launchNow), "open", `${slug} must be open at launch`);
    assert.equal(getOpportunityAvailability(item, day29AfterLaunch), "open", `${slug} must stay open through 29 days`);
    assert.ok(item.valueHighlight && item.valueHighlight.length > 0, `${slug} should expose valueHighlight`);
    for (const url of [item.sourceUrl, ...item.additionalSourceUrls, item.intake.url].filter(Boolean)) {
      assert.equal(new URL(url).protocol, "https:", `${slug} URL must use HTTPS`);
    }
  }
});

test("inventory keeps SISFS closed, refreshes rolling active records, and has accurate counts", () => {
  const sisfs = findOfficialOpportunity("startup-india-seed-fund");
  assert.ok(sisfs);
  assert.equal(sisfs.intake.status, "closed");
  assert.equal(getOpportunityAvailability(sisfs, launchNow), "closed");

  for (const activeSlug of [
    "y-combinator",
    "idex-open-challenge",
    "karnataka-elevate-nxt",
    "peak-xv-surge",
    "sosv-hax",
    "sosv-indiebio",
  ]) {
    const item = findOfficialOpportunity(activeSlug);
    assert.ok(item, `Missing active record ${activeSlug}`);
    assert.equal(getOpportunityAvailability(item, launchNow), "open", `${activeSlug} should be open at launch`);
    assert.equal(getOpportunityAvailability(item, day29AfterLaunch), "open", `${activeSlug} should not age out before 30 days`);
  }

  const actualCounts = inventoryJson.records.reduce(
    (acc, record) => {
      const status = record.intake.status;
      acc[status] = (acc[status] ?? 0) + 1;
      return acc;
    },
    { open: 0, closed: 0, unknown: 0 },
  );
  assert.deepEqual(inventoryJson.counts, actualCounts, "inventory.json metadata counts must match record statuses");
});

test("assessOpportunity differentiates life_sciences vs saas fit, country/stage rules, and scores perks & directories", () => {
  const birac = findOfficialOpportunity("birac-big");
  assert.ok(birac);
  const bioFit = assessOpportunity(birac, {
    country: "India",
    stage: "prototype",
    sector: "life_sciences",
    name: "BioCo",
    summary: "Biotech lab kit",
    websiteUrl: null,
  });
  const saasFit = assessOpportunity(birac, {
    country: "India",
    stage: "revenue",
    sector: "saas",
    name: "SaaSCo",
    summary: "B2B CRM",
    websiteUrl: null,
  });
  assert.equal(saasFit.status, "mismatch");
  assert.notEqual(bioFit.status, "mismatch");
  assert.equal(typeof bioFit.fitScore, "number");
  assert.equal(typeof saasFit.fitScore, "number");
  assert.ok(bioFit.fitScore > saasFit.fitScore, "Biotech startup must outscore pure SaaS on BIRAC BIG");
  assert.ok(Array.isArray(bioFit.reasons) && bioFit.reasons.length > 0, "Must provide fit reasons");
  assert.ok(Array.isArray(saasFit.missingCriteria) && saasFit.missingCriteria.length > 0, "Must provide missing criteria on mismatch");

  const idex = findOfficialOpportunity("idex-open-challenge");
  assert.ok(idex);
  const usSaasForIdex = assessOpportunity(idex, {
    country: "United States",
    stage: "early_revenue",
    sector: "saas",
    name: "USCloud",
    description: "B2B billing analytics",
    confirmedAt: "2026-11-25T10:00:00Z",
  });
  assert.equal(usSaasForIdex.status, "mismatch");

  const aws = findOfficialOpportunity("aws-activate");
  const ph = findOfficialOpportunity("product-hunt");
  const saasProfile = {
    country: "India",
    stage: "prototype",
    sector: "saas",
    name: "FlowCRM",
    summary: "B2B revenue ops software",
    websiteUrl: "https://flowcrm.example",
  };
  const awsFit = assessOpportunity(aws, saasProfile);
  const phFit = assessOpportunity(ph, saasProfile);
  assert.equal(awsFit.status, "potential_fit");
  assert.equal(phFit.status, "potential_fit");
  assert.ok((awsFit.fitScore ?? 0) >= 75);
  assert.ok((phFit.fitScore ?? 0) >= 75);
  assert.ok(awsFit.reasons && awsFit.reasons.length > 0);
  assert.ok(phFit.reasons && phFit.reasons.length > 0);
});

test("funding-pillars resolves SISFS closed contradiction, includes startup perks, and preview-dashboard routes authenticated cards to /app/matches", () => {
  const pillarsData = fs.readFileSync(path.resolve("components/public/homepage-v2/funding-pillars-data.ts"), "utf8");
  const pillarsMatcher = fs.readFileSync(path.resolve("components/public/homepage-v2/funding-pillars-matcher.tsx"), "utf8");
  const previewDash = fs.readFileSync(path.resolve("components/assessment/preview-dashboard.tsx"), "utf8");

  assert.match(pillarsData, /officialOpportunities|findOfficialOpportunity/, "Funding pillars must connect to verified inventory");
  assert.match(pillarsData, /startup-perks/, "Funding pillars must expose Startup Perks");
  assert.match(pillarsData + pillarsMatcher, /closed/i, "Must explicitly surface SISFS closed cycle status");
  assert.match(pillarsData, /iDEX Open Challenge|Karnataka ELEVATE/, "Must spotlight verified active grants alongside SISFS");

  const previewSlice = previewDash.split("\n").slice(530, 680).join("\n");
  assert.ok(previewSlice.includes("/app/matches"), "Authenticated/claim preview cards must route to /app/matches");
  assert.ok(previewDash.includes("/api/assessment/latest?claim_token="), "Unclaimed preview must fetch /api/assessment/latest?claim_token=...");
  assert.ok(previewDash.includes("/sign-up?redirect_url="), "Unclaimed preview must prompt sign-up with claim redirect");
  assert.ok(previewDash.includes("raw_session?.report?.slideTeardowns"), "Preview must map slideTeardowns from raw_session");
  assert.ok(previewDash.includes("Slide-by-slide teardown"), "Preview #diagnostic must render slideTeardowns when present");
});
