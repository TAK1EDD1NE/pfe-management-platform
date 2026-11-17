import "dotenv/config";
import postgres from "postgres";
import { applyMigrationsToPostgres } from "../src/lib/db/migrate";

async function main() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.log(
      "DATABASE_URL absent : la base PGlite locale est migrée automatiquement au démarrage.",
    );
    return;
  }

  const ssl = /sslmode=(require|verify-ca|verify-full)/.test(url);
  const client = postgres(url, {
    max: 1,
    ssl: ssl ? { rejectUnauthorized: false } : undefined,
    prepare: false,
  });

  try {
    await applyMigrationsToPostgres(client);
    console.log("Migrations appliquées.");
  } finally {
    await client.end({ timeout: 5 });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
