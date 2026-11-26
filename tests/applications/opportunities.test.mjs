import assert from "node:assert/strict";
import test from "node:test";

import { getApplicationDestination, getApplicationDestinationForOpportunity } from "../../lib/applications/destinations.ts";
import { findOfficialOpportunity, getOpportunityAvailability, inventoryDate, officialOpportunities } from "../../lib/opportunities/inventory.ts";
import { assessOpportunity, canPrepareOpportunity, preparePacket } from "../../lib/opportunities/matching.ts";
import { parseConfirmedStartup, readConfirmedStartup } from "../../lib/opportunities/profile.ts";

import { defaultStartupProgramFilters, filterOpportunityDirectory } from "../../lib/startup-programs.ts";

const checkedAt = Date.parse("2026-11-25T10:00:00Z");
const confirmedAt = "2026-11-25T10:00:00Z";
const profile = { name: "Actual Company", description: "We develop industrial monitoring tools.", country: "India", stage: "prototype", sector: "hard_tech", confirmedAt };

test("the checked inventory has 43 dated official routes and no inferred delegation permission", () => {
  assert.equal(inventoryDate, "2026-11-25");
  assert.equal(officialOpportunities.length, 43);
  assert.equal(new Set(officialOpportunities.map((item) => item.slug)).size, 43);
  const statuses = officialOpportunities.reduce((counts, item) => {
    const status = getOpportunityAvailability(item, checkedAt);
    counts[status] = (counts[status] ?? 0) + 1;
    assert.ok(Number.isFinite(Date.parse(item.checkedAt)) && Date.parse(item.checkedAt) <= checkedAt);
    assert.ok(item.eligibility && item.intake.window && item.delivery.evidence);
    assert.equal(item.delivery.delegatedAutomation, "unknown");
    for (const url of [item.sourceUrl, ...item.additionalSourceUrls, item.intake.url].filter(Boolean)) {
      assert.equal(new URL(url).protocol, "https:");
    }
    return counts;
  }, {});
  assert.deepEqual(statuses, { open: 21, unknown: 19, closed: 3 });
});

test("closed, unknown, and expired intake evidence never yields a new live route", () => {
  const closed = findOfficialOpportunity("startup-india-seed-fund");
  const unknown = findOfficialOpportunity("techstars-mumbai");
  for (const [opportunity, status] of [[closed, "closed"], [unknown, "unknown"]]) {
    assert.equal(getOpportunityAvailability(opportunity, checkedAt), status);
    assert.equal(canPrepareOpportunity(opportunity, profile, checkedAt), false);
    assert.equal(getApplicationDestinationForOpportunity(opportunity.slug, checkedAt), null);
  }
  assert.equal(getApplicationDestination("india-accelerator", checkedAt), null);

  const ef = findOfficialOpportunity("entrepreneur-first-india");
  const lastKnownDay = Date.parse("2026-12-03T18:29:59Z");
  const cutoffDayInIndia = Date.parse("2026-12-03T18:30:00Z");
  assert.equal(getOpportunityAvailability(ef, lastKnownDay), "open");
  assert.equal(getOpportunityAvailability(ef, cutoffDayInIndia), "unknown");
  assert.equal(getApplicationDestination("entrepreneur-first-india", cutoffDayInIndia), null);
  assert.equal(getApplicationDestination("yc-w26", checkedAt + 30 * 86_400_000), null);
});

test("track aliases deduplicate on the canonical opportunity, with separate records for distinct SOSV tracks", () => {
  const hax = getApplicationDestination("sosv-hax", checkedAt);
  const indiebio = getApplicationDestination("sosv-indiebio", checkedAt);
  assert.deepEqual(hax, getApplicationDestination("hax", checkedAt));
  assert.deepEqual(hax, getApplicationDestinationForOpportunity(hax.slug, checkedAt));
  assert.deepEqual(indiebio, getApplicationDestination("indiebio", checkedAt));
  assert.deepEqual(indiebio, getApplicationDestinationForOpportunity(indiebio.slug, checkedAt));
  assert.notEqual(hax.slug, indiebio.slug);
  assert.equal(hax.url, indiebio.url);
  assert.equal(getApplicationDestination("sosv", checkedAt), null);
});

