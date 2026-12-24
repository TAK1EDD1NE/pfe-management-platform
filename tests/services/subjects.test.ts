import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { createInMemoryDb } from "@/lib/db";
import { auditLogs, notifications, subjects } from "@/lib/db/schema";
import type { SessionUser } from "@/lib/auth/guards";
import {
  createSubject,
  listSubjects,
  reviewSubject,
  submitSubject,
  updateSubject,
} from "@/lib/services/subjects";
import { ADMIN_RECIPIENT } from "@/lib/notifications";
import type { SubjectInput } from "@/lib/validation/subject";
import { installCoreDataMock } from "../helpers/core-data";

beforeAll(() => {
  installCoreDataMock();
});

const created: Array<{ pglite: { close: () => Promise<void> } }> = [];

afterAll(async () => {
  await Promise.all(created.map((entry) => entry.pglite.close()));
});

const YEAR = "2026-2027";

const ADMIN: SessionUser = {
  userId: "adm-0001",
  role: "ADMIN",
  firstName: "Administration",
  lastName: "",
  email: "adm-0001@estin.dz",
};
const TEACHER: SessionUser = {
  userId: "ens-0010",
  role: "TEACHER",
  firstName: "Meriem",
  lastName: "Lounis",
  email: "meriem.lounis@estin.test",
};
const OTHER_TEACHER: SessionUser = {
  userId: "ens-0015",
  role: "TEACHER",
  firstName: "Yacine",
  lastName: "Brahimi",
  email: "yacine.brahimi@estin.test",
};

async function fixture() {
  const { db, pglite } = await createInMemoryDb();
  created.push({ pglite });
  return {
    db,
    admin: ADMIN,
    teacher: TEACHER,
    other: OTHER_TEACHER,
  };
}

const input: SubjectInput = {
  title: "Plateforme de gestion des PFE",
  description: "Conception et développement d'une plateforme web de gestion des PFE.",
  problem: "La gestion des PFE est aujourd'hui entièrement manuelle.",
  objectives: "Centraliser, tracer et automatiser le processus de bout en bout.",
  technologies: "Next.js, PostgreSQL, Drizzle",
  skills: "TypeScript, SQL, Git",
  conditions: "",
  capacity: 2,
};

function subjectRow(teacherId: string, overrides: Record<string, unknown> = {}) {
  return {
    teacherId,
    title: input.title,
    description: input.description,
    problem: input.problem,
    objectives: input.objectives,
    technologies: input.technologies,
    skills: input.skills,
    capacity: 1,
    academicYear: YEAR,
    status: "APPROVED" as const,
    ...overrides,
  };
}

