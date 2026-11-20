import assert from "node:assert/strict";
import test from "node:test";
import { EASINGS, SPRINGS } from "../../components/public/homepage-v2/motion-primitives.ts";

test("motion primitives follow Emil Kowalski spring standards", () => {
  assert.ok(SPRINGS.snappy.type === "spring", "snappy must be a spring");
  assert.ok(SPRINGS.snappy.stiffness >= 250 && SPRINGS.snappy.stiffness <= 400);
  assert.ok(SPRINGS.snappy.damping >= 20 && SPRINGS.snappy.damping <= 35);

  assert.ok(SPRINGS.gentle.type === "spring", "gentle must be a spring");
  assert.ok(SPRINGS.gentle.damping > SPRINGS.snappy.damping);

  assert.equal(EASINGS.briskOut.length, 4);
  assert.equal(EASINGS.briskOut[0], 0.16);
});
