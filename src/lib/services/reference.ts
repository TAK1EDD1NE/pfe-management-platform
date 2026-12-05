import { asc, eq } from "drizzle-orm";
import type { Database } from "@/lib/db";
import {
  formations,
  groups,
  specialities,
  users,
} from "@/lib/db/schema";

export type ReferenceData = {
  formations: Array<{ id: string; code: string; name: string }>;
  specialities: Array<{ id: string; code: string; name: string; formationId: string }>;
  groups: Array<{ id: string; name: string; specialityId: string }>;
  teachers: Array<{ id: string; firstName: string; lastName: string }>;
};

export async function getReferenceData(db: Database): Promise<ReferenceData> {
  const [formationRows, specialityRows, groupRows, teacherRows] =
    await Promise.all([
      db.select().from(formations).orderBy(asc(formations.name)),
      db.select().from(specialities).orderBy(asc(specialities.name)),
      db.select().from(groups).orderBy(asc(groups.name)),
      db
        .select({
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
        })
        .from(users)
        .where(eq(users.role, "TEACHER"))
        .orderBy(asc(users.lastName)),
    ]);

  return {
    formations: formationRows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
    })),
    specialities: specialityRows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      formationId: row.formationId,
    })),
    groups: groupRows.map((row) => ({
      id: row.id,
      name: row.name,
      specialityId: row.specialityId,
    })),
    teachers: teacherRows,
  };
}
