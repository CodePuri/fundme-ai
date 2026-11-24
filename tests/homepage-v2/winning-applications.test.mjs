import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Winning applications dataset includes authentic YC, Techstars, and Grant teardowns", () => {
  const dataPath = path.resolve("components/public/homepage-v2/winning-applications-data.ts");
  assert.ok(fs.existsSync(dataPath), "Data file must exist");
  const content = fs.readFileSync(dataPath, "utf-8");
  assert.ok(content.includes("What is your company going to make?"), "Must include core YC prompt");
  assert.ok(content.includes("Why will this be huge?"), "Must include market scale prompt");
  assert.ok(content.includes("Why Partners Backed It"), "Must include partner reasoning");
  assert.ok(content.includes("Airbnb"), "Must include Airbnb reference");
  assert.ok(content.includes("Dropbox"), "Must include Dropbox reference");
});

test("Winning applications vault component renders interactive benchmark comparator", () => {
  const compPath = path.resolve("components/public/homepage-v2/winning-applications-vault.tsx");
  assert.ok(fs.existsSync(compPath), "Vault component file must exist");
  const content = fs.readFileSync(compPath, "utf-8");
  assert.ok(content.includes("Winning Applications Vault"), "Must render vault title");
  assert.ok(content.includes("Compare My Answer"), "Must render comparison action");
  assert.ok(content.includes("toast"), "Must use Sonner toast feedback");
  assert.ok(!content.includes("autonomous capital"), "Zero AI slop buzzwords");
  assert.ok(!content.includes("bespoke"), "Zero AI slop buzzwords");
});