test("EF asks about the individual applicant and allows review regardless of startup location", () => {
  const ef = findOfficialOpportunity("entrepreneur-first-bangalore");
  const hax = findOfficialOpportunity("sosv-hax");
  assert.equal(assessOpportunity(ef, null).status, "confirm_profile");
  assert.equal(assessOpportunity(ef, profile).status, "review_required");
  // An applicant based in India can have a team in Canada. Neither startup country proves the applicant's location.
  const teamBasedOutsideIndia = { ...profile, country: "Canada" };
  for (const startup of [teamBasedOutsideIndia, profile]) {
    assert.match(assessOpportunity(ef, startup).explanation, /individual founders.*your own location/);
    assert.equal(assessOpportunity(ef, startup).status, "review_required");
    assert.equal(canPrepareOpportunity(ef, startup, checkedAt), true);
  }
  assert.equal(assessOpportunity(hax, profile).status, "potential_fit");
  assert.equal(assessOpportunity(hax, { ...profile, sector: "other" }).status, "review_required");
  assert.equal(canPrepareOpportunity(hax, null, checkedAt), false);
});

test("private packet preparation uses only the confirmed profile and founder-authored answers", () => {
  const surge = findOfficialOpportunity("surge");
  const prepared = preparePacket(surge, profile, { traction: "Two prototypes deployed", founderFit: "I maintain both prototypes." });
  assert.match(prepared.body, /Actual Company/);
  assert.match(prepared.body, /Two prototypes deployed/);
  assert.ok(prepared.review.includes("Pitch deck or demo link"));
  assert.ok(prepared.review.includes("Funding goals and use of funds"));
  assert.ok(!prepared.review.includes("Traction"));
  assert.doesNotMatch(prepared.body, /Funding goals and use of funds|Flowstate AI/);
  assert.ok(preparePacket(findOfficialOpportunity("yc-w26"), profile, {}).review.includes("Traction"));
});

test("profile confirmation validates bounded facts and requires a server-stamped time", () => {
  const fields = parseConfirmedStartup({ ...profile, name: " Actual Company " });
  assert.equal(fields.name, profile.name);
  assert.equal(fields.confirmedAt, undefined);
  assert.equal(readConfirmedStartup({ ...fields, confirmedAt }).name, profile.name);
  for (const invalid of [
    { country: "" }, { name: "a".repeat(161) }, { description: "invalid\0text" }, { stage: "toString" }, { sector: "fake" },
  ]) {
    assert.equal(parseConfirmedStartup({ ...profile, ...invalid }), null);
  }
  assert.equal(readConfirmedStartup({ ...fields, confirmedAt: "invalid" }), null);
});


test("directory keeps structured catalog check size, equity and stages for audited programs", () => {
  const search = (filters, now = checkedAt) => filterOpportunityDirectory({ ...defaultStartupProgramFilters, ...filters }, now);
  const slugs = (filters, now) => search(filters, now).auditedResults.map((item) => item.slug);

  const baseline = slugs({ checkSize: "$100k to $500k" });
  for (const slug of ["y-combinator", "techstars", "sosv-hax", "entrepreneur-first-bangalore"]) {
    assert.ok(baseline.includes(slug), slug);
  }
  assert.ok(slugs({ equityFree: "true" }).includes("google-for-startups-india"));
  assert.ok(slugs({ stage: "Early Revenue" }).includes("y-combinator"));
  assert.deepEqual(slugs({ q: "SOSV HAX", checkSize: "$100k to $500k" }), ["sosv-hax"]);
  assert.ok(slugs({ applicationsOpen: "true", checkSize: "$100k to $500k" }).includes("y-combinator"));
  assert.ok(!slugs({ applicationsOpen: "true", checkSize: "$100k to $500k" }).includes("techstars"));
  assert.ok(!slugs({ applicationsOpen: "true", equityFree: "true" }).includes("google-for-startups-india"));

  const expired = search({ applicationsOpen: "true", checkSize: "$100k to $500k" }, checkedAt + 30 * 86_400_000);
  assert.deepEqual(expired, { auditedResults: [], results: [] });
});


test("open geography uses audited worldwide and Bangalore applicant scope", () => {
  const openIn = (geography, checkSize = "") => filterOpportunityDirectory({
    ...defaultStartupProgramFilters, geography, checkSize, applicationsOpen: "true",
  }, checkedAt).auditedResults.map((item) => item.slug);

  for (const slug of ["sosv-hax", "sosv-indiebio", "entrepreneur-first-bangalore"]) {
    assert.ok(openIn("India").includes(slug), slug);
  }
  assert.ok(openIn("India", "$100k to $500k").includes("sosv-hax"));
  for (const geography of ["Europe", "Singapore", "United States", "Remote"]) {
    assert.ok(!openIn(geography).includes("entrepreneur-first-bangalore"), geography);
  }
  assert.ok(openIn("Singapore").includes("sosv-indiebio"));
});
