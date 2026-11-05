import { createHash, randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Database } from "../db/client";
import { sessions, users } from "../db/schema";
import { isRole, type Role } from "../orders/machine";
import type { TelegramProfile } from "./telegram";

export type SessionResult = {
  token: string;
  expiresAt: string;
  profile: {
    firstName: string | null;
    lastName: string | null;
    username: string | null;
    languageCode: string | null;
  };
};

export async function upsertTelegramUser(
  db: Database,
  profile: TelegramProfile,
  now: Date,
): Promise<{ id: string; role: Role }> {
  const [existing] = await db.select().from(users).where(eq(users.telegramId, profile.id));
  const userId = existing?.id ?? randomUUID();
  if (!existing) {
    await db.insert(users).values({
      id: userId,
      telegramId: profile.id,
      username: profile.username,
      firstName: profile.firstName,
      lastName: profile.lastName,
      languageCode: profile.languageCode,
      role: "customer",
      createdAt: now,
    });
    return { id: userId, role: "customer" };
  }
  if (!isRole(existing.role)) throw new Error("unknown role");
  await db
    .update(users)
    .set({
      username: profile.username,
      firstName: profile.firstName,
      lastName: profile.lastName,
      languageCode: profile.languageCode,
    })
    .where(eq(users.id, userId));
  return { id: userId, role: existing.role };
}

export async function openSession(
  db: Database,
  profile: TelegramProfile,
  now: Date,
  ttlSeconds: number,
): Promise<SessionResult> {
  const user = await upsertTelegramUser(db, profile, now);
  const userId = user.id;
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
  await db.insert(sessions).values({
    id: randomUUID(),
    userId,
    tokenHash: createHash("sha256").update(token).digest("hex"),
    expiresAt,
    createdAt: now,
  });
  return {
    token,
    expiresAt: expiresAt.toISOString(),
    profile: {
      firstName: profile.firstName,
      lastName: profile.lastName,
      username: profile.username,
      languageCode: profile.languageCode,
    },
  };
}
