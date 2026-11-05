import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { schema } from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

export function openDatabase(url: string): { db: Database; queryClient: postgres.Sql } {
  const queryClient = postgres(url, { max: 10 });
  const db = drizzle(queryClient, { schema });
  return { db, queryClient };
}
