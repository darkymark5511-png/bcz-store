import { adminDb } from "@/lib/firebase-admin";

export async function writeAudit(input: {
  actorUid: string;
  action: string;
  targetPath: string;
  before?: unknown;
  after?: unknown;
}) {
  const ref = adminDb().collection("auditLogs").doc();
  await ref.set({
    ...input,
    createdAt: Date.now(),
  });
  return ref.id;
}
