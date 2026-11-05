import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CITY_LIST,
  addLine,
  cartCount,
  detectLocale,
  emptyCarts,
  normalizeCarts,
  resolveAppHeight,
  resolveChromeInsets,
  setLineQty,
  shouldShowSplash,
} from "../packages/domain/src/index";

describe("cities", () => {
  it("keeps three separate city catalogs", () => {
    expect(CITY_LIST.map((city) => city.code)).toEqual(["MUC", "HAM", "FRA"]);
  });

  it("has the extracted city marks", () => {
    for (const file of ["vkidon-muc.webp", "vkidon-ham.webp", "vkidon-fra.webp"]) {
      expect(existsSync(resolve("assets/brand", file))).toBe(true);
    }
  });
});

describe("locale", () => {
  it("maps telegram language codes", () => {
    expect(detectLocale("ru")).toBe("ru");
    expect(detectLocale("uk-UA")).toBe("uk");
    expect(detectLocale("ua")).toBe("uk");
    expect(detectLocale("de-DE")).toBe("de");
    expect(detectLocale("en")).toBe("en");
    expect(detectLocale("fr")).toBe("en");
    expect(detectLocale(undefined)).toBe("en");
  });
});

describe("carts", () => {
  it("does not mix cities and ignores invalid quantities", () => {
    const muc = addLine(emptyCarts(), "muc", "sku-1", 2);
    const both = addLine(muc, "ham", "sku-9", 1);
    expect(both.muc).toEqual([{ variantId: "sku-1", qty: 2 }]);
    expect(both.ham).toEqual([{ variantId: "sku-9", qty: 1 }]);
    expect(both.fra).toEqual([]);
    expect(addLine(both, "muc", "sku-1", 1).muc[0]?.qty).toBe(3);
    expect(addLine(both, "muc", "sku-1", 0)).toEqual(both);
    expect(cartCount(setLineQty(both, "muc", "sku-1", 0).muc)).toBe(0);
  });

  it("drops broken stored lines", () => {
    const carts = normalizeCarts({
      muc: [{ variantId: "sku-1", qty: 2 }, { variantId: "", qty: 1 }, { qty: 4 }],
      ham: "nope",
    });
    expect(carts.muc).toEqual([{ variantId: "sku-1", qty: 2 }]);
    expect(carts.ham).toEqual([]);
    expect(carts.fra).toEqual([]);
  });
});

describe("telegram chrome", () => {
  it("adds safe area and content safe area once inside telegram", () => {
    const chrome = resolveChromeInsets({
      inTelegram: true,
      safeArea: { top: 47, right: 0, bottom: 34, left: 0 },
      contentSafeArea: { top: 12, right: 0, bottom: 8, left: 0 },
    });
    expect(chrome.applyCssEnv).toBe(false);
    expect(chrome.insets).toEqual({ top: 59, right: 0, bottom: 42, left: 0 });
  });

  it("uses css env outside telegram instead of adding both", () => {
    const chrome = resolveChromeInsets({
      inTelegram: false,
      safeArea: { top: 47, right: 0, bottom: 34, left: 0 },
      contentSafeArea: { top: 12, right: 0, bottom: 0, left: 0 },
    });
    expect(chrome.applyCssEnv).toBe(true);
    expect(chrome.insets.top).toBe(0);
  });

  it("prefers the telegram viewport height over the window", () => {
    expect(
      resolveAppHeight({
        telegramViewportHeight: 640,
        visualViewportHeight: 700,
        innerHeight: 800,
      }),
    ).toBe(640);
    expect(
      resolveAppHeight({
        telegramViewportHeight: null,
        visualViewportHeight: 700,
        innerHeight: 800,
      }),
    ).toBe(700);
  });
});

describe("splash", () => {
  it("plays once and skips reduced motion", () => {
    expect(shouldShowSplash({ seen: false, reducedMotion: false })).toBe(true);
    expect(shouldShowSplash({ seen: true, reducedMotion: false })).toBe(false);
    expect(shouldShowSplash({ seen: false, reducedMotion: true })).toBe(false);
  });
});
