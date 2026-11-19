import assert from "node:assert/strict";
import test from "node:test";
import { homepageStats } from "../../components/public/homepage/homepage-data.ts";

test("homepage statistics only state verifiable MVP facts", () => {
  const text = JSON.stringify(homepageStats);
  assert.equal(text.includes("100+ hrs"), false, "Must not claim unmeasured time saved");
  assert.equal(text.includes("50 applications"), false, "Must not claim unmeasured draft volume");
  assert.equal(text.includes("95+"), false, "Must not claim unverified extraction rate");
  
  const values = homepageStats.map(s => s.value);
  assert.ok(values.some(v => v.toLowerCase().includes("free")), "Must state 1st filing is free");
  assert.ok(values.some(v => v.includes("30+")), "Must state 30+ vetted programs");
  assert.ok(values.some(v => v.includes("100%")), "Must state 100% founder control");
});
