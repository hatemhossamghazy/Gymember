import "server-only";

import { createHmac } from "node:crypto";

export function hashInvitationCode(invitationCode: string) {
  const pepper = process.env.INVITE_CODE_PEPPER;

  if (!pepper || Buffer.byteLength(pepper, "utf8") < 32) {
    throw new Error("INVITE_CODE_PEPPER must be configured with at least 32 bytes.");
  }

  if (invitationCode.length === 0) {
    throw new Error("Invitation code must not be empty.");
  }

  return createHmac("sha256", pepper).update(invitationCode, "utf8").digest("hex");
}
