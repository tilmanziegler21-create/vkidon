import { and, eq, sql } from "drizzle-orm";
import { CITY_LIST, PREVIEW_OFFERS, PREVIEW_VARIANTS } from "@vkidon/domain";
import { fileURLToPath } from "node:url";
import { openDatabase, type Database } from "./client";
import { cities, cityFulfillment, offers, variants } from "./schema";

export async function seedCatalog(db: Database): Promise<void> {
  for (const city of CITY_LIST) {
    await db.insert(cities).values({ id: city.id, code: city.code, name: city.name }).onConflictDoNothing();
    await db
      .insert(cityFulfillment)
      .values({ cityId: city.id, method: "pickup", place: null, hours: null })
      .onConflictDoNothing();
  }
  for (const variant of PREVIEW_VARIANTS) {
    await db
      .insert(variants)
      .values({
        id: variant.id,
        sku: variant.sku,
        brand: variant.brand,
        line: variant.line,
        name: variant.name,
        flavor: variant.flavor,
        category: variant.category,
        nicotineMgPerPouch: variant.nicotineMgPerPouch,
        nicotineMgPerG: variant.nicotineMgPerG,
        pouchesPerCan: variant.pouchesPerCan,
        netWeightG: variant.netWeightG,
        format: variant.format,
        active: variant.active,
        preview: true,
      })
      .onConflictDoNothing();
  }
  for (const offer of PREVIEW_OFFERS) {
    if (offer.priceCents === null || offer.available === null) continue;
    await db
      .insert(offers)
      .values({
        variantId: offer.variantId,
        cityId: offer.cityId,
        priceCents: offer.priceCents,
        onHand: offer.available,
        reserved: 0,
      })
      .onConflictDoNothing();
  }
}

export async function offerStock(
  db: Database,
  cityId: string,
  variantId: string,
): Promise<{ onHand: number; reserved: number }> {
  const [row] = await db
    .select({ onHand: offers.onHand, reserved: offers.reserved })
    .from(offers)
    .where(and(eq(offers.cityId, cityId), eq(offers.variantId, variantId)));
  if (!row) throw new Error("missing offer");
  return row;
}

export async function setTelegramRole(db: Database, telegramId: string, role: string): Promise<void> {
  await db.execute(sql`UPDATE users SET role = ${role} WHERE telegram_id = ${telegramId}`);
}

export async function assignStaffCity(db: Database, telegramId: string, cityId: string): Promise<void> {
  await db.execute(sql`
    INSERT INTO staff_cities (user_id, city_id)
    SELECT id, ${cityId} FROM users WHERE telegram_id = ${telegramId}
    ON CONFLICT DO NOTHING
  `);
}

export async function resetPreviewStock(db: Database): Promise<void> {
  await db.execute(sql`
    TRUNCATE notification_outbox, audit_log, staff_cities, stock_events, order_events, order_lines, orders, sessions, users
  `);
  for (const offer of PREVIEW_OFFERS) {
    if (offer.priceCents === null || offer.available === null) continue;
    await db
      .update(offers)
      .set({ onHand: offer.available, reserved: 0, priceCents: offer.priceCents })
      .where(and(eq(offers.variantId, offer.variantId), eq(offers.cityId, offer.cityId)));
  }
  await db.execute(sql`SELECT setval('order_number_seq', 1001, false)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const { db, queryClient } = openDatabase(url);
  try {
    await seedCatalog(db);
  } finally {
    await queryClient.end();
  }
}
