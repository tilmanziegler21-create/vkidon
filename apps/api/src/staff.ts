import { and, eq } from "drizzle-orm";
import type { Database } from "./db/client";
import { cities, staffCities } from "./db/schema";
import type { Actor } from "./orders/service";

const GLOBAL: ReadonlySet<Actor["role"]> = new Set(["admin", "superadmin"]);

export async function coversCity(db: Database, actor: Actor, cityId: string): Promise<boolean> {
  if (GLOBAL.has(actor.role)) return true;
  if (actor.role !== "courier" && actor.role !== "city_manager") return false;
  const [row] = await db
    .select({ cityId: staffCities.cityId })
    .from(staffCities)
    .where(and(eq(staffCities.userId, actor.id), eq(staffCities.cityId, cityId)));
  return Boolean(row);
}

export async function visibleCityIds(db: Database, actor: Actor): Promise<string[]> {
  if (GLOBAL.has(actor.role)) {
    const rows = await db.select({ id: cities.id }).from(cities);
    return rows.map((row) => row.id);
  }
  if (actor.role !== "courier" && actor.role !== "city_manager") return [];
  const rows = await db.select({ cityId: staffCities.cityId }).from(staffCities).where(eq(staffCities.userId, actor.id));
  return rows.map((row) => row.cityId);
}
