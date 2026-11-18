import assert from "node:assert/strict";
import test from "node:test";

import { reopenPacketDraft, startPreparedPacket } from "../../lib/applications/packet-editor.ts";

const approved = {
  status: "founder_action_required",
  packet_version: 1,
  packet_profile_revision: "profile-A",
  packet_body: "Approved from assessment A",
};
const sameRevision = { profileRevision: "profile-A", body: "Originally generated from assessment A", review: [] };

test("reopening a same-revision packet retains the approved edits and their original revision", () => {
  const editor = reopenPacketDraft(approved, sameRevision);
  assert.deepEqual(editor, { body: approved.packet_body, profileRevision: approved.packet_profile_revision });
  assert.equal(reopenPacketDraft({ ...approved, status: "draft" }, sameRevision).body, approved.packet_body);
  assert.deepEqual(reopenPacketDraft({ packet_version: 0 }, sameRevision), startPreparedPacket(sameRevision));
});

test("active and released histories with another revision cannot seed a fresh editor", () => {
  const current = [
    { profileRevision: "profile-B", body: "Generated from assessment B", review: [] },
    { profileRevision: "profile-C", body: "Generated from profile-only evidence", review: [] },
  ];
  for (const status of ["founder_action_required", "draft"]) {
    for (const preparation of current) {
      const history = { ...approved, status };
      assert.equal(reopenPacketDraft(history, preparation), null);
      const editor = startPreparedPacket(preparation);
      assert.equal(editor.body, preparation.body);
      assert.equal(editor.profileRevision, preparation.profileRevision);
      assert.equal(history.packet_body, approved.packet_body);
      assert.equal(history.packet_profile_revision, "profile-A");
      assert.equal(reopenPacketDraft({ ...history, packet_profile_revision: null }, preparation), null);
    }
  }
});
