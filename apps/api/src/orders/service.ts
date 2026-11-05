import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq, lte, sql } from "drizzle-orm";
import type { Database } from "../db/client";
import { orderEvents, orderLines, orders, stockEvents, users, variants } from "../db/schema";
import { ApiError, isUniqueViolation } from "../errors";
import { requestHash, type OrderRequest } from "./hash";
import { writeOrderAudit, enqueueOrderNotice } from "../notify/outbox";
import { coversCity } from "../staff";
import { canApplyTransition, isOrderStatus, isRole, stockEffect, type OrderStatus, type Role } from "./machine";

export type Actor = { id: string; role: Role };

export type PublicLine = {
  variantId: string;
  name: string;
  qty: number;
  unitCents: number;
  lineCents: number;
};

export type PublicOrder = {
  number: string;
  status: OrderStatus;
  cityId: string;
  fulfillment: string;
  totalCents: number;
  createdAt: string;
  lines: PublicLine[];
};

type OrderRow = typeof orders.$inferSelect;
type LineRow = typeof orderLines.$inferSelect;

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

function publicNumber(value: number): string {
  return `#${value}`;
}

function parseNumber(value: string): number {
  const digits = value.startsWith("#") ? value.slice(1) : value;
  if (!/^[1-9][0-9]*$/.test(digits)) throw new ApiError(404, "not_found");
  return Number(digits);
}

function toPublic(order: OrderRow, lines: LineRow[]): PublicOrder {
  if (!isOrderStatus(order.status)) throw new ApiError(500, "internal");
  return {
    number: publicNumber(order.number),
    status: order.status,
    cityId: order.cityId,
    fulfillment: order.fulfillment,
    totalCents: order.totalCents,
    createdAt: order.createdAt.toISOString(),
    lines: lines.map((line) => ({
      variantId: line.variantId,
      name: line.productName,
      qty: line.qty,
      unitCents: line.unitCents,
      lineCents: line.lineCents,
    })),
  };
}

async function linesOf(db: Database, orderId: string): Promise<LineRow[]> {
  return db.select().from(orderLines).where(eq(orderLines.orderId, orderId));
}

async function readOwned(db: Database, userId: string, number: number): Promise<PublicOrder> {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.number, number)));
  if (!order) throw new ApiError(404, "not_found");
  return toPublic(order, await linesOf(db, order.id));
}

async function readByKey(db: Database, userId: string, key: string): Promise<OrderRow | null> {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.idempotencyKey, key)));
  return order ?? null;
}

async function presentExisting(db: Database, order: OrderRow, hash: string): Promise<PublicOrder> {
  if (order.requestHash !== hash) throw new ApiError(409, "idempotency_conflict");
  return toPublic(order, await linesOf(db, order.id));
}

async function reserveLine(
  tx: Database,
  cityId: string,
  variantId: string,
  qty: number,
): Promise<{ priceCents: number; name: string }> {
  const updated = rowsOf(await tx.execute(sql`
    UPDATE offers
    SET reserved = reserved + ${qty}
    WHERE variant_id = ${variantId}
      AND city_id = ${cityId}
      AND on_hand - reserved >= ${qty}
    RETURNING price_cents
  `));
  if (updated.length !== 1) throw new ApiError(409, "insufficient_stock");
  const [variant] = await tx.select().from(variants).where(eq(variants.id, variantId));
  if (!variant || !variant.active) throw new ApiError(409, "insufficient_stock");
  return { priceCents: numberValue(updated[0]?.price_cents), name: variant.line };
}

async function applyStock(
  tx: Database,
  orderId: string,
  cityId: string,
  lines: LineRow[],
  kind: "release" | "consume",
  now: Date,
): Promise<void> {
  for (const line of lines) {
    const updated =
      kind === "release"
        ? rowsOf(await tx.execute(sql`
            UPDATE offers
            SET reserved = reserved - ${line.qty}
            WHERE variant_id = ${line.variantId}
              AND city_id = ${cityId}
              AND reserved >= ${line.qty}
            RETURNING variant_id
          `))
        : rowsOf(await tx.execute(sql`
            UPDATE offers
            SET on_hand = on_hand - ${line.qty}, reserved = reserved - ${line.qty}
            WHERE variant_id = ${line.variantId}
              AND city_id = ${cityId}
              AND on_hand >= ${line.qty}
              AND reserved >= ${line.qty}
            RETURNING variant_id
          `));
    if (updated.length !== 1) throw new ApiError(409, "insufficient_stock");
    await tx.insert(stockEvents).values({
      id: randomUUID(),
      orderId,
      variantId: line.variantId,
      cityId,
      kind,
      qty: line.qty,
      createdAt: now,
    });
  }
}

