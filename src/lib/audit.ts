import "server-only";
import { db, type DbOrTx } from "@/db";
import { auditLogs } from "@/db/schema";

/** Protokolliert sicherheitsrelevante Aktionen (Admin, Moderation, Freigaben, Absagen). */
export async function audit(
  actorUserId: string | null,
  action: string,
  targetType: string,
  targetId: string | null,
  details?: Record<string, unknown>,
  tx: DbOrTx = db,
) {
  await tx.insert(auditLogs).values({ actorUserId, action, targetType, targetId, details });
}
