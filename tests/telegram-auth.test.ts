import { describe, expect, it } from "vitest";
import { verifyTelegramInitData } from "../apps/api/src/auth/telegram";
import { TEST_BOT_TOKEN, signInitData, signedUser } from "./telegram-fixture";

describe("telegram initData", () => {
  it("accepts a signature built from the Telegram check string", () => {
    const now = 1_700_000_000;
    const initData = signedUser(42, now);
    const profile = verifyTelegramInitData(initData, TEST_BOT_TOKEN, now, 3600);
    expect(profile).toEqual({
      id: "42",
      username: "ada",
      firstName: "Ada",
      lastName: null,
      languageCode: "de",
    });
  });

  it("rejects a changed field and an old auth date", () => {
    const now = 1_700_000_000;
    const initData = signInitData({ auth_date: String(now), user: JSON.stringify({ id: 7 }) });
    const params = new URLSearchParams(initData);
    params.set("auth_date", String(now - 10));
    expect(verifyTelegramInitData(params.toString(), TEST_BOT_TOKEN, now, 3600)).toBeNull();
    expect(verifyTelegramInitData(initData, TEST_BOT_TOKEN, now + 10_000, 3600)).toBeNull();
    expect(verifyTelegramInitData(initData, "other-token", now, 3600)).toBeNull();
  });
});
