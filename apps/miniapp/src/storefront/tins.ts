import type { CityId, CityOffer } from "@vkidon/domain";
import cuba from "../assets/tins/cuba.png";
import dope from "../assets/tins/dope.png";
import garant from "../assets/tins/garant.png";
import iceberg from "../assets/tins/iceberg.png";
import kurwa from "../assets/tins/kurwa.png";

export type TinTaste = "sweet" | "mint" | "sour" | "neutral";

export type Tin = {
  id: string;
  brand: string;
  name: string;
  flavor: string;
  image: string;
  strengthMg: number | null;
  strengthLabel: string | null;
  weightG: number | null;
  taste: TinTaste;
};

export type TinPack = {
  qty: number;
  cents: number;
  wasCents: number | null;
  perCents: number;
  saveCents: number;
  promo: boolean;
};

export const TIN_STOCK = 10;
export const TIN_UNIT_CENTS = 700;

export const TIN_PACKS: readonly TinPack[] = [
  { qty: 1, cents: 700, wasCents: null, perCents: 700, saveCents: 0, promo: false },
  { qty: 3, cents: 1800, wasCents: 2100, perCents: 600, saveCents: 300, promo: false },
  { qty: 4, cents: 2000, wasCents: 2800, perCents: 500, saveCents: 800, promo: true },
  { qty: 5, cents: 2500, wasCents: 3500, perCents: 500, saveCents: 1000, promo: false },
  { qty: 10, cents: 4500, wasCents: 7000, perCents: 450, saveCents: 2500, promo: false },
];

export const BUNDLE_PACKS: readonly TinPack[] = TIN_PACKS.filter((pack) => pack.qty !== 4);

export const TINS: readonly Tin[] = [
  {
    id: "garant-extreme",
    brand: "GARANT",
    name: "Extreme",
    flavor: "Extreme",
    image: garant,
    strengthMg: 27,
    strengthLabel: null,
    weightG: null,
    taste: "neutral",
  },
  {
    id: "iceberg-cherry",
    brand: "ICEBERG",
    name: "Cherry",
    flavor: "Cherry",
    image: iceberg,
    strengthMg: null,
    strengthLabel: "Medium",
    weightG: 12,
    taste: "sweet",
  },
  {
    id: "kurwa-triple-mango",
    brand: "KURWA",
    name: "Triple Mango",
    flavor: "Triple Mango",
    image: kurwa,
    strengthMg: null,
    strengthLabel: null,
    weightG: null,
    taste: "sweet",
  },
  {
    id: "dope-cherry-ice",
    brand: "DOPE",
    name: "Cherry Ice",
    flavor: "Cherry Ice",
    image: dope,
    strengthMg: 50,
    strengthLabel: null,
    weightG: null,
    taste: "mint",
  },
  {
    id: "cuba-ice-spearmint",
    brand: "CUBA",
    name: "Ice Spearmint",
    flavor: "Ice Spearmint",
    image: cuba,
    strengthMg: null,
    strengthLabel: null,
    weightG: null,
    taste: "mint",
  },
];

const TIN_IDS = new Set(TINS.map((tin) => tin.id));

export function tinById(id: string): Tin | null {
  return TINS.find((tin) => tin.id === id) ?? null;
}

export function tinImage(id: string): string | null {
  return tinById(id)?.image ?? null;
}

export function isTinId(id: string): boolean {
  return TIN_IDS.has(id);
}

export function tinPack(qty: number): TinPack | null {
  return TIN_PACKS.find((pack) => pack.qty === qty) ?? null;
}

export function tinLineCents(qty: number): number {
  return tinPack(qty)?.cents ?? TIN_UNIT_CENTS * qty;
}

export function storefrontOffers(cityId: CityId): CityOffer[] {
  return TINS.map((tin) => ({
    variant: {
      id: tin.id,
      sku: tin.id.toUpperCase(),
      brand: tin.brand,
      line: tin.name,
      name: tin.name,
      flavor: tin.flavor,
      category: "pouch",
      nicotineMgPerPouch: tin.strengthMg,
      nicotineMgPerG: null,
      pouchesPerCan: null,
      netWeightG: tin.weightG,
      format: "pouch",
      active: true,
    },
    offer: {
      variantId: tin.id,
      cityId,
      priceCents: TIN_UNIT_CENTS,
      available: TIN_STOCK,
    },
  }));
}
