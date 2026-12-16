import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createInMemoryDb } from "@/lib/db";
import {
  assignments,
  auditLogs,
  defenseReports,
  defenses,
  documents,
  formations,
  groups,
  notifications,
  rooms,
  specialities,
  studentProfiles,
  subjects,
  teacherProfiles,
  users,
} from "@/lib/db/schema";
import type { SessionUser } from "@/lib/auth/guards";
import {
  eligibleAssignments,
  getDefense,
  uploadDefenseReport,
} from "@/lib/services/defenses";
import { scheduleDefense } from "@/lib/services/defenses";
import { resetStorageCache } from "@/lib/storage";

const created: Array<{ pglite: { close: () => Promise<void> } }> = [];
const uploadRoot = mkdtempSync(path.join(tmpdir(), "pfe-defenses-"));

afterAll(async () => {
  await Promise.all(created.map((entry) => entry.pglite.close()));
  rmSync(uploadRoot, { recursive: true, force: true });
});

beforeEach(() => {
  process.env.UPLOAD_DIR = uploadRoot;
  resetStorageCache();
});

const YEAR = "2026-2027";
const FUTURE = "2030-01-15";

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

  const teacherRows = [];
  for (const [index, name] of [
    "Karim Benali",
    "Nadia Haddad",
    "Yacine Bouzid",
    "Lila Sahraoui",
    "Omar Ferhat",
  ].entries()) {
    const [firstName, lastName] = name.split(" ");
    const [row] = await db
      .insert(users)
      .values({
        email: `prof${index}@estin.dz`,
        passwordHash: "x",
        role: "TEACHER",
        firstName,
        lastName,
      })
      .returning();
    await db
      .insert(teacherProfiles)
      .values({ userId: row.id, department: "Informatique" });
    teacherRows.push(row);
  }
  const [supervisorA, supervisorB, jury1, jury2, jury3] = teacherRows;

  const students = [];
  for (const [index, name] of [
    "Amine Mansouri",
    "Sara Bourenane",
    "Nour Ait Ahmed",
  ].entries()) {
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

  const [room1] = await db
    .insert(rooms)
    .values({ name: "Salle 101", capacity: 30 })
    .returning();
  const [room2] = await db
    .insert(rooms)
    .values({ name: "Salle 102", capacity: 30 })
    .returning();

  async function addSubjectWithDossier(
    supervisorId: string,
    studentId: string,
    title: string,
    complete = true,
  ) {
    const [subject] = await db
      .insert(subjects)
      .values({
        teacherId: supervisorId,
        title,
        description: "Description du sujet de démonstration pour les soutenances.",
        problem: "Problématique du sujet de démonstration.",
        objectives: "Objectifs du sujet de démonstration.",
        technologies: "Next.js",
        skills: "TypeScript",
        capacity: 1,
        academicYear: YEAR,
        status: "APPROVED",
        publishedAt: new Date(),
      })
      .returning();
    const [assignment] = await db
      .insert(assignments)
      .values({
        subjectId: subject.id,
        studentId,
        teacherId: supervisorId,
        status: "VALIDATED",
        validatedAt: new Date(),
      })
      .returning();

    const kinds = complete
      ? (["AUTHORIZATION", "THESIS", "PLAGIARISM"] as const)
      : (["AUTHORIZATION"] as const);
    for (const kind of kinds) {
      await db.insert(documents).values({
        kind,
        subjectId: subject.id,
        studentId,
        uploadedBy: kind === "AUTHORIZATION" ? supervisorId : studentId,
        filename: `${kind}.pdf`,
        mimeType: "application/pdf",
        sizeBytes: 100,
        storageKey: `test/${kind}.pdf`,
        version: 1,
        isLive: true,
      });
    }

    return { subject, assignment };
  }

  const first = await addSubjectWithDossier(
    supervisorA.id,
    students[0].id,
    "Sujet A",
  );
  const second = await addSubjectWithDossier(
    supervisorB.id,
    students[1].id,
    "Sujet B",
  );
  const incomplete = await addSubjectWithDossier(
    supervisorA.id,
    students[2].id,
    "Sujet incomplet",
    false,
  );

  return {
    db,
    rooms: [room1, room2],
    supervisorA: sessionOf(supervisorA),
    supervisorB: sessionOf(supervisorB),
    admin: sessionOf(admin),
    jury1: sessionOf(jury1),
    jury2: sessionOf(jury2),
    jury3: sessionOf(jury3),
    student1: sessionOf(students[0]),
    student2: sessionOf(students[1]),
    first,
    second,
    incomplete,
    juryIds: [jury1.id, jury2.id, jury3.id],
    presidentId: jury1.id,
  };
}

const reportPdf = new TextEncoder().encode("%PDF-1.4\n% rapport\n");

