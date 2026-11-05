import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  PREFERENCES_STORAGE_KEY,
  addLine,
  cityOffer,
  detectLocale,
  emptyCarts,
  isCityId,
  isLocale,
  isThemeName,
  normalizeCarts,
  roomToAdd,
  setLineQty,
  type Carts,
  type CityId,
  type Locale,
  type ThemeName,
} from "@vkidon/domain";

type PreferencesState = {
  cityId: CityId;
  locale: Locale;
  localeLocked: boolean;
  theme: ThemeName;
  carts: Carts;
  setCity: (cityId: CityId) => void;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeName) => void;
  addToCart: (variantId: string, qty?: number, available?: number) => void;
  setQty: (variantId: string, qty: number, available?: number) => void;
  clearCity: () => void;
};

function telegramLanguage(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const telegram = window.Telegram?.WebApp;
  if (!telegram) return undefined;
  const insideTelegram = Boolean(telegram.initData || (telegram.platform && telegram.platform !== "unknown"));
  if (!insideTelegram) return undefined;
  return telegram.initDataUnsafe?.user?.language_code;
}

function readInitial(): Pick<PreferencesState, "cityId" | "locale" | "localeLocked" | "theme" | "carts"> {
  const detected = detectLocale(
    telegramLanguage() ?? (typeof navigator === "undefined" ? undefined : navigator.language),
  );
  const fallback = {
    cityId: "muc" as const,
    locale: detected,
    localeLocked: false,
    theme: "dark" as const,
    carts: emptyCarts(),
  };
  if (typeof localStorage === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as { state?: Record<string, unknown> };
    const state = parsed.state ?? {};
    return {
      cityId: isCityId(state.cityId) ? state.cityId : fallback.cityId,
      locale: isLocale(state.locale) ? state.locale : fallback.locale,
      localeLocked: state.localeLocked === true,
      theme: isThemeName(state.theme) ? state.theme : fallback.theme,
      carts: normalizeCarts(state.carts),
    };
  } catch {
    return fallback;
  }
}

const initial = readInitial();

export const usePreferences = create<PreferencesState>()(
  persist(
    (set, get) => ({
      ...initial,
      setCity: (cityId) => set({ cityId }),
      setLocale: (locale) => set({ locale, localeLocked: true }),
      setTheme: (theme) => set({ theme }),
      addToCart: (variantId, qty = 1, available) => {
        const { carts, cityId } = get();
        const lines = carts[cityId];
        const current = lines.find((line) => line.variantId === variantId)?.qty ?? 0;
        const room = available === undefined ? roomToAdd(cityId, lines, variantId) : Math.max(0, available - current);
        const next = Math.min(qty, room);
        if (next <= 0) return;
        set({ carts: addLine(carts, cityId, variantId, next) });
      },
      setQty: (variantId, qty, available) => {
        const { carts, cityId } = get();
        if (qty <= 0) {
          set({ carts: setLineQty(carts, cityId, variantId, 0) });
          return;
        }
        const cap = available ?? cityOffer(cityId, variantId)?.offer.available;
        if (cap == null || cap <= 0) return;
        set({ carts: setLineQty(carts, cityId, variantId, Math.min(qty, cap)) });
      },
      clearCity: () => {
        const { carts, cityId } = get();
        set({ carts: { ...carts, [cityId]: [] } });
      },
    }),
    { name: PREFERENCES_STORAGE_KEY, version: 1 },
  ),
);
