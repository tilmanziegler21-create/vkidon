import { eq } from "drizzle-orm";
import { CITY_LIST } from "@vkidon/domain";
import type { Database } from "./db/client";
import { cities, cityFulfillment } from "./db/schema";

export async function listCitySettings(db: Database) {
  const rows = await db
    .select({
      id: cities.id,
      code: cities.code,
      name: cities.name,
      method: cityFulfillment.method,
      place: cityFulfillment.place,
      hours: cityFulfillment.hours,
    })
    .from(cities)
    .leftJoin(cityFulfillment, eq(cityFulfillment.cityId, cities.id));
  const rank = new Map<string, number>(CITY_LIST.map((city, index) => [city.id, index]));
  return rows
    .map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      fulfillment: row.method ?? "pickup",
      place: row.place,
      hours: row.hours,
    }))
    .sort((left, right) => (rank.get(left.id) ?? 99) - (rank.get(right.id) ?? 99));
}
