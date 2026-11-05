import { createHmac } from "node:crypto";

export const TEST_BOT_TOKEN = "123456:TESTTOKEN";

export function signInitData(fields: Record<string, string>, botToken = TEST_BOT_TOKEN): string {
  const pairs = Object.entries(fields).sort((left, right) => left[0].localeCompare(right[0]));
  const dataCheckString = pairs.map(([key, value]) => `${key}=${value}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const hash = createHmac("sha256", secret).update(dataCheckString).digest("hex");
  return new URLSearchParams({ ...fields, hash }).toString();
}

export function signedUser(id: number, nowSeconds = Math.floor(Date.now() / 1000)): string {
  return signInitData({
    auth_date: String(nowSeconds),
    query_id: "AAE",
    user: JSON.stringify({ id, first_name: "Ada", username: "ada", language_code: "de" }),
  });
}
