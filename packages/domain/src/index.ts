import {
  CITY_IDS,
  LOCALES,
  type CartLine,
  type Carts,
  type CityId,
  type Locale,
  type StoredPreferences,
  type ThemeName,
} from "@vkidon/contracts";

export type { CartLine, Carts, CityId, Locale, StoredPreferences, ThemeName };
export { CITY_IDS, LOCALES, PREFERENCES_STORAGE_KEY } from "@vkidon/contracts";

export type City = {
  id: CityId;
  code: "MUC" | "HAM" | "FRA";
  name: string;
};

export const CITIES: Record<CityId, City> = {
  muc: { id: "muc", code: "MUC", name: "München" },
  ham: { id: "ham", code: "HAM", name: "Hamburg" },
  fra: { id: "fra", code: "FRA", name: "Frankfurt am Main" },
};

export const CITY_LIST: readonly City[] = CITY_IDS.map((id) => CITIES[id]);

export function isCityId(value: unknown): value is CityId {
  return typeof value === "string" && (CITY_IDS as readonly string[]).includes(value);
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function isThemeName(value: unknown): value is ThemeName {
  return value === "dark" || value === "light";
}

export function detectLocale(language: string | null | undefined): Locale {
  if (!language) return "en";
  const code = language.toLowerCase().replaceAll("_", "-");
  if (code.startsWith("ru")) return "ru";
  if (code.startsWith("uk") || code.startsWith("ua")) return "uk";
  if (code.startsWith("de")) return "de";
  if (code.startsWith("en")) return "en";
  return "en";
}

export function emptyCarts(): Carts {
  return { muc: [], ham: [], fra: [] };
}

export function normalizeCarts(value: unknown): Carts {
  const carts = emptyCarts();
  if (!value || typeof value !== "object") return carts;
  const source = value as Partial<Record<CityId, unknown>>;
  for (const cityId of CITY_IDS) {
    const lines = source[cityId];
    if (!Array.isArray(lines)) continue;
    carts[cityId] = lines.flatMap((line) => {
      if (!line || typeof line !== "object") return [];
      const variantId = (line as { variantId?: unknown }).variantId;
      const qty = (line as { qty?: unknown }).qty;
      if (typeof variantId !== "string" || variantId.length === 0) return [];
      if (typeof qty !== "number" || !Number.isInteger(qty) || qty <= 0) return [];
      return [{ variantId, qty }];
    });
  }
  return carts;
}

export function addLine(carts: Carts, cityId: CityId, variantId: string, qty = 1): Carts {
  if (!Number.isInteger(qty) || qty <= 0) return carts;
  const lines = carts[cityId];
  const index = lines.findIndex((line) => line.variantId === variantId);
  const next =
    index === -1
      ? [...lines, { variantId, qty }]
      : lines.map((line, lineIndex) =>
          lineIndex === index ? { ...line, qty: line.qty + qty } : line,
        );
  return { ...carts, [cityId]: next };
}

export function setLineQty(carts: Carts, cityId: CityId, variantId: string, qty: number): Carts {
  const lines = carts[cityId].flatMap((line) => {
    if (line.variantId !== variantId) return [line];
    if (!Number.isInteger(qty) || qty <= 0) return [];
    return [{ ...line, qty }];
  });
  return { ...carts, [cityId]: lines };
}

export function cartCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

export const SPLASH_SESSION_KEY = "vkidon.splash.seen";

export function shouldShowSplash(input: { seen: boolean; reducedMotion: boolean }): boolean {
  if (input.reducedMotion) return false;
  if (input.seen) return false;
  return true;
}

export type ChromeInsets = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

const ZERO_INSETS: ChromeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

export function resolveChromeInsets(input: {
  inTelegram: boolean;
  safeArea: ChromeInsets;
  contentSafeArea: ChromeInsets;
}): { insets: ChromeInsets; applyCssEnv: boolean } {
  if (!input.inTelegram) {
    return { insets: ZERO_INSETS, applyCssEnv: true };
  }
  return {
    applyCssEnv: false,
    insets: {
      top: input.safeArea.top + input.contentSafeArea.top,
      right: input.safeArea.right + input.contentSafeArea.right,
      bottom: input.safeArea.bottom + input.contentSafeArea.bottom,
      left: input.safeArea.left + input.contentSafeArea.left,
    },
  };
}

export {
  EMPTY_FILTERS,
  PREVIEW_OFFERS,
  PREVIEW_PAYMENT_METHODS,
  PREVIEW_VARIANTS,
  brandsForCity,
  brandsIn,
  categoriesForCity,
  categoriesIn,
  cityOffer,
  cityOffers,
  filterCityOffers,
  filterOffers,
  formatEuro,
  formatsForCity,
  formatsIn,
  fulfillmentForCity,
  pouchCountsForCity,
  pouchCountsIn,
  quoteCart,
  quoteOffers,
  roomIn,
  roomToAdd,
  strengthsForCity,
  strengthsIn,
} from "./catalog";
export type {
  CartQuoteRow,
  CatalogFilters,
  CityOffer,
  PreviewFulfillment,
  PreviewOffer,
  PreviewVariant,
  ProductCategory,
} from "./catalog";

export function resolveAppHeight(input: {
  telegramViewportHeight?: number | null;
  visualViewportHeight?: number | null;
  innerHeight: number;
}): number {
  const telegramHeight = input.telegramViewportHeight;
  if (telegramHeight && telegramHeight > 0) return telegramHeight;
  const visualHeight = input.visualViewportHeight;
  if (visualHeight && visualHeight > 0) return visualHeight;
  return input.innerHeight;
}
