import { randomUUID } from "node:crypto";
import { and, eq, or } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { writeAudit } from "../audit";
import type { Database } from "../db/client";
import { notificationOutbox, orders, staffCities, users } from "../db/schema";
import { noticeText } from "./text";

export type NoticePayload = { number: string; status: string; cityId: string };

function rowsOf(result: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(result)) return result as Array<Record<string, unknown>>;
  if (result && typeof result === "object" && "rows" in result && Array.isArray(result.rows)) {
    return result.rows as Array<Record<string, unknown>>;
  }
  return [];
}

export async function enqueueOrderNotice(
  db: Database,
  input: { orderId: string; number: string; status: string; cityId: string; createdAt: Date },
): Promise<void> {
  const [owner] = await db
    .select({ telegramId: users.telegramId, languageCode: users.languageCode })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .where(eq(orders.id, input.orderId));
  const staff = await db
    .select({ telegramId: users.telegramId, languageCode: users.languageCode })
    .from(staffCities)
    .innerJoin(users, eq(users.id, staffCities.userId))
    .where(
      and(eq(staffCities.cityId, input.cityId), or(eq(users.role, "courier"), eq(users.role, "city_manager"))),
    );
  const seen = new Set<string>();
  const recipients = owner ? [owner, ...staff] : staff;
  for (const recipient of recipients) {
    if (seen.has(recipient.telegramId)) continue;
    seen.add(recipient.telegramId);
    await db.insert(notificationOutbox).values({
      id: randomUUID(),
      orderId: input.orderId,
      telegramId: recipient.telegramId,
      locale: recipient.languageCode,
      status: "pending",
      payload: { number: input.number, status: input.status, cityId: input.cityId },
      attempts: 0,
      lastError: null,
      createdAt: input.createdAt,
      updatedAt: input.createdAt,
      sentAt: null,
    });
  }
}

export async function writeOrderAudit(
  db: Database,
  input: {
    actorId: string | null;
    cityId: string;
    number: string;
    fromStatus: string | null;
    toStatus: string;
    createdAt: Date;
  },
): Promise<void> {
  await writeAudit(db, {
    actorId: input.actorId,
    action: "order_status",
    cityId: input.cityId,
    entity: "order",
    entityId: input.number,
    detail: `${input.fromStatus ?? "—"} → ${input.toStatus}`,
    createdAt: input.createdAt,
  });
}

function payloadOf(value: unknown): NoticePayload | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.number !== "string" || typeof record.status !== "string" || typeof record.cityId !== "string") {
    return null;
  }
  return { number: record.number, status: record.status, cityId: record.cityId };
}

export async function deliverOutbox(
  db: Database,
  send: (telegramId: string, text: string) => Promise<void>,
  now: Date,
): Promise<{ sent: number; failed: number }> {
  const stamp = now.toISOString();
  const claimed = rowsOf(await db.execute(sql`
    UPDATE notification_outbox
    SET status = 'sending', attempts = attempts + 1, updated_at = ${stamp}
    WHERE id IN (
      SELECT id FROM notification_outbox
      WHERE status = 'pending'
      ORDER BY created_at
      LIMIT 20
      FOR UPDATE SKIP LOCKED
    )
    RETURNING id, telegram_id, locale, payload, attempts
  `));
  let sent = 0;
  let failed = 0;
  for (const row of claimed) {
    const id = String(row.id);
    const payload = payloadOf(row.payload);
    const attempts = typeof row.attempts === "number" ? row.attempts : Number(row.attempts);
    try {
      if (!payload) throw new Error("invalid payload");
      await send(String(row.telegram_id), noticeText(row.locale == null ? null : String(row.locale), payload));
      await db.execute(sql`
        UPDATE notification_outbox
        SET status = 'sent', sent_at = ${stamp}, updated_at = ${stamp}, last_error = NULL
        WHERE id = ${id}::uuid AND status = 'sending'
      `);
      sent += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "send failed";
      const status = attempts >= 5 ? "failed" : "pending";
      await db.execute(sql`
        UPDATE notification_outbox
        SET status = ${status}, last_error = ${message.slice(0, 500)}, updated_at = ${stamp}
        WHERE id = ${id}::uuid AND status = 'sending'
      `);
      failed += 1;
    }
  }
  return { sent, failed };
}

export async function outboxRows(db: Database, telegramId: string) {
  return db
    .select({
      status: notificationOutbox.status,
      attempts: notificationOutbox.attempts,
      lastError: notificationOutbox.lastError,
    })
    .from(notificationOutbox)
    .where(eq(notificationOutbox.telegramId, telegramId));
}
