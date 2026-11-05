export type ApiEnv = {
  databaseUrl: string;
  botToken: string;
  port: number;
  corsOrigin: string;
  sessionTtlSeconds: number;
  initDataMaxAgeSeconds: number;
  orderTtlSeconds: number | null;
};

function positiveInteger(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) throw new Error("expected a positive integer");
  return value;
}

export function readEnv(source: NodeJS.ProcessEnv = process.env): ApiEnv {
  const databaseUrl = source.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required");
  return {
    databaseUrl,
    botToken: source.TELEGRAM_BOT_TOKEN ?? "",
    port: positiveInteger(source.API_PORT, 8787),
    corsOrigin: source.CORS_ORIGIN?.trim() || "http://127.0.0.1:5173,http://127.0.0.1:5174",
    sessionTtlSeconds: positiveInteger(source.SESSION_TTL_SECONDS, 60 * 60 * 24 * 7),
    initDataMaxAgeSeconds: positiveInteger(source.INIT_DATA_MAX_AGE_SECONDS, 60 * 60 * 24),
    orderTtlSeconds: source.ORDER_TTL_SECONDS ? positiveInteger(source.ORDER_TTL_SECONDS, 1) : null,
  };
}
