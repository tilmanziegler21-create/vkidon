import { createHmac, timingSafeEqual } from "node:crypto";

export type TelegramProfile = {
  id: string;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  languageCode: string | null;
};

export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  nowSeconds: number,
  maxAgeSeconds: number,
): TelegramProfile | null {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[0-9a-f]+$/i.test(hash)) return null;
  const pairs: Array<[string, string]> = [];
  for (const [key, value] of params.entries()) {
    if (key === "hash") continue;
    pairs.push([key, value]);
  }
  pairs.sort((left, right) => left[0].localeCompare(right[0]));
  const dataCheckString = pairs.map(([key, value]) => `${key}=${value}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const calculated = createHmac("sha256", secret).update(dataCheckString).digest("hex");
  const left = Buffer.from(calculated, "hex");
  const right = Buffer.from(hash, "hex");
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  const authDate = Number(params.get("auth_date"));
  if (!Number.isFinite(authDate)) return null;
  if (authDate > nowSeconds + 60) return null;
  if (nowSeconds - authDate > maxAgeSeconds) return null;
  const rawUser = params.get("user");
  if (!rawUser) return null;
  let user: unknown;
  try {
    user = JSON.parse(rawUser);
  } catch {
    return null;
  }
  if (!user || typeof user !== "object" || !("id" in user)) return null;
  const id = (user as { id: unknown }).id;
  if (typeof id !== "number" || !Number.isSafeInteger(id)) return null;
  const text = (value: unknown) => (typeof value === "string" && value.length > 0 ? value : null);
  return {
    id: String(id),
    username: text((user as { username?: unknown }).username),
    firstName: text((user as { first_name?: unknown }).first_name),
    lastName: text((user as { last_name?: unknown }).last_name),
    languageCode: text((user as { language_code?: unknown }).language_code),
  };
}
