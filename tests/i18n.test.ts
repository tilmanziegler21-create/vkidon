import { describe, expect, it } from "vitest";
import de from "../packages/i18n/src/locales/de.json";
import en from "../packages/i18n/src/locales/en.json";
import ru from "../packages/i18n/src/locales/ru.json";
import uk from "../packages/i18n/src/locales/uk.json";

function flatten(value: unknown, prefix = ""): Map<string, string> {
  const result = new Map<string, string>();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      const next = prefix ? `${prefix}.${key}` : key;
      for (const [childKey, childValue] of flatten(child, next)) result.set(childKey, childValue);
    }
    return result;
  }
  result.set(prefix, String(value));
  return result;
}

describe("translations", () => {
  it("keeps the same keys in ru, uk, en and de", () => {
    const locales = { ru: flatten(ru), uk: flatten(uk), en: flatten(en), de: flatten(de) };
    const base = [...locales.ru.keys()].sort();
    expect(base.length).toBeGreaterThan(40);
    for (const [name, messages] of Object.entries(locales)) {
      expect([...messages.keys()].sort(), name).toEqual(base);
      for (const [key, text] of messages) {
        expect(text.trim(), `${name}.${key}`).not.toBe("");
      }
    }
  });
});
