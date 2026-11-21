import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("hero quick-input delegates to inline roast without modal disruption", () => {
  const heroContent = readFileSync("components/public/homepage-v2/hero-section.tsx", "utf8");
  assert.match(heroContent, /onStartInlineRoast/i, "Hero must accept onStartInlineRoast callback");
  assert.doesNotMatch(heroContent, /onClaimFreeFiling\(\)/, "Hero submit should not immediately force free filing modal");

  const widgetContent = readFileSync("components/public/homepage-v2/deck-roaster-widget.tsx", "utf8");
  assert.match(widgetContent, /prefilledInput/i, "DeckRoasterWidget must accept prefilledInput prop");
});