describe("subject services", () => {
  it("creates a draft and audits the creation", async () => {
    const { db, teacher } = await fixture();

    const { id } = await createSubject(db, teacher, input, YEAR);
    const rows = await db.select().from(subjects).where(eq(subjects.id, id));

    expect(rows[0].status).toBe("DRAFT");
    expect(rows[0].capacity).toBe(2);
    expect(rows[0].conditions).toBeNull();

    const audit = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.entityId, id));
    expect(audit).toHaveLength(1);
    expect(audit[0].action).toBe("SUBJECT_CREATED");
  });

  it("submits a draft, stamps the date and notifies the administration", async () => {
    const { db, teacher } = await fixture();
    const { id } = await createSubject(db, teacher, input, YEAR);

    await submitSubject(db, teacher, id);
    const [row] = await db.select().from(subjects).where(eq(subjects.id, id));

    expect(row.status).toBe("SUBMITTED");
    expect(row.submittedAt).toBeInstanceOf(Date);

    const notes = await db
      .select()
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, ADMIN_RECIPIENT),
          eq(notifications.type, "SUBJECT_SUBMITTED"),
        ),
      );
    expect(notes).toHaveLength(1);
  });

  it("blocks the fourth open topic at submission", async () => {
    const { db, teacher } = await fixture();
    for (let i = 0; i < 3; i += 1) {
      await db
        .insert(subjects)
        .values(subjectRow(teacher.userId, { title: `Sujet ouvert ${i}` }));
    }
    const { id } = await createSubject(db, teacher, input, YEAR);

    await expect(submitSubject(db, teacher, id)).rejects.toThrow(/3 sujets/);
  });

  it("allows resubmitting a topic that is already counted in the quota", async () => {
    const { db, teacher } = await fixture();
    await db.insert(subjects).values(subjectRow(teacher.userId, { title: "A" }));
    await db.insert(subjects).values(subjectRow(teacher.userId, { title: "B" }));
    const [changing] = await db
      .insert(subjects)
      .values(
        subjectRow(teacher.userId, {
          title: "À corriger",
          status: "CHANGES_REQUESTED",
        }),
      )
      .returning();

    await expect(submitSubject(db, teacher, changing.id)).resolves.toBeUndefined();
    const [row] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, changing.id));
    expect(row.status).toBe("SUBMITTED");
  });

  it("approves a submitted topic, publishes it and notifies the teacher", async () => {
    const { db, teacher, admin } = await fixture();
    const { id } = await createSubject(db, teacher, input, YEAR);
    await submitSubject(db, teacher, id);

    await reviewSubject(db, admin, { subjectId: id, decision: "APPROVED" });
    const [row] = await db.select().from(subjects).where(eq(subjects.id, id));

    expect(row.status).toBe("APPROVED");
    expect(row.publishedAt).toBeInstanceOf(Date);
    expect(row.adminComment).toBeNull();

    const notes = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, teacher.userId));
    expect(notes.some((note) => note.type === "SUBJECT_DECIDED")).toBe(true);
  });

  it("refuses without a comment and leaves the status untouched", async () => {
    const { db, teacher, admin } = await fixture();
    const { id } = await createSubject(db, teacher, input, YEAR);
    await submitSubject(db, teacher, id);

    await expect(
      reviewSubject(db, admin, { subjectId: id, decision: "REFUSED", comment: " " }),
    ).rejects.toThrow(/motif/);

    const [row] = await db.select().from(subjects).where(eq(subjects.id, id));
    expect(row.status).toBe("SUBMITTED");
  });

  it("stores the requested changes with the admin comment", async () => {
    const { db, teacher, admin } = await fixture();
    const { id } = await createSubject(db, teacher, input, YEAR);
    await submitSubject(db, teacher, id);

    await reviewSubject(db, admin, {
      subjectId: id,
      decision: "CHANGES_REQUESTED",
      comment: "Précisez les objectifs et le nombre d'étudiants.",
    });

    const [row] = await db.select().from(subjects).where(eq(subjects.id, id));
    expect(row.status).toBe("CHANGES_REQUESTED");
    expect(row.adminComment).toContain("Précisez");
  });

  it("forbids another teacher from editing the topic", async () => {
    const { db, teacher, other } = await fixture();
    const { id } = await createSubject(db, teacher, input, YEAR);

    await expect(updateSubject(db, other, id, input)).rejects.toThrow(
      /plus modifiable/,
    );
  });

  it("locks the topic once it is submitted", async () => {
    const { db, teacher } = await fixture();
    const { id } = await createSubject(db, teacher, input, YEAR);
    await submitSubject(db, teacher, id);

    await expect(updateSubject(db, teacher, id, input)).rejects.toThrow(
      /plus modifiable/,
    );
  });

  it("lists topics by status and free-text search", async () => {
    const { db, teacher } = await fixture();
    await db
      .insert(subjects)
      .values(subjectRow(teacher.userId, { title: "Vision par ordinateur" }));
    await db.insert(subjects).values(
      subjectRow(teacher.userId, {
        title: "Plateforme de gestion",
        status: "DRAFT",
      }),
    );

    const approved = await listSubjects(db, { status: "APPROVED" });
    expect(approved.total).toBe(1);
    expect(approved.items[0].title).toBe("Vision par ordinateur");

    const search = await listSubjects(db, { q: "Vision" });
    expect(search.total).toBe(1);
    expect(search.items[0].status).toBe("APPROVED");

    const byDescription = await listSubjects(db, { q: "manuelle" });
    expect(byDescription.total).toBe(0);
  });
});
