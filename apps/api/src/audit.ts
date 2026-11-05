import { randomUUID } from "node:crypto";
import type { Database } from "./db/client";
import { auditLog } from "./db/schema";

export async function writeAudit(
  db: Database,
  input: {
    actorId: string | null;
    action: string;
    cityId: string | null;
    entity: string;
    entityId: string;
    detail: string | null;
    createdAt: Date;
  },
): Promise<void> {
  await db.insert(auditLog).values({
    id: randomUUID(),
    actorId: input.actorId,
    action: input.action,
    cityId: input.cityId,
    entity: input.entity,
    entityId: input.entityId,
    detail: input.detail,
    createdAt: input.createdAt,
  });
}
