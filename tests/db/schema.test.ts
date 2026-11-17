import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { createInMemoryDb } from "@/lib/db";
import { roleEnum, subjectStatusEnum, users } from "@/lib/db/schema";

const created: Array<{ pglite: { close: () => Promise<void> } }> = [];

afterAll(async () => {
  await Promise.all(created.map((entry) => entry.pglite.close()));
});

describe("database schema", () => {
  it("creates every table required by the functional spec", async () => {
    const { db, pglite } = await createInMemoryDb();
    created.push({ pglite });

    const result = await db.execute<{ table_name: string }>(sql`
      select table_name from information_schema.tables
      where table_schema = 'public'
    `);
    const tables = new Set(
      (result as unknown as { rows: { table_name: string }[] }).rows.map(
        (row) => row.table_name,
      ),
    );

    for (const expected of [
      "users",
      "student_profiles",
      "teacher_profiles",
      "formations",
      "specialities",
      "groups",
      "subjects",
      "applications",
      "assignments",
      "documents",
      "rooms",
      "defenses",
      "jury_members",
      "defense_reports",
      "notifications",
      "audit_logs",
    ]) {
      expect(tables.has(expected), `missing table ${expected}`).toBe(true);
    }
  });

  it("enforces unique emails", async () => {
    const { db, pglite } = await createInMemoryDb();
    created.push({ pglite });

    const row = {
      email: "doublon@estin.dz",
      passwordHash: "x",
      role: "ADMIN" as const,
      firstName: "A",
      lastName: "B",
    };
    await db.insert(users).values(row);
    await expect(db.insert(users).values(row)).rejects.toThrow();
  });

  it("exposes the enum values from the specification", () => {
    expect(subjectStatusEnum.enumValues).toEqual([
      "DRAFT",
      "SUBMITTED",
      "UNDER_REVIEW",
      "CHANGES_REQUESTED",
      "APPROVED",
      "REFUSED",
      "CLOSED",
    ]);
    expect(roleEnum.enumValues).toEqual(["ADMIN", "TEACHER", "STUDENT"]);
  });
});
