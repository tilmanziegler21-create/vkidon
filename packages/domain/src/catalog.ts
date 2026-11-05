import { type CartLine, type CityId, type Locale } from "@vkidon/contracts";

export type ProductCategory = "pouch";

export type PreviewVariant = {
  id: string;
  sku: string;
  brand: string;
  line: string;
  name: string;
  flavor: string | null;
  category: ProductCategory;
  nicotineMgPerPouch: number | null;
  nicotineMgPerG: number | null;
  pouchesPerCan: number | null;
  netWeightG: number | null;
  format: string | null;
  active: boolean;
};

export type PreviewOffer = {
  variantId: string;
  cityId: CityId;
  priceCents: number | null;
  available: number | null;
};

export type CatalogFilters = {
  query: string;
  category: ProductCategory | null;
  brand: string | null;
  format: string | null;
  nicotineMgPerPouch: number | null;
  pouchesPerCan: number | null;
  inStockOnly: boolean;
};

export type CityOffer = {
  variant: PreviewVariant;
  offer: PreviewOffer;
};

export const EMPTY_FILTERS: CatalogFilters = {
  query: "",
  category: null,
  brand: null,
  format: null,
  nicotineMgPerPouch: null,
  pouchesPerCan: null,
  inStockOnly: false,
};

const VARIANTS: readonly PreviewVariant[] = [
  {
    id: "sample-mint",
    sku: "SAMPLE-MINT",
    brand: "SAMPLE",
    line: "Mint Sample Line For Wrapping",
    name: "Mint",
    flavor: "Mint",
    category: "pouch",
    nicotineMgPerPouch: null,
    nicotineMgPerG: null,
    pouchesPerCan: 20,
    netWeightG: null,
    format: "slim",
    active: true,
  },
  {
    id: "sample-berry",
    sku: "SAMPLE-BERRY",
    brand: "SAMPLE",
    line: "Berry",
    name: "Berry",
    flavor: "Berry",
    category: "pouch",
    nicotineMgPerPouch: 8,
    nicotineMgPerG: null,
    pouchesPerCan: null,
    netWeightG: null,
    format: "mini",
    active: true,
  },
  {
    id: "sample-citrus",
    sku: "SAMPLE-CITRUS",
    brand: "OTHER",
    line: "Citrus",
    name: "Citrus",
    flavor: "Citrus",
    category: "pouch",
    nicotineMgPerPouch: null,
    nicotineMgPerG: null,
    pouchesPerCan: null,
    netWeightG: null,
    format: null,
    active: true,
  },
  {
    id: "sample-hidden",
    sku: "SAMPLE-HIDDEN",
    brand: "SAMPLE",
    line: "Hidden",
    name: "Hidden",
    flavor: null,
    category: "pouch",
    nicotineMgPerPouch: 99,
    nicotineMgPerG: 99,
    pouchesPerCan: 99,
    netWeightG: 99,
    format: "hidden",
    active: false,
  },
  {
    id: "garant-extreme",
    sku: "GARANT-EXTREME",
    brand: "GARANT",
    line: "Extreme",
    name: "Extreme",
    flavor: null,
    category: "pouch",
    nicotineMgPerPouch: null,
    nicotineMgPerG: null,
    pouchesPerCan: null,
    netWeightG: null,
    format: null,
    active: true,
  },
];

export const PREVIEW_VARIANTS: readonly PreviewVariant[] = VARIANTS;

const OFFERS: readonly PreviewOffer[] = [
  { variantId: "sample-mint", cityId: "muc", priceCents: 890, available: 5 },
  { variantId: "sample-mint", cityId: "ham", priceCents: 950, available: 2 },
  { variantId: "sample-berry", cityId: "muc", priceCents: 890, available: 0 },
  { variantId: "sample-berry", cityId: "ham", priceCents: 870, available: 3 },
  { variantId: "sample-berry", cityId: "fra", priceCents: 990, available: 1 },
  { variantId: "sample-citrus", cityId: "fra", priceCents: 1200, available: 6 },
  { variantId: "sample-hidden", cityId: "muc", priceCents: 100, available: 9 },
  { variantId: "sample-hidden", cityId: "ham", priceCents: 100, available: 9 },
  { variantId: "sample-hidden", cityId: "fra", priceCents: 100, available: 9 },
  { variantId: "garant-extreme", cityId: "muc", priceCents: null, available: null },
  { variantId: "garant-extreme", cityId: "ham", priceCents: null, available: null },
  { variantId: "garant-extreme", cityId: "fra", priceCents: null, available: null },
];

export const PREVIEW_OFFERS: readonly PreviewOffer[] = OFFERS;

const LOCALE_TAGS: Record<Locale, string> = {
  ru: "ru-RU",
  uk: "uk-UA",
  en: "en-GB",
  de: "de-DE",
};

