import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgTable, primaryKey, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

const at = { withTimezone: true, mode: "date" } as const;

export const cities = pgTable("cities", {
  id: text("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
});

export const variants = pgTable("variants", {
  id: text("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  brand: text("brand").notNull(),
  line: text("line").notNull(),
  name: text("name").notNull(),
  flavor: text("flavor"),
  category: text("category").notNull(),
  nicotineMgPerPouch: integer("nicotine_mg_per_pouch"),
  nicotineMgPerG: integer("nicotine_mg_per_g"),
  pouchesPerCan: integer("pouches_per_can"),
  netWeightG: integer("net_weight_g"),
  format: text("format"),
  active: boolean("active").notNull(),
  preview: boolean("preview").notNull(),
});

export const offers = pgTable(
  "offers",
  {
    variantId: text("variant_id")
      .notNull()
      .references(() => variants.id),
    cityId: text("city_id")
      .notNull()
      .references(() => cities.id),
    priceCents: integer("price_cents").notNull(),
    onHand: integer("on_hand").notNull(),
    reserved: integer("reserved").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.variantId, table.cityId] }),
    check("offers_on_hand_nonnegative", sql`${table.onHand} >= 0`),
    check("offers_reserved_nonnegative", sql`${table.reserved} >= 0`),
    check("offers_reserved_le_on_hand", sql`${table.reserved} <= ${table.onHand}`),
    check("offers_price_nonnegative", sql`${table.priceCents} >= 0`),
  ],
);

export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  telegramId: text("telegram_id").notNull().unique(),
  username: text("username"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  languageCode: text("language_code"),
  role: text("role").notNull(),
  createdAt: timestamp("created_at", at).notNull(),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", at).notNull(),
  createdAt: timestamp("created_at", at).notNull(),
});

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey(),
    number: integer("number").notNull().unique(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    cityId: text("city_id")
      .notNull()
      .references(() => cities.id),
    status: text("status").notNull(),
    fulfillment: text("fulfillment").notNull(),
    totalCents: integer("total_cents").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    requestHash: text("request_hash").notNull(),
    expiresAt: timestamp("expires_at", at),
    createdAt: timestamp("created_at", at).notNull(),
    updatedAt: timestamp("updated_at", at).notNull(),
  },
  (table) => [
    unique("orders_user_idempotency").on(table.userId, table.idempotencyKey),
    index("orders_user_created").on(table.userId, table.createdAt),
  ],
);

export const orderLines = pgTable("order_lines", {
  id: uuid("id").primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id),
  variantId: text("variant_id").notNull(),
  productName: text("product_name").notNull(),
  qty: integer("qty").notNull(),
  unitCents: integer("unit_cents").notNull(),
  lineCents: integer("line_cents").notNull(),
});

export const orderEvents = pgTable("order_events", {
  id: uuid("id").primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  actorId: uuid("actor_id"),
  createdAt: timestamp("created_at", at).notNull(),
});

export const cityFulfillment = pgTable(
  "city_fulfillment",
  {
    cityId: text("city_id")
      .primaryKey()
      .references(() => cities.id),
    method: text("method").notNull(),
    place: text("place"),
    hours: text("hours"),
  },
  (table) => [check("city_fulfillment_method", sql`${table.method} = 'pickup'`)],
);

export const staffCities = pgTable(
  "staff_cities",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    cityId: text("city_id")
      .notNull()
      .references(() => cities.id),
  },
  (table) => [primaryKey({ columns: [table.userId, table.cityId] })],
);

export const notificationOutbox = pgTable("notification_outbox", {
  id: uuid("id").primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id),
  telegramId: text("telegram_id").notNull(),
  locale: text("locale"),
  status: text("status").notNull(),
  payload: jsonb("payload").$type<{ number: string; status: string; cityId: string }>().notNull(),
  attempts: integer("attempts").notNull(),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", at).notNull(),
  updatedAt: timestamp("updated_at", at).notNull(),
  sentAt: timestamp("sent_at", at),
});

export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey(),
  actorId: uuid("actor_id").references(() => users.id),
  action: text("action").notNull(),
  cityId: text("city_id"),
  entity: text("entity").notNull(),
  entityId: text("entity_id").notNull(),
  detail: text("detail"),
  createdAt: timestamp("created_at", at).notNull(),
});

export const stockEvents = pgTable("stock_events", {
  id: uuid("id").primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id),
  variantId: text("variant_id").notNull(),
  cityId: text("city_id").notNull(),
  kind: text("kind").notNull(),
  qty: integer("qty").notNull(),
  createdAt: timestamp("created_at", at).notNull(),
});

export const schema = {
  cities,
  variants,
  offers,
  users,
  sessions,
  orders,
  orderLines,
  orderEvents,
  stockEvents,
  cityFulfillment,
  staffCities,
  notificationOutbox,
  auditLog,
};
