import { randomUUID } from "node:crypto";
import { desc, eq, ne, sql } from "drizzle-orm";
import { isCityId } from "@vkidon/domain";
import { writeAudit } from "../audit";
import type { Database } from "../db/client";
import { auditLog, offers, staffCities, users, variants } from "../db/schema";
import { ApiError } from "../errors";
import { isRole, type Role } from "../orders/machine";
import type { Actor } from "../orders/service";

function rowsOf(result: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(result)) return result as Array<Record<string, unknown>>;
  if (result && typeof result === "object" && "rows" in result && Array.isArray(result.rows)) {
    return result.rows as Array<Record<string, unknown>>;
  }
  return [];
}

function numberValue(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) throw new ApiError(500, "internal");
  return parsed;
}

export async function listStock(db: Database, cityId: string) {
  const rows = await db
    .select({
      variantId: offers.variantId,
      name: variants.line,
      onHand: offers.onHand,
      reserved: offers.reserved,
      priceCents: offers.priceCents,
      active: variants.active,
    })
    .from(offers)
    .innerJoin(variants, eq(variants.id, offers.variantId))
    .where(eq(offers.cityId, cityId));
  return rows
    .filter((row) => row.active)
    .map((row) => ({
      variantId: row.variantId,
      name: row.name,
      onHand: row.onHand,
      reserved: row.reserved,
      available: row.onHand - row.reserved,
      priceCents: row.priceCents,
    }));
}

export async function setOnHand(
  db: Database,
  actor: Actor,
  cityId: string,
  variantId: string,
  onHand: number,
  now: Date,
) {
  if (!Number.isInteger(onHand) || onHand < 0 || onHand > 100000) throw new ApiError(400, "invalid");
  return db.transaction(async (tx) => {
    const updated = rowsOf(await tx.execute(sql`
      UPDATE offers
      SET on_hand = ${onHand}
      WHERE variant_id = ${variantId}
        AND city_id = ${cityId}
        AND reserved <= ${onHand}
      RETURNING reserved, price_cents
    `));
    if (updated.length !== 1) throw new ApiError(409, "conflict");
    const reserved = numberValue(updated[0]?.reserved);
    await writeAudit(tx, {
      actorId: actor.id,
      action: "stock_set",
      cityId,
      entity: "offer",
      entityId: variantId,
      detail: `on_hand=${onHand}`,
      createdAt: now,
    });
    return {
      variantId,
      cityId,
      onHand,
      reserved,
      available: onHand - reserved,
      priceCents: numberValue(updated[0]?.price_cents),
    };
  });
}

export async function listAudit(db: Database, cityId: string | null) {
  const base = db
    .select({
      action: auditLog.action,
      cityId: auditLog.cityId,
      entity: auditLog.entity,
      entityId: auditLog.entityId,
      detail: auditLog.detail,
      createdAt: auditLog.createdAt,
      actorTelegramId: users.telegramId,
    })
    .from(auditLog)
    .leftJoin(users, eq(users.id, auditLog.actorId));
  const filtered = cityId ? base.where(eq(auditLog.cityId, cityId)) : base;
  const rows = await filtered.orderBy(desc(auditLog.createdAt)).limit(100);
  return rows.map((row) => ({
    action: row.action,
    cityId: row.cityId,
    entity: row.entity,
    entityId: row.entityId,
    detail: row.detail,
    createdAt: row.createdAt.toISOString(),
    actorTelegramId: row.actorTelegramId,
  }));
}

export async function listStaff(db: Database) {
  const people = await db
    .select({
      id: users.id,
      telegramId: users.telegramId,
      role: users.role,
      firstName: users.firstName,
    })
    .from(users)
    .where(ne(users.role, "customer"));
  const result: Array<{ telegramId: string; role: string; firstName: string | null; cityIds: string[] }> = [];
  for (const person of people) {
    const cities = await db
      .select({ cityId: staffCities.cityId })
      .from(staffCities)
      .where(eq(staffCities.userId, person.id));
    result.push({
      telegramId: person.telegramId,
      role: person.role,
      firstName: person.firstName,
      cityIds: cities.map((city) => city.cityId),
    });
  }
  return result;
}

export async function assignStaff(
  db: Database,
  actor: Actor,
  input: { telegramId: string; role: Role; cityIds: string[] },
  now: Date,
) {
  if (actor.role !== "superadmin") throw new ApiError(403, "forbidden");
  if (!isRole(input.role) || !/^[0-9]{1,20}$/.test(input.telegramId)) throw new ApiError(400, "invalid");
  const cityIds = [...new Set(input.cityIds)];
  for (const cityId of cityIds) {
    if (!isCityId(cityId)) throw new ApiError(400, "invalid");
  }
  const scoped = input.role === "courier" || input.role === "city_manager";
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(users).where(eq(users.telegramId, input.telegramId));
    const userId = existing?.id ?? randomUUID();
    if (!existing) {
      await tx.insert(users).values({
        id: userId,
        telegramId: input.telegramId,
        username: null,
        firstName: null,
        lastName: null,
        languageCode: null,
        role: input.role,
        createdAt: now,
      });
    } else {
      await tx.update(users).set({ role: input.role }).where(eq(users.id, userId));
    }
    await tx.delete(staffCities).where(eq(staffCities.userId, userId));
    const assigned = scoped ? cityIds : [];
    for (const cityId of assigned) {
      await tx.insert(staffCities).values({ userId, cityId });
    }
    await writeAudit(tx, {
      actorId: actor.id,
      action: "staff_assign",
      cityId: assigned[0] ?? null,
      entity: "user",
      entityId: input.telegramId,
      detail: assigned.length > 0 ? `${input.role}:${assigned.join(",")}` : input.role,
      createdAt: now,
    });
    return { telegramId: input.telegramId, role: input.role, cityIds: assigned, firstName: existing?.firstName ?? null };
  });
}
