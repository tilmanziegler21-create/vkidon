import { and, eq } from "drizzle-orm";
import type { Database } from "../db/client";
import { offers, variants } from "../db/schema";

export type CatalogItem = {
  variant: {
    id: string;
    sku: string;
    brand: string;
    line: string;
    name: string;
    flavor: string | null;
    category: string;
    nicotineMgPerPouch: number | null;
    nicotineMgPerG: number | null;
    pouchesPerCan: number | null;
    netWeightG: number | null;
    format: string | null;
  };
  offer: {
    variantId: string;
    cityId: string;
    priceCents: number;
    available: number;
  };
};

export type CatalogPayload = {
  preview: boolean;
  items: CatalogItem[];
};

type OfferRow = {
  id: string;
  sku: string;
  brand: string;
  line: string;
  name: string;
  flavor: string | null;
  category: string;
  nicotineMgPerPouch: number | null;
  nicotineMgPerG: number | null;
  pouchesPerCan: number | null;
  netWeightG: number | null;
  format: string | null;
  preview: boolean;
  priceCents: number;
  onHand: number;
  reserved: number;
  cityId: string;
};

function toItem(row: OfferRow): CatalogItem {
  return {
    variant: {
      id: row.id,
      sku: row.sku,
      brand: row.brand,
      line: row.line,
      name: row.name,
      flavor: row.flavor,
      category: row.category,
      nicotineMgPerPouch: row.nicotineMgPerPouch,
      nicotineMgPerG: row.nicotineMgPerG,
      pouchesPerCan: row.pouchesPerCan,
      netWeightG: row.netWeightG,
      format: row.format,
    },
    offer: {
      variantId: row.id,
      cityId: row.cityId,
      priceCents: row.priceCents,
      available: row.onHand - row.reserved,
    },
  };
}

async function rowsForCity(db: Database, cityId: string): Promise<OfferRow[]> {
  return db
    .select({
      id: variants.id,
      sku: variants.sku,
      brand: variants.brand,
      line: variants.line,
      name: variants.name,
      flavor: variants.flavor,
      category: variants.category,
      nicotineMgPerPouch: variants.nicotineMgPerPouch,
      nicotineMgPerG: variants.nicotineMgPerG,
      pouchesPerCan: variants.pouchesPerCan,
      netWeightG: variants.netWeightG,
      format: variants.format,
      preview: variants.preview,
      priceCents: offers.priceCents,
      onHand: offers.onHand,
      reserved: offers.reserved,
      cityId: offers.cityId,
    })
    .from(offers)
    .innerJoin(variants, eq(variants.id, offers.variantId))
    .where(and(eq(offers.cityId, cityId), eq(variants.active, true)))
    .orderBy(variants.brand, variants.line);
}

export async function catalogForCity(db: Database, cityId: string): Promise<CatalogPayload> {
  const rows = await rowsForCity(db, cityId);
  return {
    preview: rows.length > 0 && rows.every((row) => row.preview),
    items: rows.map(toItem),
  };
}

export async function catalogItem(db: Database, cityId: string, variantId: string): Promise<CatalogItem | null> {
  const rows = await rowsForCity(db, cityId);
  const row = rows.find((item) => item.id === variantId);
  return row ? toItem(row) : null;
}
