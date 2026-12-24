import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createInMemoryDb } from "@/lib/db";
import {
  applications,
  assignments,
  auditLogs,
  notifications,
  subjects,
} from "@/lib/db/schema";
import type { SessionUser } from "@/lib/auth/guards";
import {
  applyToSubject,
  cancelAssignment,
  decideApplication,
  listAssignments,
  listPublishedSubjects,
  listUnassignedStudents,
  withdrawApplication,
} from "@/lib/services/applications";
import { installCoreDataMock } from "../helpers/core-data";

beforeAll(() => {
  installCoreDataMock();
});

const created: Array<{ pglite: { close: () => Promise<void> } }> = [];

afterAll(async () => {
  await Promise.all(created.map((entry) => entry.pglite.close()));
});

const YEAR = "2026-2027";

// Identités du socle ESTIN (P1/P2) : aucun compte n'est stocké par le module PFE.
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
const STUDENT: SessionUser = {
  userId: "etu-0083",
  role: "STUDENT",
  firstName: "Karim",
  lastName: "Ouali",
  email: "karim.ouali@etu.estin.test",
};
const OTHER_STUDENT: SessionUser = {
  userId: "etu-0084",
  role: "STUDENT",
  firstName: "Sofiane",
  lastName: "Taleb",
  email: "sofiane.taleb@etu.estin.test",
};

const subjectPayload = {
  description: "Description détaillée du sujet de démonstration pour les tests.",
  problem: "La problématique à résoudre est décrite ici.",
  objectives: "Les objectifs et résultats attendus sont décrits ici.",
  technologies: "Next.js, PostgreSQL",
  skills: "TypeScript, SQL",
  capacity: 2,
  academicYear: YEAR,
};

async function fixture() {
  const { db, pglite } = await createInMemoryDb();
  created.push({ pglite });

  async function addSubject(title: string, capacity = 2) {
    const [row] = await db
      .insert(subjects)
      .values({
        teacherId: TEACHER.userId,
        title,
        status: "APPROVED",
        publishedAt: new Date(),
        ...subjectPayload,
        capacity,
      })
      .returning();
    return row;
  }

  const subjectA = await addSubject("Sujet A");
  const subjectB = await addSubject("Sujet B");

  return {
    db,
    admin: ADMIN,
    teacher: TEACHER,
    otherTeacher: OTHER_TEACHER,
    student: STUDENT,
    otherStudent: OTHER_STUDENT,
    subjectA,
    subjectB,
    addSubject,
  };
}

