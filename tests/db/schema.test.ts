import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { createInMemoryDb } from "@/lib/db";
import { roleEnum, subjectStatusEnum } from "@/lib/db/schema";

const created: Array<{ pglite: { close: () => Promise<void> } }> = [];

afterAll(async () => {
  await Promise.all(created.map((entry) => entry.pglite.close()));
});

describe("database schema", () => {
  it("creates the module PFE tables and no local reference-data tables", async () => {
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
      "subjects",
      "applications",
      "assignments",
      "documents",
      "defenses",
      "jury_members",
      "defense_reports",
      "notifications",
      "audit_logs",
    ]) {
      expect(tables.has(expected), `missing table ${expected}`).toBe(true);
    }

    // Socle ESTIN (P1/P2) : ces données vivent dans le noyau, pas dans le module PFE.
    for (const forbidden of [
      "users",
      "student_profiles",
      "teacher_profiles",
      "formations",
      "specialities",
      "groups",
      "rooms",
    ]) {
      expect(tables.has(forbidden), `table ${forbidden} must not be stored locally`).toBe(false);
    }
  });

  it("stores person and room references as socle identifiers (text)", async () => {
    const { db, pglite } = await createInMemoryDb();
    created.push({ pglite });

    const result = await db.execute<{
      table_name: string;
      column_name: string;
      data_type: string;
    }>(sql`
      select table_name, column_name, data_type from information_schema.columns
      where table_schema = 'public'
        and column_name in ('teacher_id', 'student_id', 'room_id', 'uploaded_by', 'actor_id')
    `);
    const columns = (result as unknown as {
      rows: { table_name: string; column_name: string; data_type: string }[];
    }).rows;
    expect(columns.length).toBeGreaterThan(0);
    for (const column of columns) {
      expect(column.data_type, `${column.table_name}.${column.column_name}`).toBe("text");
    }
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