export function formatEuro(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

function variantById(id: string): PreviewVariant | null {
  return VARIANTS.find((variant) => variant.id === id) ?? null;
}

export function cityOffers(cityId: CityId): CityOffer[] {
  return OFFERS.flatMap((offer) => {
    if (offer.cityId !== cityId) return [];
    const variant = variantById(offer.variantId);
    if (!variant || !variant.active) return [];
    return [{ variant, offer }];
  });
}

export function cityOffer(cityId: CityId, variantId: string): CityOffer | null {
  return cityOffers(cityId).find((item) => item.variant.id === variantId) ?? null;
}

export function categoriesIn(items: readonly CityOffer[]): ProductCategory[] {
  return [...new Set(items.map((item) => item.variant.category))];
}

export function brandsIn(items: readonly CityOffer[]): string[] {
  return [...new Set(items.map((item) => item.variant.brand))].sort();
}

export function formatsIn(items: readonly CityOffer[]): string[] {
  return [...new Set(items.flatMap((item) => (item.variant.format ? [item.variant.format] : [])))].sort();
}

export function strengthsIn(items: readonly CityOffer[]): number[] {
  return [
    ...new Set(
      items.flatMap((item) => (item.variant.nicotineMgPerPouch === null ? [] : [item.variant.nicotineMgPerPouch])),
    ),
  ].sort((a, b) => a - b);
}

export function pouchCountsIn(items: readonly CityOffer[]): number[] {
  return [
    ...new Set(items.flatMap((item) => (item.variant.pouchesPerCan === null ? [] : [item.variant.pouchesPerCan]))),
  ].sort((a, b) => a - b);
}

export function categoriesForCity(cityId: CityId): ProductCategory[] {
  return categoriesIn(cityOffers(cityId));
}

export function brandsForCity(cityId: CityId): string[] {
  return brandsIn(cityOffers(cityId));
}

export function formatsForCity(cityId: CityId): string[] {
  return formatsIn(cityOffers(cityId));
}

export function strengthsForCity(cityId: CityId): number[] {
  return strengthsIn(cityOffers(cityId));
}

export function pouchCountsForCity(cityId: CityId): number[] {
  return pouchCountsIn(cityOffers(cityId));
}

function matchesQuery(variant: PreviewVariant, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [variant.brand, variant.line, variant.name, variant.flavor ?? "", variant.sku]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

export function filterOffers(items: readonly CityOffer[], filters: CatalogFilters): CityOffer[] {
  return items.filter(({ variant, offer }) => {
    if (!matchesQuery(variant, filters.query)) return false;
    if (filters.category && variant.category !== filters.category) return false;
    if (filters.brand && variant.brand !== filters.brand) return false;
    if (filters.format && variant.format !== filters.format) return false;
    if (filters.nicotineMgPerPouch !== null && variant.nicotineMgPerPouch !== filters.nicotineMgPerPouch) return false;
    if (filters.pouchesPerCan !== null && variant.pouchesPerCan !== filters.pouchesPerCan) return false;
    if (filters.inStockOnly && (offer.available === null || offer.available <= 0)) return false;
    return true;
  });
}

export function filterCityOffers(cityId: CityId, filters: CatalogFilters): CityOffer[] {
  return filterOffers(cityOffers(cityId), filters);
}

export type CartQuoteRow = {
  variantId: string;
  qty: number;
  unitCents: number | null;
  lineCents: number | null;
  purchasable: boolean;
};

export function quoteOffers(
  items: readonly CityOffer[],
  lines: readonly CartLine[],
): { rows: CartQuoteRow[]; totalCents: number } {
  const rows = lines.map((line) => {
    const item = items.find((entry) => entry.variant.id === line.variantId) ?? null;
    const priceCents = item?.offer.priceCents ?? null;
    const available = item?.offer.available ?? null;
    const purchasable = Boolean(item && priceCents !== null && available !== null && available > 0 && line.qty <= available);
    return {
      variantId: line.variantId,
      qty: line.qty,
      unitCents: priceCents,
      lineCents: purchasable && priceCents !== null ? priceCents * line.qty : null,
      purchasable,
    };
  });
  const totalCents = rows.reduce((sum, row) => sum + (row.lineCents ?? 0), 0);
  return { rows, totalCents };
}

export function quoteCart(cityId: CityId, lines: readonly CartLine[]): { rows: CartQuoteRow[]; totalCents: number } {
  return quoteOffers(cityOffers(cityId), lines);
}

export function roomIn(items: readonly CityOffer[], lines: readonly CartLine[], variantId: string): number {
  const item = items.find((entry) => entry.variant.id === variantId) ?? null;
  if (!item || item.offer.available === null || item.offer.available <= 0) return 0;
  const current = lines.find((line) => line.variantId === variantId)?.qty ?? 0;
  return Math.max(0, item.offer.available - current);
}

export function roomToAdd(cityId: CityId, lines: readonly CartLine[], variantId: string): number {
  return roomIn(cityOffers(cityId), lines, variantId);
}

export const PREVIEW_FULFILLMENT = ["pickup"] as const;
export type PreviewFulfillment = (typeof PREVIEW_FULFILLMENT)[number];

export function fulfillmentForCity(_cityId: CityId): readonly PreviewFulfillment[] {
  return PREVIEW_FULFILLMENT;
}

export const PREVIEW_PAYMENT_METHODS: readonly string[] = [];
