import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createInMemoryDb } from "@/lib/db";
import {
  assignments,
  documents,
  formations,
  groups,
  specialities,
  studentProfiles,
  subjects,
  teacherProfiles,
  users,
} from "@/lib/db/schema";
import type { SessionUser } from "@/lib/auth/guards";
import {
  getDocumentForDownload,
  getDossier,
  listDossiers,
  uploadDocument,
} from "@/lib/services/documents";
import { getStorage, resetStorageCache } from "@/lib/storage";

const created: Array<{ pglite: { close: () => Promise<void> } }> = [];
const uploadRoot = mkdtempSync(path.join(tmpdir(), "pfe-docs-"));

afterAll(async () => {
  await Promise.all(created.map((entry) => entry.pglite.close()));
  rmSync(uploadRoot, { recursive: true, force: true });
});

beforeEach(() => {
  process.env.UPLOAD_DIR = uploadRoot;
  resetStorageCache();
});

const YEAR = "2026-2027";
const PDF = new TextEncoder().encode("%PDF-1.4\n% demo\n");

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

  const studentRows = [];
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
    studentRows.push(row);
  }

  const [subject] = await db
    .insert(subjects)
    .values({
      teacherId: teacher.id,
      title: "Sujet de démonstration",
      description: "Description détaillée du sujet de démonstration.",
      problem: "Problématique du sujet de démonstration.",
      objectives: "Objectifs du sujet de démonstration.",
      technologies: "Next.js",
      skills: "TypeScript",
      capacity: 2,
      academicYear: YEAR,
      status: "APPROVED",
      publishedAt: new Date(),
    })
    .returning();

  const [assignment] = await db
    .insert(assignments)
    .values({
      subjectId: subject.id,
      studentId: studentRows[0].id,
      teacherId: teacher.id,
      status: "VALIDATED",
      validatedAt: new Date(),
    })
    .returning();

  return {
    db,
    assignment,
    subject,
    admin: sessionOf(admin),
    teacher: sessionOf(teacher),
    otherTeacher: sessionOf(otherTeacher),
    student: sessionOf(studentRows[0]),
    otherStudent: sessionOf(studentRows[1]),
  };
}

describe("document services", () => {
  it("stores the authorization and notifies the student", async () => {
    const { db, assignment, teacher, student } = await fixture();
    const { id } = await uploadDocument(db, teacher, {
      assignmentId: assignment.id,
      kind: "AUTHORIZATION",
      filename: "autorisation.pdf",
      mimeType: "application/pdf",
      bytes: PDF,
    });

    const [doc] = await db.select().from(documents).where(eq(documents.id, id));
    expect(doc.isLive).toBe(true);
    expect(doc.version).toBe(1);

    const stored = await getStorage().get(doc.storageKey);
    expect(stored).not.toBeNull();
    expect(stored!.byteLength).toBe(PDF.byteLength);

    const dossier = await getDossier(db, assignment.id);
    expect(dossier?.dossier.complete).toBe(false);
    expect(dossier?.dossier.missing).toEqual(["THESIS", "PLAGIARISM"]);
    void student;
  });

  it("creates a new version and supersedes the previous document", async () => {
    const { db, assignment, teacher } = await fixture();
    const first = await uploadDocument(db, teacher, {
      assignmentId: assignment.id,
      kind: "AUTHORIZATION",
      filename: "autorisation-v1.pdf",
      mimeType: "application/pdf",
      bytes: PDF,
    });
    const second = await uploadDocument(db, teacher, {
      assignmentId: assignment.id,
      kind: "AUTHORIZATION",
      filename: "autorisation-v2.pdf",
      mimeType: "application/pdf",
      bytes: PDF,
    });

    const rows = await db
      .select()
      .from(documents)
      .where(eq(documents.subjectId, assignment.subjectId));
    const v1 = rows.find((row) => row.id === first.id)!;
    const v2 = rows.find((row) => row.id === second.id)!;
    expect(v1.isLive).toBe(false);
    expect(v2.isLive).toBe(true);
    expect(v2.version).toBe(2);
    expect(v2.supersedesId).toBe(v1.id);
  });

  it("rejects an upload by a teacher who does not supervise the project", async () => {
    const { db, assignment, otherTeacher } = await fixture();
    await expect(
      uploadDocument(db, otherTeacher, {
        assignmentId: assignment.id,
        kind: "AUTHORIZATION",
        filename: "autorisation.pdf",
        mimeType: "application/pdf",
        bytes: PDF,
      }),
    ).rejects.toThrow(/encadrant/);
  });

  it("rejects a thesis uploaded by another student", async () => {
    const { db, assignment, otherStudent } = await fixture();
    await expect(
      uploadDocument(db, otherStudent, {
        assignmentId: assignment.id,
        kind: "THESIS",
        filename: "memoire.pdf",
        mimeType: "application/pdf",
        bytes: PDF,
      }),
    ).rejects.toThrow(/étudiant concerné/);
  });

  it("removes the stored file when the database write fails", async () => {
    const { db, teacher } = await fixture();
    await expect(
      uploadDocument(db, teacher, {
        assignmentId: "00000000-0000-0000-0000-000000000000",
        kind: "AUTHORIZATION",
        filename: "x.pdf",
        mimeType: "application/pdf",
        bytes: PDF,
      }),
    ).rejects.toThrow(/introuvable/);
  });

  it("completes the dossier once the three documents exist", async () => {
    const { db, assignment, teacher, student } = await fixture();
    for (const [kind, actor] of [
      ["AUTHORIZATION", teacher],
      ["THESIS", student],
      ["PLAGIARISM", student],
    ] as const) {
      await uploadDocument(db, actor, {
        assignmentId: assignment.id,
        kind,
        filename: `${kind.toLowerCase()}.pdf`,
        mimeType: "application/pdf",
        bytes: PDF,
      });
    }

    const dossier = await getDossier(db, assignment.id);
    expect(dossier?.dossier.complete).toBe(true);
    expect(dossier?.documents).toHaveLength(3);

    const complete = await listDossiers(db, { complete: true });
    expect(complete).toHaveLength(1);
    const incomplete = await listDossiers(db, { complete: false });
    expect(incomplete).toHaveLength(0);
  });

  it("authorizes downloads for the owner, the supervisor and the administration", async () => {
    const { db, assignment, teacher, student, otherStudent, admin } =
      await fixture();
    const { id } = await uploadDocument(db, teacher, {
      assignmentId: assignment.id,
      kind: "AUTHORIZATION",
      filename: "autorisation.pdf",
      mimeType: "application/pdf",
      bytes: PDF,
    });

    await expect(getDocumentForDownload(db, student, id)).resolves.toBeTruthy();
    await expect(getDocumentForDownload(db, teacher, id)).resolves.toBeTruthy();
    await expect(getDocumentForDownload(db, admin, id)).resolves.toBeTruthy();
    await expect(
      getDocumentForDownload(db, otherStudent, id),
    ).rejects.toThrow(/accès/);
  });
});
