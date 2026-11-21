import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("deck roaster supports 4 distinct sector archetypes", () => {
  const content = readFileSync("components/public/homepage-v2/deck-roaster-archetypes.ts", "utf8");
  assert.match(content, /ai-agents/i, "Must support AI Agents archetype");
  assert.match(content, /b2b-saas/i, "Must support B2B SaaS archetype");
  assert.match(content, /fintech/i, "Must support FinTech archetype");
  assert.match(content, /deeptech/i, "Must support DeepTech archetype");

  const widget = readFileSync("components/public/homepage-v2/deck-roaster-widget.tsx", "utf8");
  assert.match(widget, /selectedSector/i, "Widget must expose selectedSector state toggle");
});
