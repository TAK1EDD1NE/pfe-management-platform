import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createInMemoryDb } from "@/lib/db";
import {
  applications,
  assignments,
  auditLogs,
  formations,
  groups,
  notifications,
  specialities,
  studentProfiles,
  subjects,
  teacherProfiles,
  users,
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

const created: Array<{ pglite: { close: () => Promise<void> } }> = [];

afterAll(async () => {
  await Promise.all(created.map((entry) => entry.pglite.close()));
});

const YEAR = "2026-2027";

function sessionOf(user: {
  id: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  firstName: string;
  lastName: string;
  email: string;
}): SessionUser {
  return {
    userId: user.id,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
  };
}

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

  const [formation] = await db
    .insert(formations)
    .values({ code: "SI", name: "Systèmes d'information" })
    .returning();
  const [speciality] = await db
    .insert(specialities)
    .values({ formationId: formation.id, code: "SI", name: "Systèmes d'information" })
    .returning();
  const [group] = await db
    .insert(groups)
    .values({ specialityId: speciality.id, name: "SI-1" })
    .returning();

  const [admin] = await db
    .insert(users)
    .values({
      email: "admin@estin.dz",
      passwordHash: "x",
      role: "ADMIN",
      firstName: "Amina",
      lastName: "Cherif",
    })
    .returning();
  const [teacher] = await db
    .insert(users)
    .values({
      email: "prof@estin.dz",
      passwordHash: "x",
      role: "TEACHER",
      firstName: "Karim",
      lastName: "Benali",
    })
    .returning();
  const [otherTeacher] = await db
    .insert(users)
    .values({
      email: "autre@estin.dz",
      passwordHash: "x",
      role: "TEACHER",
      firstName: "Nadia",
      lastName: "Haddad",
    })
    .returning();
  await db.insert(teacherProfiles).values([
    { userId: teacher.id, department: "Informatique" },
    { userId: otherTeacher.id, department: "Informatique" },
  ]);

  const students = [];
  for (const [index, name] of ["Amine Mansouri", "Sara Bourenane"].entries()) {
    const [firstName, lastName] = name.split(" ");
    const [row] = await db
      .insert(users)
      .values({
        email: `etu${index}@estin.dz`,
        passwordHash: "x",
        role: "STUDENT",
        firstName,
        lastName,
      })
      .returning();
    await db.insert(studentProfiles).values({
      userId: row.id,
      studentNumber: `2026000${index + 1}`,
      formationId: formation.id,
      specialityId: speciality.id,
      groupId: group.id,
      academicYear: YEAR,
    });
    students.push(row);
  }

  async function addSubject(title: string, capacity = 2) {
    const [row] = await db
      .insert(subjects)
      .values({
        teacherId: teacher.id,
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
    admin: sessionOf(admin),
    teacher: sessionOf(teacher),
    otherTeacher: sessionOf(otherTeacher),
    student: sessionOf(students[0]),
    otherStudent: sessionOf(students[1]),
    formation,
    speciality,
    group,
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
    const { db, student, otherStudent, teacher, subjectA, formation } =
      await fixture();
    const { id } = await applyToSubject(db, student, { subjectId: subjectA.id });
    await decideApplication(db, teacher, {
      applicationId: id,
      decision: "ACCEPTED",
    });

    const all = await listAssignments(db, {});
    expect(all).toHaveLength(1);
    expect(all[0].studentLastName).toBe("Mansouri");

    const byFormation = await listAssignments(db, { formationId: formation.id });
    expect(byFormation).toHaveLength(1);

    const byOther = await listAssignments(db, { q: "Bourenane" });
    expect(byOther).toHaveLength(0);

    const unassigned = await listUnassignedStudents(db);
    expect(unassigned).toHaveLength(1);
    expect(unassigned[0].userId).toBe(otherStudent.userId);
  });
});