export async function createOrder(
  db: Database,
  actor: Actor,
  input: OrderRequest,
  idempotencyKey: string,
  now: Date,
  expiresAt: Date | null,
): Promise<PublicOrder> {
  const seen = new Set<string>();
  for (const line of input.lines) {
    if (seen.has(line.variantId)) throw new ApiError(400, "invalid");
    seen.add(line.variantId);
  }
  const hash = requestHash(input);
  const existing = await readByKey(db, actor.id, idempotencyKey);
  if (existing) return presentExisting(db, existing, hash);

  try {
    return await db.transaction(async (tx) => {
      const again = await readByKey(tx, actor.id, idempotencyKey);
      if (again) return presentExisting(tx, again, hash);
      const orderId = randomUUID();
      const priced: Array<{ variantId: string; name: string; qty: number; unitCents: number; lineCents: number }> = [];
      for (const line of input.lines) {
        const price = await reserveLine(tx, input.cityId, line.variantId, line.qty);
        priced.push({
          variantId: line.variantId,
          name: price.name,
          qty: line.qty,
          unitCents: price.priceCents,
          lineCents: price.priceCents * line.qty,
        });
      }
      const numberRows = rowsOf(await tx.execute(sql`SELECT nextval('order_number_seq') AS number`));
      const number = numberValue(numberRows[0]?.number);
      const totalCents = priced.reduce((sum, line) => sum + line.lineCents, 0);
      await tx.insert(orders).values({
        id: orderId,
        number,
        userId: actor.id,
        cityId: input.cityId,
        status: "CREATED",
        fulfillment: input.fulfillment,
        totalCents,
        idempotencyKey,
        requestHash: hash,
        expiresAt,
        createdAt: now,
        updatedAt: now,
      });
      await tx.insert(orderLines).values(
        priced.map((line) => ({
          id: randomUUID(),
          orderId,
          variantId: line.variantId,
          productName: line.name,
          qty: line.qty,
          unitCents: line.unitCents,
          lineCents: line.lineCents,
        })),
      );
      await tx.insert(stockEvents).values(
        priced.map((line) => ({
          id: randomUUID(),
          orderId,
          variantId: line.variantId,
          cityId: input.cityId,
          kind: "reserve",
          qty: line.qty,
          createdAt: now,
        })),
      );
      await tx.insert(orderEvents).values({
        id: randomUUID(),
        orderId,
        fromStatus: null,
        toStatus: "CREATED",
        actorId: actor.id,
        createdAt: now,
      });
      const created = {
        number: publicNumber(number),
        status: "CREATED" as const,
        cityId: input.cityId,
        fulfillment: input.fulfillment,
        totalCents,
        createdAt: now.toISOString(),
        lines: priced,
      };
      await enqueueOrderNotice(tx, {
        orderId,
        number: created.number,
        status: created.status,
        cityId: input.cityId,
        createdAt: now,
      });
      await writeOrderAudit(tx, {
        actorId: actor.id,
        cityId: input.cityId,
        number: created.number,
        fromStatus: null,
        toStatus: "CREATED",
        createdAt: now,
      });
      return created;
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const winner = await readByKey(db, actor.id, idempotencyKey);
    if (!winner) throw error;
    return presentExisting(db, winner, hash);
  }
}

export async function listOrders(db: Database, userId: string): Promise<PublicOrder[]> {
  const rows = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  const result: PublicOrder[] = [];
  for (const order of rows) result.push(toPublic(order, await linesOf(db, order.id)));
  return result;
}

export async function listCityOrders(
  db: Database,
  cityId: string,
): Promise<Array<PublicOrder & { customerName: string | null }>> {
  const rows = await db
    .select({ order: orders, firstName: users.firstName })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .where(eq(orders.cityId, cityId))
    .orderBy(desc(orders.createdAt))
    .limit(50);
  const result: Array<PublicOrder & { customerName: string | null }> = [];
  for (const row of rows) {
    result.push({ ...toPublic(row.order, await linesOf(db, row.order.id)), customerName: row.firstName });
  }
  return result;
}

export async function getOrder(db: Database, userId: string, numberText: string): Promise<PublicOrder> {
  return readOwned(db, userId, parseNumber(numberText));
}

async function moveOrder(
  db: Database,
  actor: Actor | null,
  numberText: string,
  to: OrderStatus,
  now: Date,
  ownerId: string | null,
): Promise<PublicOrder> {
  const number = parseNumber(numberText);
  return db.transaction(async (tx) => {
    const locked = rowsOf(await tx.execute(sql`
      SELECT id, number, user_id, city_id, status, fulfillment, total_cents, idempotency_key, request_hash, expires_at, created_at, updated_at
      FROM orders
      WHERE number = ${number}
      FOR UPDATE
    `));
    const raw = locked[0];
    if (!raw) throw new ApiError(404, "not_found");
    const userId = String(raw.user_id);
    if (ownerId && userId !== ownerId) throw new ApiError(404, "not_found");
    const status = String(raw.status);
    if (!isOrderStatus(status)) throw new ApiError(500, "internal");
    const role = actor?.role;
    if (to === "EXPIRED") {
      if (status !== "CREATED") throw new ApiError(409, "invalid_transition");
    } else if (!role || !canApplyTransition(role, status, to)) {
      throw new ApiError(403, "forbidden");
    }
    const orderId = String(raw.id);
    const cityId = String(raw.city_id);
    if (actor && actor.role !== "customer" && to !== "EXPIRED" && !(await coversCity(tx, actor, cityId))) {
      throw new ApiError(403, "forbidden");
    }
    const lines = await linesOf(tx, orderId);
    const effect = stockEffect(status, to);
    if (effect !== "none") await applyStock(tx, orderId, cityId, lines, effect, now);
    await tx.update(orders).set({ status: to, updatedAt: now }).where(eq(orders.id, orderId));
    await tx.insert(orderEvents).values({
      id: randomUUID(),
      orderId,
      fromStatus: status,
      toStatus: to,
      actorId: actor?.id ?? null,
      createdAt: now,
    });
    const publicNumberText = publicNumber(number);
    await enqueueOrderNotice(tx, {
      orderId,
      number: publicNumberText,
      status: to,
      cityId,
      createdAt: now,
    });
    await writeOrderAudit(tx, {
      actorId: actor?.id ?? null,
      cityId,
      number: publicNumberText,
      fromStatus: status,
      toStatus: to,
      createdAt: now,
    });
    const [saved] = await tx.select().from(orders).where(eq(orders.id, orderId));
    if (!saved) throw new ApiError(500, "internal");
    return toPublic(saved, lines);
  });
}

export async function cancelOrder(db: Database, actor: Actor, numberText: string, now: Date): Promise<PublicOrder> {
  return moveOrder(db, actor, numberText, "CANCELLED", now, actor.id);
}

export async function transitionOrder(
  db: Database,
  actor: Actor,
  numberText: string,
  to: OrderStatus,
  now: Date,
): Promise<PublicOrder> {
  if (actor.role === "customer" || to === "EXPIRED") throw new ApiError(403, "forbidden");
  return moveOrder(db, actor, numberText, to, now, null);
}

export async function expireDueOrders(db: Database, now: Date): Promise<number> {
  const due = await db
    .select({ number: orders.number })
    .from(orders)
    .where(and(eq(orders.status, "CREATED"), lte(orders.expiresAt, now)));
  let count = 0;
  for (const order of due) {
    try {
      await moveOrder(db, null, String(order.number), "EXPIRED", now, null);
      count += 1;
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== "invalid_transition") throw error;
    }
  }
  return count;
}

export async function actorFromSession(db: Database, token: string, now: Date): Promise<Actor | null> {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const found = rowsOf(await db.execute(sql`
    SELECT users.id, users.role, sessions.expires_at
    FROM sessions
    INNER JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ${tokenHash}
  `));
  const row = found[0];
  if (!row) return null;
  const expiresAt = row.expires_at instanceof Date ? row.expires_at : new Date(String(row.expires_at));
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= now.getTime()) return null;
  const role = String(row.role);
  if (!isRole(role)) return null;
  return { id: String(row.id), role };
}
