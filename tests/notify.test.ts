import { describe, expect, it } from "vitest";
import { noticeText } from "../apps/api/src/notify/text";

describe("notice text", () => {
  it("uses the recipient language and does not invent a payment", () => {
    expect(noticeText("de", { number: "#1001", status: "CREATED", cityId: "muc" })).toBe(
      "Bestellung #1001: Erstellt. München. Zahlung ist nicht verbunden.",
    );
    expect(noticeText("ru", { number: "#1001", status: "READY", cityId: "ham" })).toBe(
      "Заказ #1001: Готов. Hamburg. Оплата не подключена.",
    );
  });
});