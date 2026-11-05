import { openDatabase } from "./db/client";
import { migrate } from "./db/migrate";
import { seedCatalog } from "./db/seed";
import { readEnv } from "./env";
import { buildApp } from "./http";

const env = readEnv();
await migrate(env.databaseUrl);
const opened = openDatabase(env.databaseUrl);
try {
  await seedCatalog(opened.db);
} finally {
  await opened.queryClient.end();
}
const app = await buildApp({ ...env, logger: true, sweep: true });
await app.listen({ port: env.port, host: "127.0.0.1" });
