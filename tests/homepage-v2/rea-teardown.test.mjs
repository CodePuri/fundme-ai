import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("REA Teardown document exists and contains core reverse-engineering specifications", () => {
  const docPath = path.resolve("docs/audits/rea-vcboom-submitator-teardown.md");
  assert.ok(fs.existsSync(docPath), "Teardown document must exist");
  const content = fs.readFileSync(docPath, "utf-8");
  assert.ok(content.includes("VC Boom Reverse-Engineering"), "Must cover VC Boom analysis");
  assert.ok(content.includes("Submitator Reverse-Engineering"), "Must cover Submitator analysis");
  assert.ok(content.includes("7-Dimension Partner Rubric"), "Must specify scoring rubric");
  assert.ok(content.includes("StartupSubmissionPayload"), "Must specify Submitator payload schema");
  assert.ok(content.includes("FundMe Synthesis & Strategic Elevation"), "Must specify actionable FundMe synthesis");
  assert.ok(content.includes("Government Grants"), "Must specify Government Grants pillar");
  assert.ok(content.includes("Winning Applications Resource Vault"), "Must specify Winning Applications vault");
});
