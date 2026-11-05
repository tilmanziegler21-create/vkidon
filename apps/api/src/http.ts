import cors from "@fastify/cors";
import { isCityId } from "@vkidon/domain";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import { z } from "zod";
import { openSession } from "./auth/session";
import { verifyTelegramInitData } from "./auth/telegram";
import { assignStaff, listAudit, listStaff, listStock, setOnHand } from "./admin/service";
import { catalogForCity, catalogItem } from "./catalog/service";
import { listCitySettings } from "./cities";
import { openDatabase, type Database } from "./db/client";
import { ApiError } from "./errors";
import {
  actorFromSession,
  cancelOrder,
  createOrder,
  expireDueOrders,
  getOrder,
  listCityOrders,
  listOrders,
  transitionOrder,
  type Actor,
} from "./orders/service";
import { isOrderStatus, isRole } from "./orders/machine";
import { visibleCityIds } from "./staff";

export type AppOptions = {
  databaseUrl: string;
  botToken: string;
  corsOrigin: string;
  sessionTtlSeconds: number;
  initDataMaxAgeSeconds: number;
  orderTtlSeconds: number | null;
  logger?: boolean;
  sweep?: boolean;
};

const authBody = z.object({ initData: z.string().min(1) });
const orderBody = z.object({
  cityId: z.string(),
  fulfillment: z.literal("pickup"),
  lines: z
    .array(
      z.object({
        variantId: z.string().min(1).max(64),
        qty: z.number().int().positive().max(99),
      }),
    )
    .min(1)
    .max(20),
});
const transitionBody = z.object({ status: z.string() });

function cityFrom(value: unknown): string {
  if (!isCityId(value)) throw new ApiError(400, "invalid");
  return value;
}

async function requireActor(db: Database, request: FastifyRequest, now: Date): Promise<Actor> {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new ApiError(401, "unauthorized");
  const actor = await actorFromSession(db, header.slice("Bearer ".length), now);
  if (!actor) throw new ApiError(401, "unauthorized");
  return actor;
}

function requireStaffRole(actor: Actor): void {
  if (actor.role !== "admin" && actor.role !== "superadmin") throw new ApiError(403, "forbidden");
}

function sendError(reply: FastifyReply, error: unknown) {
  if (error instanceof ApiError) return reply.status(error.status).send({ error: error.code });
  return reply.status(500).send({ error: "internal" });
}

