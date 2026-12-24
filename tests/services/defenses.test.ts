import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createInMemoryDb } from "@/lib/db";
import {
  assignments,
  auditLogs,
  defenseReports,
  defenses,
  documents,
  notifications,
  subjects,
} from "@/lib/db/schema";
import type { SessionUser } from "@/lib/auth/guards";
import {
  eligibleAssignments,
  getDefense,
  scheduleDefense,
  uploadDefenseReport,
} from "@/lib/services/defenses";
import { resetStorageCache } from "@/lib/storage";
import { installCoreDataMock } from "../helpers/core-data";

beforeAll(() => {
  installCoreDataMock();
});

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

function account(userId: string, role: "ADMIN" | "TEACHER" | "STUDENT"): SessionUser {
  return { userId, role, firstName: "Compte", lastName: userId, email: `${userId}@estin.dz` };
}

const ADMIN = account("adm-0001", "ADMIN");
const SUPERVISOR_A = account("ens-0010", "TEACHER");
const SUPERVISOR_B = account("ens-0015", "TEACHER");
const JURY_1 = account("ens-0001", "TEACHER");
const JURY_2 = account("ens-0002", "TEACHER");
const JURY_3 = account("ens-0003", "TEACHER");
const STUDENT_1 = account("etu-0083", "STUDENT");
const STUDENT_2 = account("etu-0084", "STUDENT");
const STUDENT_3 = account("etu-0085", "STUDENT");

async function fixture() {
  const { db, pglite } = await createInMemoryDb();
  created.push({ pglite });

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
    SUPERVISOR_A.userId,
    STUDENT_1.userId,
    "Sujet A",
  );
  const second = await addSubjectWithDossier(
    SUPERVISOR_B.userId,
    STUDENT_2.userId,
    "Sujet B",
  );
  const incomplete = await addSubjectWithDossier(
    SUPERVISOR_A.userId,
    STUDENT_3.userId,
    "Sujet incomplet",
    false,
  );

  return {
    db,
    rooms: [{ id: "sal-b101" }, { id: "sal-b102" }],
    supervisorA: SUPERVISOR_A,
    supervisorB: SUPERVISOR_B,
    admin: ADMIN,
    jury1: JURY_1,
    jury2: JURY_2,
    jury3: JURY_3,
    student1: STUDENT_1,
    student2: STUDENT_2,
    first,
    second,
    incomplete,
    juryIds: [JURY_1.userId, JURY_2.userId, JURY_3.userId],
    presidentId: JURY_1.userId,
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