describe("application services", () => {
  it("records a pending application with audit and teacher notification", async () => {
    const { db, student, teacher, subjectA } = await fixture();

    const { id } = await applyToSubject(db, student, {
      subjectId: subjectA.id,
      motivation: "Projet motivant.",
    });

    const [application] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, id));
    expect(application.status).toBe("PENDING");
    expect(application.motivation).toBe("Projet motivant.");

    const audit = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.entityId, id));
    expect(audit[0]?.action).toBe("APPLICATION_CREATED");

    const notes = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, teacher.userId));
    expect(notes).toHaveLength(1);
  });

  it("refuses a duplicate pending application", async () => {
    const { db, student, subjectA } = await fixture();
    await applyToSubject(db, student, { subjectId: subjectA.id });
    await expect(
      applyToSubject(db, student, { subjectId: subjectA.id }),
    ).rejects.toThrow(/déjà une candidature/);
  });

  it("refuses a candidate when the subject is full", async () => {
    const { db, teacher, student, otherStudent, addSubject } = await fixture();
    const full = await addSubject("Sujet complet", 1);

    const { id } = await applyToSubject(db, student, { subjectId: full.id });
    await decideApplication(db, teacher, {
      applicationId: id,
      decision: "ACCEPTED",
    });

    await expect(
      applyToSubject(db, otherStudent, { subjectId: full.id }),
    ).rejects.toThrow(/complet/);
  });

  it("accepting an application creates the assignment and closes other applications", async () => {
    const { db, student, teacher, subjectA, subjectB } = await fixture();
    const a = await applyToSubject(db, student, { subjectId: subjectA.id });
    const b = await applyToSubject(db, student, { subjectId: subjectB.id });

    const result = await decideApplication(db, teacher, {
      applicationId: a.id,
      decision: "ACCEPTED",
    });
    expect(result.assignmentId).toBeTruthy();

    const [accepted] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, a.id));
    expect(accepted.status).toBe("ACCEPTED");

    const [refused] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, b.id));
    expect(refused.status).toBe("REFUSED");

    const assignment = await db
      .select()
      .from(assignments)
      .where(eq(assignments.studentId, student.userId));
    expect(assignment).toHaveLength(1);
    expect(assignment[0].status).toBe("ASSIGNED");

    const notes = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, student.userId));
    expect(notes.some((note) => note.title === "Candidature acceptée")).toBe(true);
  });

  it("refusing an application stores the note", async () => {
    const { db, student, teacher, subjectA } = await fixture();
    const { id } = await applyToSubject(db, student, { subjectId: subjectA.id });

    await decideApplication(db, teacher, {
      applicationId: id,
      decision: "REFUSED",
      note: "Profil différent attendu.",
    });

    const [application] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, id));
    expect(application.status).toBe("REFUSED");
    expect(application.decisionNote).toContain("Profil");
  });

  it("forbids a teacher from deciding on another teacher's subject", async () => {
    const { db, student, otherTeacher, subjectA } = await fixture();
    const { id } = await applyToSubject(db, student, { subjectId: subjectA.id });

    await expect(
      decideApplication(db, otherTeacher, {
        applicationId: id,
        decision: "ACCEPTED",
      }),
    ).rejects.toThrow(/ne concerne pas/);
  });

  it("withdraws a pending application only", async () => {
    const { db, student, teacher, subjectA } = await fixture();
    const { id } = await applyToSubject(db, student, { subjectId: subjectA.id });

    await withdrawApplication(db, student, id);
    const [withdrawn] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, id));
    expect(withdrawn.status).toBe("WITHDRAWN");

    await expect(withdrawApplication(db, student, id)).rejects.toThrow(
      /déjà été traitée/,
    );

    const second = await applyToSubject(db, student, { subjectId: subjectA.id });
    await decideApplication(db, teacher, {
      applicationId: second.id,
      decision: "ACCEPTED",
    });
    await expect(withdrawApplication(db, student, second.id)).rejects.toThrow(
      /déjà été traitée/,
    );
  });

  it("cancels an assignment and reopens the application", async () => {
    const { db, admin, student, teacher, subjectA } = await fixture();
    const { id } = await applyToSubject(db, student, { subjectId: subjectA.id });
    const { assignmentId } = await decideApplication(db, teacher, {
      applicationId: id,
      decision: "ACCEPTED",
    });

    await cancelAssignment(db, admin, {
      assignmentId: assignmentId!,
      reason: "Changement de sujet demandé.",
    });

    const [assignment] = await db
      .select()
      .from(assignments)
      .where(eq(assignments.id, assignmentId!));
    expect(assignment.status).toBe("CANCELLED");
    expect(assignment.cancelReason).toContain("Changement");

    const [application] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, id));
    expect(application.status).toBe("WITHDRAWN");
  });

  it("publishes seat counts and the student's application status", async () => {
    const { db, student, teacher, subjectA } = await fixture();
    await applyToSubject(db, student, { subjectId: subjectA.id });

    const published = await listPublishedSubjects(db, student.userId);
    const target = published.find((row) => row.id === subjectA.id);
    expect(target?.capacity).toBe(2);
    expect(target?.usedSeats).toBe(0);
    expect(target?.applicationStatus).toBe("PENDING");
    void teacher;
  });

  it("lists assignments with filters and identifies unassigned students", async () => {
    const { db, student, otherStudent, teacher, subjectA } =
      await fixture();
    const { id } = await applyToSubject(db, student, { subjectId: subjectA.id });
    await decideApplication(db, teacher, {
      applicationId: id,
      decision: "ACCEPTED",
    });

    const all = await listAssignments(db, {});
    expect(all).toHaveLength(1);
    expect(all[0].studentLastName).toBe("Ouali");

    const byDepartment = await listAssignments(db, { departmentId: "dep-0002" });
    expect(byDepartment).toHaveLength(1);

    const byOther = await listAssignments(db, { q: "Taleb" });
    expect(byOther).toHaveLength(0);

    const byCohort = await listAssignments(db, { cohortId: "pro-2026-3cs-ia" });
    expect(byCohort).toHaveLength(1);
    const byOtherDept = await listAssignments(db, { departmentId: "dep-0003" });
    expect(byOtherDept).toHaveLength(0);

    const unassigned = await listUnassignedStudents(db);
    expect(unassigned).toHaveLength(7);
    expect(unassigned.some((row) => row.userId === otherStudent.userId)).toBe(true);
    expect(unassigned.some((row) => row.userId === student.userId)).toBe(false);
  });
});