describe("defense services", () => {
  it("lists only assignments with complete dossiers and no defense", async () => {
    const { db, first, second } = await fixture();
    const eligible = await eligibleAssignments(db);
    const ids = eligible.map((row) => row.id);
    expect(ids).toContain(first.assignment.id);
    expect(ids).toContain(second.assignment.id);
    expect(ids).toHaveLength(2);
  });

  it("schedules a defense with three jury members and notifies the parties", async () => {
    const { db, admin, first, rooms, juryIds, presidentId, student1, supervisorA } =
      await fixture();

    const { id } = await scheduleDefense(db, admin, {
      assignmentId: first.assignment.id,
      date: FUTURE,
      startTime: "09:00",
      endTime: "10:00",
      roomId: rooms[0].id,
      juryIds,
      presidentId,
    });

    const defense = await getDefense(db, id);
    expect(defense?.status).toBe("SCHEDULED");
    expect(defense?.jury).toHaveLength(3);
    expect(defense?.jury.filter((member) => member.role === "PRESIDENT")).toHaveLength(1);

    const notes = await db.select().from(notifications);
    expect(notes.some((note) => note.userId === student1.userId)).toBe(true);
    expect(notes.some((note) => note.userId === supervisorA.userId)).toBe(true);

    const audit = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.entityId, id));
    expect(audit.some((row) => row.action === "DEFENSE_SCHEDULED")).toBe(true);
  });

  it("refuses a defense when the dossier is incomplete", async () => {
    const { db, admin, incomplete, rooms, juryIds, presidentId } = await fixture();

    await expect(
      scheduleDefense(db, admin, {
        assignmentId: incomplete.assignment.id,
        date: FUTURE,
        startTime: "09:00",
        endTime: "10:00",
        roomId: rooms[0].id,
        juryIds,
        presidentId,
      }),
    ).rejects.toThrow(/trois documents/);
  });

  it("refuses a room conflict on the same slot", async () => {
    const { db, admin, first, second, rooms, juryIds, presidentId } = await fixture();
    await scheduleDefense(db, admin, {
      assignmentId: first.assignment.id,
      date: FUTURE,
      startTime: "09:00",
      endTime: "10:00",
      roomId: rooms[0].id,
      juryIds,
      presidentId,
    });

    await expect(
      scheduleDefense(db, admin, {
        assignmentId: second.assignment.id,
        date: FUTURE,
        startTime: "09:30",
        endTime: "10:30",
        roomId: rooms[0].id,
        juryIds,
        presidentId,
      }),
    ).rejects.toThrow(/salle/);
  });

  it("refuses a jury conflict on the same slot", async () => {
    const { db, admin, first, second, rooms, juryIds, presidentId } = await fixture();
    await scheduleDefense(db, admin, {
      assignmentId: first.assignment.id,
      date: FUTURE,
      startTime: "09:00",
      endTime: "10:00",
      roomId: rooms[0].id,
      juryIds,
      presidentId,
    });

    await expect(
      scheduleDefense(db, admin, {
        assignmentId: second.assignment.id,
        date: FUTURE,
        startTime: "09:30",
        endTime: "10:30",
        roomId: rooms[1].id,
        juryIds,
        presidentId,
      }),
    ).rejects.toThrow(/jury/);
  });

  it("refuses the supervisor in the jury", async () => {
    const { db, admin, first, rooms, juryIds, presidentId, supervisorA } =
      await fixture();
    await expect(
      scheduleDefense(db, admin, {
        assignmentId: first.assignment.id,
        date: FUTURE,
        startTime: "09:00",
        endTime: "10:00",
        roomId: rooms[0].id,
        juryIds: [supervisorA.userId, juryIds[0], juryIds[1]],
        presidentId,
      }),
    ).rejects.toThrow(/encadrant/);
  });

  it("stores the defense report and completes the defense", async () => {
    const { db, admin, first, rooms, juryIds, presidentId, jury1, student1 } =
      await fixture();
    const { id } = await scheduleDefense(db, admin, {
      assignmentId: first.assignment.id,
      date: FUTURE,
      startTime: "09:00",
      endTime: "10:00",
      roomId: rooms[0].id,
      juryIds,
      presidentId,
    });

    const report = await uploadDefenseReport(db, jury1, {
      defenseId: id,
      decision: "ADMIS",
      grade: 16.5,
      observations: "Très bon travail.",
      filename: "rapport.pdf",
      mimeType: "application/pdf",
      bytes: reportPdf,
    });
    expect(report.id).toBeTruthy();

    const [defense] = await db.select().from(defenses).where(eq(defenses.id, id));
    expect(defense.status).toBe("REPORT_SUBMITTED");

    const [row] = await db
      .select()
      .from(defenseReports)
      .where(eq(defenseReports.defenseId, id));
    expect(row.decision).toBe("ADMIS");
    expect(row.grade).toBe("16.50");

    const docs = await db
      .select()
      .from(documents)
      .where(eq(documents.subjectId, first.subject.id));
    expect(docs.some((doc) => doc.kind === "DEFENSE_REPORT")).toBe(true);

    const notes = await db.select().from(notifications);
    expect(notes.some((note) => note.userId === student1.userId)).toBe(true);
  });

  it("refuses a report uploaded by a teacher who is not the president", async () => {
    const { db, admin, first, rooms, juryIds, presidentId, jury2 } = await fixture();
    const { id } = await scheduleDefense(db, admin, {
      assignmentId: first.assignment.id,
      date: FUTURE,
      startTime: "09:00",
      endTime: "10:00",
      roomId: rooms[0].id,
      juryIds,
      presidentId,
    });

    await expect(
      uploadDefenseReport(db, jury2, {
        defenseId: id,
        decision: "ADMIS",
        grade: 14,
        filename: "rapport.pdf",
        mimeType: "application/pdf",
        bytes: reportPdf,
      }),
    ).rejects.toThrow(/président/);
  });

  it("allows the administration to upload the report", async () => {
    const { db, admin, first, rooms, juryIds, presidentId } = await fixture();
    const { id } = await scheduleDefense(db, admin, {
      assignmentId: first.assignment.id,
      date: FUTURE,
      startTime: "09:00",
      endTime: "10:00",
      roomId: rooms[0].id,
      juryIds,
      presidentId,
    });

    await expect(
      uploadDefenseReport(db, admin, {
        defenseId: id,
        decision: "ADMIS_RESERVES",
        grade: 12,
        filename: "rapport.pdf",
        mimeType: "application/pdf",
        bytes: reportPdf,
      }),
    ).resolves.toBeTruthy();
  });
});
