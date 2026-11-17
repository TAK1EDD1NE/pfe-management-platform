import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import type { Sql } from "postgres";

export const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle");

export async function migrationFiles(): Promise<string[]> {
  try {
    const entries = await readdir(MIGRATIONS_DIR);
    return entries.filter((file) => file.endsWith(".sql")).sort();
  } catch {
    return [];
  }
}

function statements(sqlText: string): string[] {
  return sqlText
    .split("--> statement-breakpoint")
    .map((statement) => statement.trim())
    .filter(Boolean);
}

/** Applies pending migrations to an embedded PGlite instance. */
export async function applyMigrationsToPglite(pglite: PGlite): Promise<void> {
  await pglite.exec(
    `create table if not exists __migrations (name text primary key, applied_at timestamptz not null default now())`,
  );
  const applied = await pglite.query<{ name: string }>(
    `select name from __migrations`,
  );
  const done = new Set(applied.rows.map((row) => row.name));

  for (const file of await migrationFiles()) {
    if (done.has(file)) continue;
    const sqlText = await readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    for (const statement of statements(sqlText)) {
      await pglite.exec(statement);
    }
    await pglite.query(`insert into __migrations (name) values ($1)`, [file]);
  }
}

/** Applies pending migrations to a managed Postgres (operator step). */
export async function applyMigrationsToPostgres(client: Sql): Promise<void> {
  await client.unsafe(
    `create table if not exists __migrations (name text primary key, applied_at timestamptz not null default now())`,
  );
  const rows = await client.unsafe<{ name: string }[]>(
    `select name from __migrations`,
  );
  const done = new Set(rows.map((row) => row.name));

  for (const file of await migrationFiles()) {
    if (done.has(file)) continue;
    const sqlText = await readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await client.begin(async (tx) => {
      for (const statement of statements(sqlText)) {
        await tx.unsafe(statement);
      }
      await tx.unsafe(`insert into __migrations (name) values ($1)`, [file]);
    });
  }
}
