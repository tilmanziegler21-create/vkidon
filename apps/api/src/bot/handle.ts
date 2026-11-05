import { and, desc, inArray } from "drizzle-orm";
import { CITIES, detectLocale, isCityId, type Locale } from "@vkidon/domain";
import { upsertTelegramUser } from "../auth/session";
import type { Database } from "../db/client";
import { orders } from "../db/schema";
import { ApiError } from "../errors";
import { isOrderStatus, type OrderStatus } from "../orders/machine";
import { listOrders, transitionOrder, type Actor } from "../orders/service";
import { visibleCityIds } from "../staff";
import { noticeText } from "../notify/text";
import { BOT_COPY } from "./copy";

export type Incoming = {
  chatId: string;
  telegramId: string;
  languageCode: string | null;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  text: string | null;
  callbackData: string | null;
};

export type Outgoing = {
  chatId: string;
  text: string;
  buttons: Array<{ label: string; data: string }>;
};

const STAFF = new Set(["courier", "city_manager", "admin", "superadmin"]);

function commandOf(text: string | null): string {
  if (!text) return "";
  const first = text.trim().split(/\s+/)[0] ?? "";
  return first.split("@")[0]?.toLowerCase() ?? "";
}

function reply(chatId: string, text: string, buttons: Outgoing["buttons"] = []): Outgoing {
  return { chatId, text, buttons };
}

function cityName(cityId: string): string {
  return isCityId(cityId) ? CITIES[cityId].name : cityId;
}

export async function handleUpdate(
  db: Database,
  incoming: Incoming,
  now: Date,
  webAppUrl: string | null,
): Promise<Outgoing> {
  const language = detectLocale(incoming.languageCode);
  const copy = BOT_COPY[language];
  const user = await upsertTelegramUser(
    db,
    {
      id: incoming.telegramId,
      username: incoming.username,
      firstName: incoming.firstName,
      lastName: incoming.lastName,
      languageCode: incoming.languageCode,
    },
    now,
  );
  const actor: Actor = { id: user.id, role: user.role };
  if (incoming.callbackData) return applyCallback(db, actor, incoming, language, now);
  const command = commandOf(incoming.text);
  if (command === "/start") return reply(incoming.chatId, `${copy.start}\n${STAFF.has(actor.role) ? copy.helpStaff : copy.helpCustomer}`);
  if (command === "/help") return reply(incoming.chatId, STAFF.has(actor.role) ? copy.helpStaff : copy.helpCustomer);
  if (command === "/shop") {
    return reply(incoming.chatId, webAppUrl ? `${copy.shopReady} ${webAppUrl}` : copy.shopMissing);
  }
  if (command === "/myid") return reply(incoming.chatId, `${copy.myId} ${incoming.telegramId}`);
  if (command === "/orders") return listOwn(db, actor, incoming.chatId, language);
  if (command === "/courier") return listCourier(db, actor, incoming.chatId, language);
  return reply(incoming.chatId, STAFF.has(actor.role) ? copy.helpStaff : copy.helpCustomer);
}

async function listOwn(db: Database, actor: Actor, chatId: string, language: Locale): Promise<Outgoing> {
  const copy = BOT_COPY[language];
  const orders = await listOrders(db, actor.id);
  if (orders.length === 0) return reply(chatId, copy.ordersEmpty);
  const lines = orders.slice(0, 10).map((order) => `${order.number} · ${order.status} · ${cityName(order.cityId)}`);
  return reply(chatId, `${copy.ordersTitle}\n${lines.join("\n")}`);
}

async function listCourier(db: Database, actor: Actor, chatId: string, language: Locale): Promise<Outgoing> {
  const copy = BOT_COPY[language];
  if (!STAFF.has(actor.role)) return reply(chatId, copy.noAccess);
  const cityIds = await visibleCityIds(db, actor);
  if (cityIds.length === 0) return reply(chatId, copy.noAccess);
  const statuses = actor.role === "courier" ? ["READY"] : ["CREATED", "CONFIRMED", "READY"];
  const rows = await db
    .select({
      number: orders.number,
      status: orders.status,
      cityId: orders.cityId,
    })
    .from(orders)
    .where(and(inArray(orders.cityId, cityIds), inArray(orders.status, statuses)))
    .orderBy(desc(orders.createdAt))
    .limit(10);
  if (rows.length === 0) return reply(chatId, copy.courierEmpty);
  const buttons = rows.flatMap((row) => {
    if (!isOrderStatus(row.status)) return [];
    const action = nextAction(actor.role, row.status);
    if (!action) return [];
    const label = `${copy[action.label]} #${row.number}`;
    return [{ label, data: `${action.data}:${row.number}` }];
  });
  const lines = rows.map((row) => `#${row.number} · ${row.status} · ${cityName(row.cityId)}`);
  return reply(chatId, `${copy.courierTitle}\n${lines.join("\n")}`, buttons);
}

function nextAction(role: Actor["role"], status: OrderStatus): { label: "confirm" | "ready" | "complete"; data: string } | null {
  if (role === "courier") return status === "READY" ? { label: "complete", data: "complete" } : null;
  if (status === "CREATED") return { label: "confirm", data: "confirm" };
  if (status === "CONFIRMED") return { label: "ready", data: "ready" };
  if (status === "READY") return { label: "complete", data: "complete" };
  return null;
}

async function applyCallback(
  db: Database,
  actor: Actor,
  incoming: Incoming,
  language: Locale,
  now: Date,
): Promise<Outgoing> {
  const copy = BOT_COPY[language];
  const match = /^(confirm|ready|complete):([1-9][0-9]*)$/.exec(incoming.callbackData ?? "");
  if (!match) return reply(incoming.chatId, copy.unchanged);
  const target: OrderStatus = match[1] === "confirm" ? "CONFIRMED" : match[1] === "ready" ? "READY" : "COMPLETED";
  try {
    const order = await transitionOrder(db, actor, match[2] ?? "", target, now);
    return reply(
      incoming.chatId,
      noticeText(language, { number: order.number, status: order.status, cityId: order.cityId }),
    );
  } catch (error) {
    if (error instanceof ApiError) return reply(incoming.chatId, copy.unchanged);
    throw error;
  }
}
