import type { Locale } from "@vkidon/domain";
import type { TFunction } from "i18next";

function form(locale: Locale, count: number): "One" | "Few" | "Many" {
  if (locale === "en" || locale === "de") return count === 1 ? "One" : "Many";
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "One";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "Few";
  return "Many";
}

export function canLabel(locale: Locale, count: number, t: TFunction): string {
  return t(`shop.can${form(locale, count)}`, { count });
}

export function variantLabel(locale: Locale, count: number, t: TFunction): string {
  return t(`shop.variant${form(locale, count)}`, { count });
}
