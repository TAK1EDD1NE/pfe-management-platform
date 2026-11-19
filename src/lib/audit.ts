import type { Database } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";

export type AuditInput = {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  summary?: Record<string, unknown>;
};

/** Every state change goes through here; call it inside the same transaction. */
export async function writeAudit(
  db: Database,
  input: AuditInput,
): Promise<void> {
  await db.insert(auditLogs).values({
    actorId: input.actorId,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    summary: input.summary ?? {},
  });
}
