import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  IP_SECURITY_GUARANTEES,
  SAMPLE_SHA256_SEAL,
} from "../../components/public/homepage-v2/ip-security-data.ts";

function resolvePath(relative) {
  const fromCwd = path.resolve(relative);
  if (fs.existsSync(fromCwd)) return fromCwd;
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../", relative);
}

test("IP security card defines all 4 required institutional guarantees", async () => {
  assert.equal(IP_SECURITY_GUARANTEES.length, 4, "Must define exactly 4 institutional guarantees");

  const ids = IP_SECURITY_GUARANTEES.map((g) => g.id);
  assert.ok(ids.includes("zdr"), "Must include Zero Data Retention guarantee");
  assert.ok(ids.includes("nda"), "Must include Bilateral Mutual NDA guarantee");
  assert.ok(ids.includes("rls"), "Must include Row-Level Security guarantee");
  assert.ok(ids.includes("two-track"), "Must include Two-Track Confidential Protocol guarantee");

  const zdr = IP_SECURITY_GUARANTEES.find((g) => g.id === "zdr");
  assert.match(zdr.headline, /never fed to train/i, "ZDR must guarantee decks/models are never used to train LLMs");

  const twoTrack = IP_SECURITY_GUARANTEES.find((g) => g.id === "two-track");
  assert.match(twoTrack.body, /apply\.ycombinator\.com/i, "Two-Track must address YC collaborator protocol");
});

test("IP security card component enforces cryptographic proof and zero AI slop", async () => {
  const compFile = resolvePath("components/public/homepage-v2/ip-security-card.tsx");
  assert.ok(fs.existsSync(compFile), "Component file must exist");
  const content = fs.readFileSync(compFile, "utf8");

  // Security features
  assert.match(content, /SHA-256|Cryptographic/i, "Must feature SHA-256 cryptographic seal");
  assert.match(content, /IP_SECURITY_GUARANTEES/, "Must render IP_SECURITY_GUARANTEES");
  assert.match(content, /SAMPLE_SHA256_SEAL/, "Must reference SAMPLE_SHA256_SEAL");
  assert.match(content, /Enterprise IP & Trade Secret Safeguard/i, "Must have header title");

  // Spring physics
  assert.match(content, /EMIL_SPRINGS/, "Must use EMIL_SPRINGS");

  // No AI slop
  assert.doesNotMatch(content, /supercharge|seamless|leverage|tapestry|empower|cutting-edge/i, "Must have zero AI slop");
});
