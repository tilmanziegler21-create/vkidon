import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openDatabase } from "../apps/api/src/db/client";
import { migrate } from "../apps/api/src/db/migrate";
import { handleUpdate } from "../apps/api/src/bot/handle";
import { assignStaffCity, offerStock, resetPreviewStock, seedCatalog, setTelegramRole } from "../apps/api/src/db/seed";
import { deliverOutbox, outboxRows } from "../apps/api/src/notify/outbox";
import { buildApp } from "../apps/api/src/http";
import { TEST_BOT_TOKEN, signedUser } from "./telegram-fixture";

const databaseUrl = process.env.VKIDON_TEST_DATABASE_URL;
const describeDb = databaseUrl ? describe : describe.skip;

describeDb("api", () => {
  const url = databaseUrl ?? "";
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    await migrate(url);
    const opened = openDatabase(url);
    try {
      await seedCatalog(opened.db);
    } finally {
      await opened.queryClient.end();
    }
    app = await buildApp({
      databaseUrl: url,
      botToken: TEST_BOT_TOKEN,
      corsOrigin: "http://127.0.0.1:5173",
      sessionTtlSeconds: 3600,
      initDataMaxAgeSeconds: 3600,
      orderTtlSeconds: null,
      logger: false,
    });
  });

  beforeEach(async () => {
    const opened = openDatabase(url);
    try {
      await resetPreviewStock(opened.db);
    } finally {
      await opened.queryClient.end();
    }
  });

  afterAll(async () => {
    await app.close();
  });

  async function login(id: number): Promise<string> {
    const response = await app.inject({
      method: "POST",
      url: "/v1/auth/telegram",
      payload: { initData: signedUser(id) },
    });
    expect(response.statusCode).toBe(200);
    const body = response.json<{ token: string; profile: { firstName: string | null } }>();
    expect(body.profile.firstName).toBe("Ada");
    expect(body).not.toHaveProperty("id");
    return body.token;
  }

  async function available(city: string, variantId: string): Promise<number> {
    const response = await app.inject({ method: "GET", url: `/v1/catalog?city=${city}` });
    expect(response.statusCode).toBe(200);
    const body = response.json<{ items: Array<{ variant: { id: string }; offer: { available: number } }> }>();
    const item = body.items.find((entry) => entry.variant.id === variantId);
    if (!item) throw new Error(`missing ${city} ${variantId}`);
    return item.offer.available;
  }

  it("serves each city from its own stock and hides inactive cards", async () => {
    const muc = await app.inject({ method: "GET", url: "/v1/catalog?city=muc" });
    const fra = await app.inject({ method: "GET", url: "/v1/catalog?city=fra" });
    const mucBody = muc.json<{
      preview: boolean;
      items: Array<{ variant: { id: string; nicotineMgPerG: number | null; nicotineMgPerPouch: number | null } }>;
    }>();
    const fraIds = fra.json<{ items: Array<{ variant: { id: string } }> }>().items.map((item) => item.variant.id);
    expect(mucBody.preview).toBe(true);
    expect(mucBody.items.map((item) => item.variant.id)).toEqual(["sample-berry", "sample-mint"]);
    expect(fraIds).toEqual(["sample-citrus", "sample-berry"]);
    const berry = mucBody.items.find((item) => item.variant.id === "sample-berry");
    expect(berry?.variant.nicotineMgPerPouch).toBe(8);
    expect(berry?.variant.nicotineMgPerG).toBeNull();
    const missing = await app.inject({ method: "GET", url: "/v1/catalog/sample-mint?city=fra" });
    expect(missing.statusCode).toBe(404);
  });

  it("saves one order for a repeated key and does not reserve twice", async () => {
    const token = await login(424242);
    const payload = { cityId: "muc", fulfillment: "pickup", lines: [{ variantId: "sample-mint", qty: 2 }] };
    const headers = { authorization: `Bearer ${token}`, "idempotency-key": "11111111-1111-4111-8111-111111111111" };
    const [first, second] = await Promise.all([
      app.inject({ method: "POST", url: "/v1/orders", headers, payload }),
      app.inject({ method: "POST", url: "/v1/orders", headers, payload }),
    ]);
    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    const saved = first.json<{ number: string; status: string; totalCents: number }>();
    expect(saved).toMatchObject({ number: "#1001", status: "CREATED", totalCents: 1780 });
    expect(saved).not.toHaveProperty("id");
    expect(second.json()).toMatchObject({ number: "#1001" });
    expect(await available("muc", "sample-mint")).toBe(3);
    const conflict = await app.inject({
      method: "POST",
      url: "/v1/orders",
      headers,
      payload: { ...payload, lines: [{ variantId: "sample-mint", qty: 1 }] },
    });
    expect(conflict.statusCode).toBe(409);
    expect(conflict.json()).toEqual({ error: "idempotency_conflict" });
    expect(await available("muc", "sample-mint")).toBe(3);
  });

  it("rejects stock the city does not have and keeps the other city untouched", async () => {
    const token = await login(424242);
    const denied = await app.inject({
      method: "POST",
      url: "/v1/orders",
      headers: { authorization: `Bearer ${token}`, "idempotency-key": "22222222-2222-4222-8222-222222222222" },
      payload: { cityId: "fra", fulfillment: "pickup", lines: [{ variantId: "sample-mint", qty: 1 }] },
    });
    expect(denied.statusCode).toBe(409);
    const tooMany = await app.inject({
      method: "POST",
      url: "/v1/orders",
      headers: { authorization: `Bearer ${token}`, "idempotency-key": "33333333-3333-4333-8333-333333333333" },
      payload: { cityId: "muc", fulfillment: "pickup", lines: [{ variantId: "sample-mint", qty: 6 }] },
    });
    expect(tooMany.statusCode).toBe(409);
    expect(await available("muc", "sample-mint")).toBe(5);
    expect(await available("ham", "sample-mint")).toBe(2);
  });

  it("lets the owner cancel and a manager confirm without mixing accounts", async () => {
    const owner = await login(424242);
    const other = await login(525252);
    const created = await app.inject({
      method: "POST",
      url: "/v1/orders",
      headers: { authorization: `Bearer ${owner}`, "idempotency-key": "44444444-4444-4444-8444-444444444444" },
      payload: { cityId: "muc", fulfillment: "pickup", lines: [{ variantId: "sample-mint", qty: 1 }] },
    });
    expect(created.statusCode).toBe(200);
    const foreign = await app.inject({
      method: "GET",
      url: "/v1/orders/1001",
      headers: { authorization: `Bearer ${other}` },
    });
    expect(foreign.statusCode).toBe(404);
    const customerConfirm = await app.inject({
      method: "POST",
      url: "/v1/orders/1001/transition",
      headers: { authorization: `Bearer ${owner}` },
      payload: { status: "CONFIRMED" },
    });
    expect(customerConfirm.statusCode).toBe(403);
    const opened = openDatabase(url);
    try {
      await setTelegramRole(opened.db, "525252", "city_manager");
      await assignStaffCity(opened.db, "525252", "muc");
    } finally {
      await opened.queryClient.end();
    }
    const confirmed = await app.inject({
      method: "POST",
      url: "/v1/orders/1001/transition",
      headers: { authorization: `Bearer ${other}` },
      payload: { status: "CONFIRMED" },
    });
    expect(confirmed.statusCode).toBe(200);
    expect(confirmed.json()).toMatchObject({ status: "CONFIRMED" });
    expect(await available("muc", "sample-mint")).toBe(4);
    const cancelled = await app.inject({
      method: "POST",
      url: "/v1/orders",
      headers: { authorization: `Bearer ${owner}`, "idempotency-key": "55555555-5555-4555-8555-555555555555" },
      payload: { cityId: "muc", fulfillment: "pickup", lines: [{ variantId: "sample-mint", qty: 1 }] },
    });
    expect(cancelled.statusCode).toBe(200);
    const number = cancelled.json<{ number: string }>().number.slice(1);
    const cancel = await app.inject({
      method: "POST",
      url: `/v1/orders/${number}/cancel`,
      headers: { authorization: `Bearer ${owner}` },
    });
    expect(cancel.json()).toMatchObject({ status: "CANCELLED" });
    expect(await available("muc", "sample-mint")).toBe(4);
    const payments = await app.inject({ method: "POST", url: "/v1/payments", payload: {} });
    expect(payments.statusCode).toBe(404);
  });

  it("consumes reserved stock only when the order is completed", async () => {
    const owner = await login(616161);
    const courier = await login(717171);
    const created = await app.inject({
      method: "POST",
      url: "/v1/orders",
      headers: { authorization: `Bearer ${owner}`, "idempotency-key": "66666666-6666-4666-8666-666666666666" },
      payload: { cityId: "ham", fulfillment: "pickup", lines: [{ variantId: "sample-mint", qty: 2 }] },
    });
    expect(created.statusCode).toBe(200);
    expect(await available("ham", "sample-mint")).toBe(0);
    expect(await available("muc", "sample-mint")).toBe(5);
    const opened = openDatabase(url);
    try {
      await setTelegramRole(opened.db, "717171", "courier");
      await setTelegramRole(opened.db, "616161", "city_manager");
      await assignStaffCity(opened.db, "717171", "ham");
      await assignStaffCity(opened.db, "616161", "ham");
    } finally {
      await opened.queryClient.end();
    }
    const ready = await app.inject({
      method: "POST",
      url: "/v1/orders/1001/transition",
      headers: { authorization: `Bearer ${owner}` },
      payload: { status: "READY" },
    });
    expect(ready.statusCode).toBe(403);
    const confirmed = await app.inject({
      method: "POST",
      url: "/v1/orders/1001/transition",
      headers: { authorization: `Bearer ${owner}` },
      payload: { status: "CONFIRMED" },
    });
    expect(confirmed.statusCode).toBe(200);
    const prepared = await app.inject({
      method: "POST",
      url: "/v1/orders/1001/transition",
      headers: { authorization: `Bearer ${owner}` },
      payload: { status: "READY" },
    });
    expect(prepared.statusCode).toBe(200);
    const completed = await app.inject({
      method: "POST",
      url: "/v1/orders/1001/transition",
      headers: { authorization: `Bearer ${courier}` },
      payload: { status: "COMPLETED" },
    });
    expect(completed.json()).toMatchObject({ status: "COMPLETED" });
    const stock = openDatabase(url);
    try {
      expect(await offerStock(stock.db, "ham", "sample-mint")).toEqual({ onHand: 0, reserved: 0 });
      expect(await offerStock(stock.db, "muc", "sample-mint")).toEqual({ onHand: 5, reserved: 0 });
    } finally {
      await stock.queryClient.end();
    }
  });

  it("refuses a manager outside the assigned city and leaves stock", async () => {
    const owner = await login(818181);
    const manager = await login(919191);
    const created = await app.inject({
      method: "POST",
      url: "/v1/orders",
      headers: { authorization: `Bearer ${owner}`, "idempotency-key": "88888888-8888-4888-8888-888888888888" },
      payload: { cityId: "muc", fulfillment: "pickup", lines: [{ variantId: "sample-mint", qty: 1 }] },
    });
    expect(created.statusCode).toBe(200);
    const opened = openDatabase(url);
    try {
      await setTelegramRole(opened.db, "919191", "city_manager");
      await assignStaffCity(opened.db, "919191", "ham");
    } finally {
      await opened.queryClient.end();
    }
    const denied = await app.inject({
      method: "POST",
      url: "/v1/orders/1001/transition",
      headers: { authorization: `Bearer ${manager}` },
      payload: { status: "CONFIRMED" },
    });
    expect(denied.statusCode).toBe(403);
    expect(await available("muc", "sample-mint")).toBe(4);
  });

  it("keeps the order when notification delivery fails", async () => {
    const owner = await login(303030);
    const created = await app.inject({
      method: "POST",
      url: "/v1/orders",
      headers: { authorization: `Bearer ${owner}`, "idempotency-key": "30303030-3030-4030-8030-303030303030" },
      payload: { cityId: "muc", fulfillment: "pickup", lines: [{ variantId: "sample-mint", qty: 1 }] },
    });
    expect(created.statusCode).toBe(200);
    const opened = openDatabase(url);
    try {
      expect(await outboxRows(opened.db, "303030")).toEqual([{ status: "pending", attempts: 0, lastError: null }]);
      const failed = await deliverOutbox(opened.db, async () => {
        throw new Error("send failed");
      }, new Date());
      expect(failed).toEqual({ sent: 0, failed: 1 });
      expect(await outboxRows(opened.db, "303030")).toEqual([{ status: "pending", attempts: 1, lastError: "send failed" }]);
      const order = await app.inject({
        method: "GET",
        url: "/v1/orders/1001",
        headers: { authorization: `Bearer ${owner}` },
      });
      expect(order.json()).toMatchObject({ status: "CREATED" });
      const sent = await deliverOutbox(opened.db, async () => undefined, new Date());
      expect(sent).toEqual({ sent: 1, failed: 0 });
      expect(await outboxRows(opened.db, "303030")).toMatchObject([{ status: "sent", attempts: 2 }]);
      const still = await app.inject({
        method: "GET",
        url: "/v1/orders/1001",
        headers: { authorization: `Bearer ${owner}` },
      });
      expect(still.json()).toMatchObject({ status: "CREATED" });
    } finally {
      await opened.queryClient.end();
    }
  });

  it("does not change an order from a courier chat without the city", async () => {
    const owner = await login(404040);
    const courier = await login(505050);
    await app.inject({
      method: "POST",
      url: "/v1/orders",
      headers: { authorization: `Bearer ${owner}`, "idempotency-key": "40404040-4040-4040-8040-404040404040" },
      payload: { cityId: "fra", fulfillment: "pickup", lines: [{ variantId: "sample-berry", qty: 1 }] },
    });
    const opened = openDatabase(url);
    try {
      await setTelegramRole(opened.db, "505050", "courier");
      const customer = await handleUpdate(
        opened.db,
        {
          chatId: "404040",
          telegramId: "404040",
          languageCode: "de",
          firstName: "Ada",
          lastName: null,
          username: "ada",
          text: "/courier",
          callbackData: null,
        },
        new Date(),
        null,
      );
      expect(customer.text).toContain("Kein Zugriff");
      const outsider = await handleUpdate(
        opened.db,
        {
          chatId: "505050",
          telegramId: "505050",
          languageCode: "de",
          firstName: "Ada",
          lastName: null,
          username: "ada",
          text: null,
          callbackData: "complete:1001",
        },
        new Date(),
        null,
      );
      expect(outsider.text).toContain("nicht geändert");
      expect(await offerStock(opened.db, "fra", "sample-berry")).toEqual({ onHand: 1, reserved: 1 });
      await assignStaffCity(opened.db, "505050", "fra");
      const listed = await handleUpdate(
        opened.db,
        {
          chatId: "505050",
          telegramId: "505050",
          languageCode: "de",
          firstName: "Ada",
          lastName: null,
          username: "ada",
          text: "/courier",
          callbackData: null,
        },
        new Date(),
        null,
      );
      expect(listed.text).toContain("keine Bestellungen");
      expect(listed.buttons).toEqual([]);
      expect(await offerStock(opened.db, "fra", "sample-berry")).toEqual({ onHand: 1, reserved: 1 });
    } finally {
      await opened.queryClient.end();
    }
    expect(courier).toBeTruthy();
  });

  it("limits admin stock and staff assignment to the right roles", async () => {
    const owner = await login(606060);
    const admin = await login(707070);
    const created = await app.inject({
      method: "POST",
      url: "/v1/orders",
      headers: { authorization: `Bearer ${owner}`, "idempotency-key": "60606060-6060-4060-8060-606060606060" },
      payload: { cityId: "muc", fulfillment: "pickup", lines: [{ variantId: "sample-mint", qty: 2 }] },
    });
    expect(created.statusCode).toBe(200);
    const cities = await app.inject({ method: "GET", url: "/v1/cities" });
    expect(cities.json()).toMatchObject({
      cities: expect.arrayContaining([
        expect.objectContaining({ id: "muc", fulfillment: "pickup", place: null, hours: null }),
      ]),
    });
    const customerStock = await app.inject({
      method: "GET",
      url: "/v1/admin/stock?city=muc",
      headers: { authorization: `Bearer ${owner}` },
    });
    expect(customerStock.statusCode).toBe(403);
    const opened = openDatabase(url);
    try {
      await setTelegramRole(opened.db, "707070", "admin");
    } finally {
      await opened.queryClient.end();
    }
    const tooLow = await app.inject({
      method: "POST",
      url: "/v1/admin/stock",
      headers: { authorization: `Bearer ${admin}` },
      payload: { cityId: "muc", variantId: "sample-mint", onHand: 1 },
    });
    expect(tooLow.statusCode).toBe(409);
    expect(await available("muc", "sample-mint")).toBe(3);
    const raised = await app.inject({
      method: "POST",
      url: "/v1/admin/stock",
      headers: { authorization: `Bearer ${admin}` },
      payload: { cityId: "muc", variantId: "sample-mint", onHand: 8 },
    });
    expect(raised.json()).toMatchObject({ onHand: 8, reserved: 2, available: 6 });
    const staffDenied = await app.inject({
      method: "POST",
      url: "/v1/admin/staff",
      headers: { authorization: `Bearer ${admin}` },
      payload: { telegramId: "808080", role: "courier", cityIds: ["ham"] },
    });
    expect(staffDenied.statusCode).toBe(403);
    const promoted = openDatabase(url);
    try {
      await setTelegramRole(promoted.db, "707070", "superadmin");
    } finally {
      await promoted.queryClient.end();
    }
    const assigned = await app.inject({
      method: "POST",
      url: "/v1/admin/staff",
      headers: { authorization: `Bearer ${admin}` },
      payload: { telegramId: "808080", role: "courier", cityIds: ["ham"] },
    });
    expect(assigned.json()).toMatchObject({ telegramId: "808080", role: "courier", cityIds: ["ham"] });
    const audit = await app.inject({
      method: "GET",
      url: "/v1/admin/audit?city=muc",
      headers: { authorization: `Bearer ${admin}` },
    });
    expect(audit.statusCode).toBe(200);
    expect(audit.json<{ entries: Array<{ action: string }> }>().entries.some((entry) => entry.action === "stock_set")).toBe(true);
  });
});
