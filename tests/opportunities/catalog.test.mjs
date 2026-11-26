import assert from "node:assert/strict";
import test from "node:test";
import { getOpportunityAvailability, officialOpportunities } from "../../lib/opportunities/inventory.ts";
import { assessOpportunity } from "../../lib/opportunities/matching.ts";
import { digestOpportunities } from "../../lib/email/digest.ts";
import { filterOpportunityDirectory } from "../../lib/startup-programs.ts";
import { getApplicationDestination } from "../../lib/applications/destinations.ts";

const now = Date.parse("2026-11-20T12:00:00Z");
const yc = {
  ...officialOpportunities.find(({ slug }) => slug === "y-combinator"),
  checkedAt: "2026-11-19T12:00:00Z",
};
const profile = { name: "Example", country: "India", sector: "other", stage: "idea", description: "Example" };
const filters = { q: "operator test", stage: "", sector: "", geography: "", programType: "", format: "", checkSize: "", equityFree: "", applicationsOpen: "true" };
const record = {
  ...yc, slug: "operator-test-2026", name: "Operator Test Program",
  intake: { ...yc.intake, url: "https://example.org/form", deadlineDate: "2026-11-26" },
  cityTags: ["Bengaluru"], nicheTags: ["other"],
};

test("search, filing and digest read the same published cycle", () => {
  assert.deepEqual(filterOpportunityDirectory(filters, now, [record]).auditedResults.map(({ slug }) => slug), ["operator-test-2026"]);
  assert.equal(getApplicationDestination("operator-test-2026", now, [record])?.url, "https://example.org/form");
  assert.deepEqual(digestOpportunities({city:"Bangalore", niche:"other", deadlineDays:14}, profile, now, [record]).map(({slug}) => slug), ["operator-test-2026"]);
});

test("a published open record past its official deadline closes", () => {
  assert.equal(getOpportunityAvailability(record, Date.parse("2026-11-27T00:00:00+05:30")), "closed");
});

test("a refresh failure makes a published cycle unverified across consumers", () => {
  const flagged = { ...record, stale: true };
  assert.equal(getOpportunityAvailability(flagged, now), "unknown");
  assert.equal(getApplicationDestination(record.slug, now, [flagged]), null);
  assert.equal(filterOpportunityDirectory(filters, now, [flagged]).auditedResults.length, 0);
  assert.equal(digestOpportunities({city:"", niche:"", deadlineDays:14}, profile, now, [flagged]).length, 0);
});

test("calendar exposes upcoming sourced deadlines and excludes unverified windows", async () => {
  const { calendarOpportunities } = await import("../../lib/opportunities/calendar.ts");
  const rows = calendarOpportunities([record, {...record, slug: "stale", stale: true}], "Bangalore", "other", now);
  assert.deepEqual(rows.map(({ slug, deadline, sourceUrl }) => ({ slug, deadline, sourceUrl })), [
    {slug: "operator-test-2026", deadline: "2026-11-26", sourceUrl: yc.sourceUrl},
  ]);
  assert.equal(calendarOpportunities([record], "Chennai", "other", now).length, 0);
});

const publicationInput = {
  slug: "reviewed-demo", name: "Reviewed Demo", kind: "grant", location: "India",
  stage: "Prototype", eligibility: "India startup with a prototype",
  sourceUrl: "https://example.org/official", destinationUrl: "https://example.org/apply",
  checkedAt: "2026-11-19T12:00:00Z", deadlineDate: "2026-11-26", status: "open",
  window: "The autumn round closes this month.", programKey: "reviewed-demo",
  cycleKey: "autumn-round", excerpt: "The autumn round accepts applications from startups based in India.",
  verified: true, niches: ["hard_tech"], cities: ["Bengaluru"],
};

test("publication requires explicit cycle evidence and a bounded dated window", async () => {
  const { parseCatalogPublication } = await import("../../lib/opportunities/publication.ts");
  assert.equal(parseCatalogPublication(publicationInput, now)?.record.intake.deadlineDate, "2026-11-26");
  for (const patch of [
    { cycleKey: "" }, { verified: false }, { sourceUrl: "https://127.0.0.1/" }, { deadlineDate: "2026-11-31" },
    { checkedAt: "2026-10-01T12:00:00Z" }, { destinationUrl: "https://user:pass@example.org/apply" },
  ]) assert.equal(parseCatalogPublication({ ...publicationInput, ...patch }, now), null);
});


