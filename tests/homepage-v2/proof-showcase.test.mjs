import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { PROOF_ITEMS } from "../../components/public/homepage-v2/proof-showcase-data.ts";

test("proof showcase provides concrete evidence artifacts across categories", async () => {
  assert.ok(PROOF_ITEMS.length >= 3);
  assert.ok(PROOF_ITEMS.some((p) => p.type === "directory"));
  assert.ok(PROOF_ITEMS.some((p) => p.type === "accelerator"));
  assert.ok(PROOF_ITEMS.some((p) => p.type === "grant"));

  const componentFile = path.resolve("components/public/homepage-v2/verified-proof-showcase.tsx");
  const source = fs.readFileSync(componentFile, "utf8");
  assert.ok(source.includes("VerifiedProofShowcase"));
  assert.ok(source.includes("Money-Back Guarantee"));
  assert.ok(source.includes("₹200"));
});

test("verified proof showcase includes 3-step portal simulation and brand logos", async () => {
  const dataFile = path.resolve("components/public/homepage-v2/proof-showcase-data.ts");
  const dataContent = fs.readFileSync(dataFile, "utf8");

  assert.match(dataContent, /formFields/, "Proof dockets must contain formFields payload");
  assert.match(dataContent, /auditChecks/, "Proof dockets must contain pre-flight auditChecks");
  assert.match(dataContent, /sha256Hash/, "Proof dockets must contain cryptographic sha256Hash");

  const componentFile = path.resolve("components/public/homepage-v2/verified-proof-showcase.tsx");
  const compContent = fs.readFileSync(componentFile, "utf8");
  assert.match(compContent, /activeStep/, "Modal must track active playback step (1, 2, 3)");
  assert.match(compContent, /getStartupProgramBrand/, "Component must use getStartupProgramBrand for SVG logos");
});

test("verified proof showcase displays authentic proof dockets and genuine brand SVGs", async () => {
  const componentFile = path.resolve("components/public/homepage-v2/verified-proof-showcase.tsx");
  const compContent = fs.readFileSync(componentFile, "utf8");

  assert.match(compContent, /getStartupProgramBrand/, "Must render official program brand marks");
  assert.match(compContent, /activeStep/, "Must support 3-step proof inspection");
  assert.match(compContent, /sha256Hash/, "Must display cryptographic SHA-256 seal");
  assert.match(compContent, /drawerSlide/, "Must animate modal using EMIL_SPRINGS.drawerSlide");
});
