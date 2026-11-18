import { afterAll, describe, expect, it } from "vitest";
import { createInMemoryDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { authenticate } from "@/lib/auth/login";

const created: Array<{ pglite: { close: () => Promise<void> } }> = [];

afterAll(async () => {
  await Promise.all(created.map((entry) => entry.pglite.close()));
});

async function seedUser(active = true) {
  const { db, pglite } = await createInMemoryDb();
  created.push({ pglite });
  await db.insert(users).values({
    email: "prof@estin.dz",
    passwordHash: await hashPassword("Prof123!"),
    role: "TEACHER",
    firstName: "Karim",
    lastName: "Benali",
    active,
  });
  return db;
}

describe("authenticate", () => {
  it("returns the session identity for valid credentials", async () => {
    const db = await seedUser();
    const result = await authenticate(db, "PROF@estin.dz ", "Prof123!");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.user.role).toBe("TEACHER");
      expect(result.user.firstName).toBe("Karim");
      expect(result.user.email).toBe("prof@estin.dz");
    }
  });

  it("rejects a wrong password with the generic message", async () => {
    const db = await seedUser();
    const result = await authenticate(db, "prof@estin.dz", "wrong");
    expect(result).toEqual({ ok: false, error: "Email ou mot de passe incorrect." });
  });

  it("rejects an unknown email with the same message", async () => {
    const db = await seedUser();
    const result = await authenticate(db, "ghost@estin.dz", "Prof123!");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("Email ou mot de passe incorrect.");
  });

  it("rejects a deactivated account", async () => {
    const db = await seedUser(false);
    const result = await authenticate(db, "prof@estin.dz", "Prof123!");
    expect(result.ok).toBe(false);
  });
});
