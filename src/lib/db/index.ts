import path from "node:path";
import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { applyMigrationsToPglite } from "./migrate";

export type Database = PostgresJsDatabase<typeof schema>;

type GlobalDb = {
  __pfeDb?: Database;
  __pfeDbPromise?: Promise<Database>;
  __pfePglite?: PGlite;
  __pfeClient?: ReturnType<typeof postgres>;
};

const globalDb = globalThis as unknown as GlobalDb;

/**
 * One access point for the whole app. `DATABASE_URL` selects the managed
 * Postgres (Neon/Vercel); otherwise an embedded PGlite database is used for
 * local development, tests and CI.
 */
export async function getDb(): Promise<Database> {
  if (globalDb.__pfeDb) return globalDb.__pfeDb;
  if (!globalDb.__pfeDbPromise) {
    globalDb.__pfeDbPromise = initDb().then((db) => {
      globalDb.__pfeDb = db;
      return db;
    });
  }
  return globalDb.__pfeDbPromise;
}

async function initDb(): Promise<Database> {
  const url = process.env.DATABASE_URL?.trim();

  if (url) {
    const ssl = /sslmode=(require|verify-ca|verify-full)/.test(url);
    const client = postgres(url, {
      max: Number(process.env.DATABASE_POOL_MAX ?? 3),
      ssl: ssl ? { rejectUnauthorized: false } : undefined,
      prepare: false,
    });
    globalDb.__pfeClient = client;
    return drizzlePostgres(client, { schema }) as unknown as Database;
  }

  const dataDir = process.env.PGLITE_DIR
    ? path.resolve(process.env.PGLITE_DIR)
    : path.join(process.cwd(), ".data", "pg");
  mkdirSync(dataDir, { recursive: true });
  const pglite = new PGlite(dataDir);
  globalDb.__pfePglite = pglite;
  await pglite.waitReady;
  await applyMigrationsToPglite(pglite);
  return drizzlePglite(pglite, { schema }) as unknown as Database;
}

/** Test helper: an isolated in-memory database with all migrations applied. */
export async function createInMemoryDb(): Promise<{
  db: Database;
  pglite: PGlite;
}> {
  const pglite = new PGlite();
  await pglite.waitReady;
  await applyMigrationsToPglite(pglite);
  const db = drizzlePglite(pglite, { schema }) as unknown as Database;
  return { db, pglite };
}

/** Scripts only: release the connection so the process can exit cleanly. */
export async function closeDb(): Promise<void> {
  if (globalDb.__pfePglite) {
    await globalDb.__pfePglite.close();
    globalDb.__pfePglite = undefined;
  }
  if (globalDb.__pfeClient) {
    await globalDb.__pfeClient.end({ timeout: 5 });
    globalDb.__pfeClient = undefined;
  }
  globalDb.__pfeDb = undefined;
  globalDb.__pfeDbPromise = undefined;
}