export async function buildApp(options: AppOptions) {
  const { db, queryClient } = openDatabase(options.databaseUrl);
  const app = Fastify({
    logger: options.logger
      ? { level: "info", redact: ["req.headers.authorization", "req.body.initData"] }
      : false,
  });
  const origin = options.corsOrigin
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  await app.register(cors, { origin });
  app.addHook("onClose", async () => {
    await queryClient.end();
  });
  app.setErrorHandler((error, request, reply) => {
    if (options.logger) request.log.error(error);
    return sendError(reply, error);
  });

  if (options.sweep) {
    const timer = setInterval(() => {
      void expireDueOrders(db, new Date()).catch((error: unknown) => {
        app.log.error(error);
      });
    }, 60_000);
    timer.unref?.();
    app.addHook("onClose", async () => {
      clearInterval(timer);
    });
  }

  app.get("/health", async () => ({ ok: true }));

  app.post("/v1/auth/telegram", async (request) => {
    if (!options.botToken) throw new ApiError(503, "auth_not_configured");
    const body = authBody.safeParse(request.body);
    if (!body.success) throw new ApiError(400, "invalid");
    const now = new Date();
    const profile = verifyTelegramInitData(
      body.data.initData,
      options.botToken,
      Math.floor(now.getTime() / 1000),
      options.initDataMaxAgeSeconds,
    );
    if (!profile) throw new ApiError(401, "unauthorized");
    return openSession(db, profile, now, options.sessionTtlSeconds);
  });

  app.get("/v1/catalog", async (request) => {
    const query = z.object({ city: z.string() }).safeParse(request.query);
    if (!query.success) throw new ApiError(400, "invalid");
    return catalogForCity(db, cityFrom(query.data.city));
  });

  app.get("/v1/catalog/:variantId", async (request) => {
    const params = z.object({ variantId: z.string() }).safeParse(request.params);
    const query = z.object({ city: z.string() }).safeParse(request.query);
    if (!params.success || !query.success) throw new ApiError(400, "invalid");
    const item = await catalogItem(db, cityFrom(query.data.city), params.data.variantId);
    if (!item) throw new ApiError(404, "not_found");
    return item;
  });

  app.post("/v1/orders", async (request) => {
    const body = orderBody.safeParse(request.body);
    if (!body.success) throw new ApiError(400, "invalid");
    const key = request.headers["idempotency-key"];
    if (typeof key !== "string" || !z.string().uuid().safeParse(key).success) throw new ApiError(400, "invalid");
    const now = new Date();
    const actor = await requireActor(db, request, now);
    const expiresAt =
      options.orderTtlSeconds === null ? null : new Date(now.getTime() + options.orderTtlSeconds * 1000);
    return createOrder(
      db,
      actor,
      { cityId: cityFrom(body.data.cityId), fulfillment: body.data.fulfillment, lines: body.data.lines },
      key,
      now,
      expiresAt,
    );
  });

  app.get("/v1/orders", async (request) => {
    const actor = await requireActor(db, request, new Date());
    return { orders: await listOrders(db, actor.id) };
  });

  app.get("/v1/orders/:number", async (request) => {
    const params = z.object({ number: z.string() }).safeParse(request.params);
    if (!params.success) throw new ApiError(400, "invalid");
    const actor = await requireActor(db, request, new Date());
    return getOrder(db, actor.id, params.data.number);
  });

  app.post("/v1/orders/:number/cancel", async (request) => {
    const params = z.object({ number: z.string() }).safeParse(request.params);
    if (!params.success) throw new ApiError(400, "invalid");
    const now = new Date();
    const actor = await requireActor(db, request, now);
    return cancelOrder(db, actor, params.data.number, now);
  });

  app.post("/v1/orders/:number/transition", async (request) => {
    const params = z.object({ number: z.string() }).safeParse(request.params);
    const body = transitionBody.safeParse(request.body);
    if (!params.success || !body.success || !isOrderStatus(body.data.status)) throw new ApiError(400, "invalid");
    const now = new Date();
    const actor = await requireActor(db, request, now);
    return transitionOrder(db, actor, params.data.number, body.data.status, now);
  });

  app.get("/v1/cities", async () => ({ cities: await listCitySettings(db) }));

  app.get("/v1/me", async (request) => {
    const actor = await requireActor(db, request, new Date());
    return { role: actor.role, cityIds: await visibleCityIds(db, actor) };
  });

  app.get("/v1/admin/orders", async (request) => {
    const query = z.object({ city: z.string() }).safeParse(request.query);
    if (!query.success) throw new ApiError(400, "invalid");
    const actor = await requireActor(db, request, new Date());
    requireStaffRole(actor);
    return { orders: await listCityOrders(db, cityFrom(query.data.city)) };
  });

  app.get("/v1/admin/stock", async (request) => {
    const query = z.object({ city: z.string() }).safeParse(request.query);
    if (!query.success) throw new ApiError(400, "invalid");
    const actor = await requireActor(db, request, new Date());
    requireStaffRole(actor);
    return { items: await listStock(db, cityFrom(query.data.city)) };
  });

  app.post("/v1/admin/stock", async (request) => {
    const body = z
      .object({ cityId: z.string(), variantId: z.string().min(1).max(64), onHand: z.number().int() })
      .safeParse(request.body);
    if (!body.success) throw new ApiError(400, "invalid");
    const now = new Date();
    const actor = await requireActor(db, request, now);
    requireStaffRole(actor);
    return setOnHand(db, actor, cityFrom(body.data.cityId), body.data.variantId, body.data.onHand, now);
  });

  app.get("/v1/admin/audit", async (request) => {
    const query = z.object({ city: z.string().optional() }).safeParse(request.query);
    if (!query.success) throw new ApiError(400, "invalid");
    const actor = await requireActor(db, request, new Date());
    requireStaffRole(actor);
    const city = query.data.city === undefined ? null : cityFrom(query.data.city);
    return { entries: await listAudit(db, city) };
  });

  app.get("/v1/admin/staff", async (request) => {
    const actor = await requireActor(db, request, new Date());
    requireStaffRole(actor);
    return { staff: await listStaff(db) };
  });

  app.post("/v1/admin/staff", async (request) => {
    const body = z
      .object({
        telegramId: z.string(),
        role: z.string(),
        cityIds: z.array(z.string()).max(20),
      })
      .safeParse(request.body);
    if (!body.success || !isRole(body.data.role)) throw new ApiError(400, "invalid");
    const now = new Date();
    const actor = await requireActor(db, request, now);
    return assignStaff(db, actor, { telegramId: body.data.telegramId, role: body.data.role, cityIds: body.data.cityIds }, now);
  });

  return app;
}
