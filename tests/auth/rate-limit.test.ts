import { afterAll, describe, expect, it } from "vitest";
import { createInMemoryDb } from "@/lib/db";
import {
  LOGIN_LIMIT,
  consumeRateLimit,
  resetRateLimit,
} from "@/lib/auth/rate-limit";

const created: Array<{ pglite: { close: () => Promise<void> } }> = [];

afterAll(async () => {
  await Promise.all(created.map((entry) => entry.pglite.close()));
});

describe("login rate limit", () => {
  it("allows the limit then blocks with a retry delay", async () => {
    const { db, pglite } = await createInMemoryDb();
    created.push({ pglite });
    const start = new Date("2026-11-14T10:00:00Z");

    for (let i = 0; i < LOGIN_LIMIT; i += 1) {
      const result = await consumeRateLimit(db, "login:a@estin.dz", 3, 900, start);
      if (i < 3) expect(result.allowed).toBe(true);
    }

    const blocked = await consumeRateLimit(
      db,
      "login:a@estin.dz",
      3,
      900,
      new Date(start.getTime() + 60_000),
    );
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("resets after a successful login", async () => {
    const { db, pglite } = await createInMemoryDb();
    created.push({ pglite });

    await consumeRateLimit(db, "login:b@estin.dz", 1, 900);
    expect((await consumeRateLimit(db, "login:b@estin.dz", 1, 900)).allowed).toBe(false);
    await resetRateLimit(db, "login:b@estin.dz");
    expect((await consumeRateLimit(db, "login:b@estin.dz", 1, 900)).allowed).toBe(true);
  });

  it("opens a new window once the old one expires", async () => {
    const { db, pglite } = await createInMemoryDb();
    created.push({ pglite });
    const start = new Date("2026-11-14T10:00:00Z");

    await consumeRateLimit(db, "login:c@estin.dz", 1, 900, start);
    expect(
      (await consumeRateLimit(db, "login:c@estin.dz", 1, 900, start)).allowed,
    ).toBe(false);

    const later = new Date(start.getTime() + 901_000);
    expect(
      (await consumeRateLimit(db, "login:c@estin.dz", 1, 900, later)).allowed,
    ).toBe(true);
  });
});
