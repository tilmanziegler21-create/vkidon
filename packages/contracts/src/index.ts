export const CITY_IDS = ["muc", "ham", "fra"] as const;
export type CityId = (typeof CITY_IDS)[number];

export const LOCALES = ["ru", "uk", "en", "de"] as const;
export type Locale = (typeof LOCALES)[number];

export type ThemeName = "dark" | "light";

export type CartLine = {
  variantId: string;
  qty: number;
};

export type Carts = Record<CityId, CartLine[]>;

export const PREFERENCES_STORAGE_KEY = "vkidon-preferences";

export type StoredPreferences = {
  cityId?: CityId;
  locale?: Locale;
  localeLocked?: boolean;
  theme?: ThemeName;
  carts?: Carts;
};