test("updated eligibility is reviewed instead of inheriting hard-coded seed claims", () => {
  const updated = { ...yc, catalogVersion: "version-two", eligibility: "Applicants must meet the current local incorporation requirements." };
  const fit = assessOpportunity(updated, profile);
  assert.equal(fit.status, "review_required");
  assert.match(fit.explanation, /published requirements/);
});

test("a revised seed listing uses the published stage and type in filtered search", () => {
  const revised = { ...yc, catalogVersion: "version-two", stage: "Idea only", kind: "grant" };
  const search = (patch) => filterOpportunityDirectory({ ...filters, q: "Y Combinator", ...patch }, now, [revised])
    .auditedResults.map(({ slug }) => slug);
  assert.deepEqual(search({ stage: "Idea or Patent", programType: "Grant" }), ["y-combinator"]);
  assert.deepEqual(search({ stage: "Scaling" }), []);
  assert.deepEqual(search({ programType: "Accelerator" }), []);
});

test("revised listings filter by published niche tags with prose fallback for untagged listings", () => {
  const revised = { ...yc, catalogVersion: "version-two", eligibility: "Local applicants with an incorporation plan." };
  const search = (listing, sector) => filterOpportunityDirectory({ ...filters, q: "Y Combinator", sector }, now, [listing])
    .auditedResults.map(({ slug }) => slug);

  assert.deepEqual(search({ ...revised, nicheTags: ["deep_tech"] }, "Deeptech"), ["y-combinator"]);
  assert.deepEqual(search({ ...revised, nicheTags: ["deep_tech"], eligibility: "Applicants may collaborate with biotech labs." }, "Biotech"), []);
  assert.deepEqual(search({ ...revised, eligibility: "Open to biotech ventures." }, "Biotech"), ["y-combinator"]);
});

test("malformed deadline and recheck cutoffs cannot be cleared through JSON", async () => {
  const { parseCatalogPublication } = await import("../../lib/opportunities/publication.ts");
  for (const field of ["deadlineDate", "recheckBy"]) {
    for (const value of [false, 0, null, [], {}]) {
      assert.equal(parseCatalogPublication({ ...publicationInput, [field]: value }, now), null);
    }
    for (const value of ["", undefined]) {
      const result = parseCatalogPublication({ ...publicationInput, [field]: value }, now);
      assert.ok(result);
      assert.equal(result.record.intake[field], undefined);
    }
  }
});

test("deadline-only edits keep the reaffirmed filing requirements and allow explicit withdrawal", async () => {
  const { parseCatalogPublication } = await import("../../lib/opportunities/publication.ts");
  const { delivery } = officialOpportunities.find(({ slug }) => slug === "karnataka-elevate-nxt");
  const entry = { ...publicationInput, slug: "karnataka-elevate-nxt", deadlineDate: "2026-11-28" };
  const editOptions = { requireDelivery: true };
  const edited = parseCatalogPublication({ ...entry, delivery }, now, editOptions);
  assert.equal(edited?.record.intake.deadlineDate, "2026-11-28");
  assert.equal(edited?.record.delivery.signatoryRequirement, "application_affidavit_required");
  assert.match(edited?.record.delivery.evidence ?? "", /Mandatory startup affidavit must be notarized/);
  assert.equal(parseCatalogPublication(entry, now, editOptions), null);
  assert.equal(parseCatalogPublication(entry, now)?.record.delivery.signatoryRequirement, "unknown");
  const withdrawn = parseCatalogPublication({
    ...entry,
    delivery: { delegatedAutomation: "unknown", signatoryRequirement: "unknown", evidence: "" },
  }, now, editOptions);
  assert.equal(withdrawn?.record.delivery.signatoryRequirement, "unknown");
  assert.doesNotMatch(withdrawn?.record.delivery.evidence ?? "", /affidavit/);
});
