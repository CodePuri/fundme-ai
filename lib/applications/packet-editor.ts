import type { PacketPreparation } from "../opportunities/matching.ts";
import type { Application } from "./contract.ts";

export type PreparedPacket = PacketPreparation & { profileRevision: string };
export type PacketDraft = { body: string; profileRevision: string };

export function startPreparedPacket(preparation: PreparedPacket): PacketDraft {
  return { body: preparation.body, profileRevision: preparation.profileRevision };
}

export function reopenPacketDraft(application: Application, preparation: PreparedPacket | null): PacketDraft | null {
  if (!preparation) return null;
  if (application.packet_version === 0) return startPreparedPacket(preparation);
  if (application.packet_profile_revision !== preparation.profileRevision || !application.packet_body) return null;

  return { body: application.packet_body, profileRevision: application.packet_profile_revision };
}
