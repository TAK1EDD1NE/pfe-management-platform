import { and, count, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";
import type { Database } from "@/lib/db";
import {
  applications,
  assignments,
  subjects,
  type ApplicationStatus,
  type AssignmentStatus,
} from "@/lib/db/schema";
import type { SessionUser } from "@/lib/auth/guards";
import { DomainError } from "@/lib/domain/subjects";
import {
  assertApplicationPending,
  assertCanApply,
  assertSeatAvailable,
} from "@/lib/domain/applications";
import { writeAudit } from "@/lib/audit";
import { notify } from "@/lib/notifications";
import {
  listStudents,
  loadDirectory,
  studentView,
  teacherNames,
  studentsByIds,
  type Directory,
  type Student,
} from "./reference";

const LIVE_ASSIGNMENT = ne(assignments.status, "CANCELLED");

export async function usedSeats(
  db: Database,
  subjectId: string,
): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(assignments)
    .where(and(eq(assignments.subjectId, subjectId), LIVE_ASSIGNMENT));
  return Number(rows[0]?.value ?? 0);
}

export async function getLiveAssignment(db: Database, studentId: string) {
  const rows = await db
    .select()
    .from(assignments)
    .where(and(eq(assignments.studentId, studentId), LIVE_ASSIGNMENT))
    .limit(1);
  return rows[0] ?? null;
}

export async function applyToSubject(
  db: Database,
  student: SessionUser,
  input: { subjectId: string; motivation?: string },
): Promise<{ id: string }> {
  if (student.role !== "STUDENT") {
    throw new DomainError("FORBIDDEN", "Seul un étudiant peut candidater");
  }

  const rows = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, input.subjectId))
    .limit(1);
  const subject = rows[0];
  if (!subject) throw new DomainError("NOT_FOUND", "Sujet introuvable");

  const existing = await db
    .select({ status: applications.status })
    .from(applications)
    .where(
      and(
        eq(applications.subjectId, input.subjectId),
        eq(applications.studentId, student.userId),
      ),
    )
    .limit(1);

  const live = await getLiveAssignment(db, student.userId);
  const seats = await usedSeats(db, input.subjectId);

  assertCanApply({
    subjectStatus: subject.status,
    capacity: subject.capacity,
    usedSeats: seats,
    hasLiveAssignment: Boolean(live),
    existingApplicationStatus: existing[0]?.status ?? null,
  });

  const id = await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    const inserted = await tx
      .insert(applications)
      .values({
        subjectId: input.subjectId,
        studentId: student.userId,
        motivation: input.motivation?.trim() || null,
        status: "PENDING",
      })
      .onConflictDoUpdate({
        target: [applications.subjectId, applications.studentId],
        set: {
          status: "PENDING",
          motivation: input.motivation?.trim() || null,
          createdAt: new Date(),
          decidedAt: null,
          decidedBy: null,
          decisionNote: null,
        },
      })
      .returning({ id: applications.id });

    await writeAudit(tx, {
      actorId: student.userId,
      action: "APPLICATION_CREATED",
      entityType: "application",
      entityId: inserted[0].id,
      summary: { subjectId: input.subjectId, title: subject.title },
    });

    await notify(tx, {
      userId: subject.teacherId,
      type: "APPLICATION_DECIDED",
      title: "Nouvelle candidature",
      body: `${student.firstName} ${student.lastName} a candidaté à « ${subject.title} ».`,
      link: "/enseignant/candidatures",
    });

    return inserted[0].id;
  });

  return { id };
}

export async function withdrawApplication(
  db: Database,
  student: SessionUser,
  applicationId: string,
): Promise<void> {
  const rows = await db
    .select()
    .from(applications)
    .where(eq(applications.id, applicationId))
    .limit(1);
  const application = rows[0];
  if (!application || application.studentId !== student.userId) {
    throw new DomainError("FORBIDDEN", "Candidature introuvable");
  }
  assertApplicationPending(application.status);

  await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    await tx
      .update(applications)
      .set({ status: "WITHDRAWN", decidedAt: new Date() })
      .where(eq(applications.id, applicationId));

    await writeAudit(tx, {
      actorId: student.userId,
      action: "APPLICATION_WITHDRAWN",
      entityType: "application",
      entityId: applicationId,
      summary: { subjectId: application.subjectId },
    });
  });
}

export async function decideApplication(
  db: Database,
  teacher: SessionUser,
  input: { applicationId: string; decision: "ACCEPTED" | "REFUSED"; note?: string },
): Promise<{ assignmentId?: string }> {
  if (teacher.role !== "TEACHER") {
    throw new DomainError("FORBIDDEN", "Seul l'enseignant peut décider");
  }

  const rows = await db
    .select({ application: applications, subject: subjects })
    .from(applications)
    .innerJoin(subjects, eq(subjects.id, applications.subjectId))
    .where(eq(applications.id, input.applicationId))
    .limit(1);
  const row = rows[0];
  if (!row) throw new DomainError("NOT_FOUND", "Candidature introuvable");
  if (row.subject.teacherId !== teacher.userId) {
    throw new DomainError("FORBIDDEN", "Cette candidature ne concerne pas vos sujets");
  }
  assertApplicationPending(row.application.status);

  if (input.decision === "REFUSED") {
    await db.transaction(async (trx) => {
      const tx = trx as unknown as Database;
      await tx
        .update(applications)
        .set({
          status: "REFUSED",
          decidedAt: new Date(),
          decidedBy: teacher.userId,
          decisionNote: input.note?.trim() || null,
        })
        .where(eq(applications.id, input.applicationId));

      await writeAudit(tx, {
        actorId: teacher.userId,
        action: "APPLICATION_REFUSED",
        entityType: "application",
        entityId: input.applicationId,
        summary: { subjectId: row.subject.id, note: input.note ?? null },
      });

      await notify(tx, {
        userId: row.application.studentId,
        type: "APPLICATION_DECIDED",
        title: "Candidature refusée",
        body: `Votre candidature pour « ${row.subject.title} » n'a pas été retenue.`,
        link: "/etudiant/candidatures",
      });
    });
    return {};
  }

  const seats = await usedSeats(db, row.subject.id);
  assertSeatAvailable(row.subject.capacity, seats);
  const live = await getLiveAssignment(db, row.application.studentId);
  if (live) {
    throw new DomainError(
      "ALREADY_ASSIGNED",
      "Cet étudiant possède déjà une affectation définitive",
    );
  }

  const assignmentId = await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    const inserted = await tx
      .insert(assignments)
      .values({
        subjectId: row.subject.id,
        studentId: row.application.studentId,
        teacherId: teacher.userId,
        status: "ASSIGNED",
      })
      .returning({ id: assignments.id });

    await tx
      .update(applications)
      .set({
        status: "ACCEPTED",
        decidedAt: new Date(),
        decidedBy: teacher.userId,
        decisionNote: input.note?.trim() || null,
      })
      .where(eq(applications.id, input.applicationId));

    await tx
      .update(applications)
      .set({
        status: "REFUSED",
        decidedAt: new Date(),
        decidedBy: teacher.userId,
        decisionNote: "Étudiant affecté à un autre sujet.",
      })
      .where(
        and(
          eq(applications.studentId, row.application.studentId),
          eq(applications.status, "PENDING"),
          ne(applications.id, input.applicationId),
        ),
      );

    await writeAudit(tx, {
      actorId: teacher.userId,
      action: "APPLICATION_ACCEPTED",
      entityType: "application",
      entityId: input.applicationId,
      summary: { subjectId: row.subject.id },
    });
    await writeAudit(tx, {
      actorId: teacher.userId,
      action: "ASSIGNMENT_CREATED",
      entityType: "assignment",
      entityId: inserted[0].id,
      summary: {
        subjectId: row.subject.id,
        studentId: row.application.studentId,
      },
    });

    await notify(tx, {
      userId: row.application.studentId,
      type: "APPLICATION_DECIDED",
      title: "Candidature acceptée",
      body: `Vous êtes affecté au sujet « ${row.subject.title} ».`,
      link: "/etudiant/projet",
    });

    return inserted[0].id;
  });

  return { assignmentId };
}

export async function cancelAssignment(
  db: Database,
  admin: SessionUser,
  input: { assignmentId: string; reason: string },
): Promise<void> {
  if (admin.role !== "ADMIN") {
    throw new DomainError("FORBIDDEN", "Seule l'administration peut annuler");
  }
  const rows = await db
    .select()
    .from(assignments)
    .where(eq(assignments.id, input.assignmentId))
    .limit(1);
  const assignment = rows[0];
  if (!assignment || assignment.status === "CANCELLED") {
    throw new DomainError("NOT_FOUND", "Affectation introuvable");
  }

  await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    await tx
      .update(assignments)
      .set({
        status: "CANCELLED",
        cancelReason: input.reason.trim(),
        cancelledAt: new Date(),
      })
      .where(eq(assignments.id, input.assignmentId));

    await tx
      .update(applications)
      .set({
        status: "WITHDRAWN",
        decisionNote: "Affectation annulée par l'administration.",
      })
      .where(
        and(
          eq(applications.subjectId, assignment.subjectId),
          eq(applications.studentId, assignment.studentId),
          eq(applications.status, "ACCEPTED"),
        ),
      );

    await writeAudit(tx, {
      actorId: admin.userId,
      action: "ASSIGNMENT_CANCELLED",
      entityType: "assignment",
      entityId: input.assignmentId,
      summary: { reason: input.reason },
    });

    await notify(tx, {
      userId: assignment.studentId,
      type: "APPLICATION_DECIDED",
      title: "Affectation annulée",
      body: `Votre affectation a été annulée. Motif : ${input.reason}`,
      link: "/etudiant/candidatures",
    });
  });
}

export type PublishedSubject = {
  id: string;
  title: string;
  description: string;
  technologies: string;
  capacity: number;
  usedSeats: number;
  teacherFirstName: string;
  teacherLastName: string;
  applicationStatus: ApplicationStatus | null;
};

export async function listPublishedSubjects(
  db: Database,
  studentId: string,
  filter: { q?: string } = {},
): Promise<PublishedSubject[]> {
  const conditions = [eq(subjects.status, "APPROVED")];
  if (filter.q) {
    const pattern = `%${filter.q}%`;
    conditions.push(
      or(
        ilike(subjects.title, pattern),
        ilike(subjects.description, pattern),
        ilike(subjects.technologies, pattern),
      )!,
    );
  }

  const rows = await db
    .select({
      id: subjects.id,
      teacherId: subjects.teacherId,
      title: subjects.title,
      description: subjects.description,
      technologies: subjects.technologies,
      capacity: subjects.capacity,
    })
    .from(subjects)
    .where(and(...conditions))
    .orderBy(desc(subjects.publishedAt), subjects.title);

  if (rows.length === 0) return [];
  const subjectIds = rows.map((row) => row.id);
  const [seatRows, statusRows, directory] = await Promise.all([
    db
      .select({ subjectId: assignments.subjectId, value: count() })
      .from(assignments)
      .where(
        and(
          inArray(assignments.subjectId, subjectIds),
          ne(assignments.status, "CANCELLED"),
        ),
      )
      .groupBy(assignments.subjectId),
    db
      .select({ subjectId: applications.subjectId, status: applications.status })
      .from(applications)
      .where(
        and(
          inArray(applications.subjectId, subjectIds),
          eq(applications.studentId, studentId),
        ),
      ),
    loadDirectory(),
  ]);
  const seatsBySubject = new Map(
    seatRows.map((row) => [row.subjectId, Number(row.value)]),
  );
  const statusBySubject = new Map(
    statusRows.map((row) => [row.subjectId, row.status]),
  );
  return rows.map(({ teacherId, ...row }) => ({
    ...row,
    usedSeats: seatsBySubject.get(row.id) ?? 0,
    applicationStatus: statusBySubject.get(row.id) ?? null,
    ...teacherNames(directory, teacherId),
  }));
}

export async function listStudentApplications(
  db: Database,
  studentId: string,
) {
  const rows = await db
    .select({
      id: applications.id,
      status: applications.status,
      motivation: applications.motivation,
      createdAt: applications.createdAt,
      decisionNote: applications.decisionNote,
      subjectId: subjects.id,
      subjectTitle: subjects.title,
      subjectStatus: subjects.status,
      teacherId: subjects.teacherId,
    })
    .from(applications)
    .innerJoin(subjects, eq(subjects.id, applications.subjectId))
    .where(eq(applications.studentId, studentId))
    .orderBy(desc(applications.createdAt));
  if (rows.length === 0) return [];
  const directory = await loadDirectory();
  return rows.map(({ teacherId, ...row }) => ({
    ...row,
    ...teacherNames(directory, teacherId),
  }));
}

export type TeacherApplicationRow = {
  id: string;
  status: ApplicationStatus;
  motivation: string | null;
  createdAt: Date;
  subjectId: string;
  subjectTitle: string;
  studentFirstName: string;
  studentLastName: string;
  studentNumber: string;
  cohortCode: string;
  groupName: string;
};

export async function listTeacherApplications(
  db: Database,
  teacherId: string,
  filter: { subjectId?: string; status?: ApplicationStatus } = {},
): Promise<TeacherApplicationRow[]> {
  const conditions = [eq(subjects.teacherId, teacherId)];
  if (filter.subjectId) conditions.push(eq(applications.subjectId, filter.subjectId));
  if (filter.status) conditions.push(eq(applications.status, filter.status));

  const rows = await db
    .select({
      id: applications.id,
      status: applications.status,
      motivation: applications.motivation,
      createdAt: applications.createdAt,
      subjectId: subjects.id,
      subjectTitle: subjects.title,
      studentId: applications.studentId,
    })
    .from(applications)
    .innerJoin(subjects, eq(subjects.id, applications.subjectId))
    .where(and(...conditions))
    .orderBy(desc(applications.createdAt));

  if (rows.length === 0) return [];
  const [directory, students] = await Promise.all([
    loadDirectory(),
    studentsByIds(rows.map((row) => row.studentId)),
  ]);
  return rows.map(({ studentId, ...row }) => {
    const view = studentView(directory, students.get(studentId), studentId);
    return {
      ...row,
      studentFirstName: view.studentFirstName,
      studentLastName: view.studentLastName,
      studentNumber: view.studentNumber,
      cohortCode: view.cohortCode,
      groupName: view.groupName,
    };
  });
}

export type AssignmentFilters = {
  assignmentId?: string;
  departmentId?: string;
  cohortId?: string;
  groupId?: string;
  teacherId?: string;
  status?: AssignmentStatus;
  q?: string;
  limit?: number;
};

export type AssignmentRow = {
  id: string;
  subjectId: string;
  studentId: string;
  teacherId: string;
  status: AssignmentStatus;
  assignedAt: Date;
  validatedAt: Date | null;
  studentFirstName: string;
  studentLastName: string;
  studentNumber: string;
  departmentName: string;
  cohortCode: string;
  groupName: string;
  subjectTitle: string;
  teacherFirstName: string;
  teacherLastName: string;
};

function withStudentView(
  directory: Directory,
  student: Student | undefined,
  studentId: string,
) {
  const view = studentView(directory, student, studentId);
  return {
    studentFirstName: view.studentFirstName,
    studentLastName: view.studentLastName,
    studentNumber: view.studentNumber,
    departmentName: view.departmentName,
    cohortCode: view.cohortCode,
    groupName: view.groupName,
  };
}

export async function listAssignments(
  db: Database,
  filter: AssignmentFilters = {},
): Promise<AssignmentRow[]> {
  const conditions = [];
  if (filter.assignmentId) conditions.push(eq(assignments.id, filter.assignmentId));
  if (filter.teacherId) conditions.push(eq(subjects.teacherId, filter.teacherId));
  if (filter.status) conditions.push(eq(assignments.status, filter.status));

  // Filtres « personne » : le référentiel (P2) résout les identifiants d'étudiants.
  if (filter.departmentId || filter.cohortId || filter.groupId) {
    const students = await listStudents({
      departmentId: filter.departmentId,
      cohortId: filter.cohortId,
      groupId: filter.groupId,
    });
    if (students.length === 0) return [];
    conditions.push(
      inArray(
        assignments.studentId,
        students.map((student) => student.id),
      ),
    );
  }
  if (filter.q) {
    const pattern = `%${filter.q}%`;
    const matchingStudents = await listStudents({
      q: filter.q,
      departmentId: filter.departmentId,
      cohortId: filter.cohortId,
      groupId: filter.groupId,
    });
    const byTitle = ilike(subjects.title, pattern);
    conditions.push(
      matchingStudents.length > 0
        ? or(
            byTitle,
            inArray(
              assignments.studentId,
              matchingStudents.map((student) => student.id),
            ),
          )!
        : byTitle,
    );
  }

  const rows = await db
    .select({
      id: assignments.id,
      subjectId: assignments.subjectId,
      studentId: assignments.studentId,
      teacherId: subjects.teacherId,
      status: assignments.status,
      assignedAt: assignments.assignedAt,
      validatedAt: assignments.validatedAt,
      subjectTitle: subjects.title,
    })
    .from(assignments)
    .innerJoin(subjects, eq(subjects.id, assignments.subjectId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(assignments.assignedAt))
    .limit(filter.limit ?? 500);

  if (rows.length === 0) return [];
  const [directory, students] = await Promise.all([
    loadDirectory(),
    studentsByIds(rows.map((row) => row.studentId)),
  ]);
  return rows.map((row) => ({
    ...row,
    ...withStudentView(directory, students.get(row.studentId), row.studentId),
    ...teacherNames(directory, row.teacherId),
  }));
}

export async function listUnassignedStudents(
  db: Database,
): Promise<
  Array<{
    userId: string;
    firstName: string;
    lastName: string;
    studentNumber: string;
    departmentName: string;
    cohortCode: string;
    groupName: string;
  }>
> {
  const [students, directory, liveRows] = await Promise.all([
    listStudents(),
    loadDirectory(),
    db
      .select({ studentId: assignments.studentId })
      .from(assignments)
      .where(LIVE_ASSIGNMENT),
  ]);
  const assigned = new Set(liveRows.map((row) => row.studentId));
  return students
    .filter((student) => !assigned.has(student.id))
    .map((student) => {
      const view = studentView(directory, student, student.id);
      return {
        userId: student.id,
        firstName: view.studentFirstName,
        lastName: view.studentLastName,
        studentNumber: view.studentNumber,
        departmentName: view.departmentName,
        cohortCode: view.cohortCode,
        groupName: view.groupName,
      };
    })
    .sort(
      (a, b) =>
        a.lastName.localeCompare(b.lastName) ||
        a.firstName.localeCompare(b.firstName),
    );
}

export type StudentAssignmentRow = {
  userId: string;
  firstName: string;
  lastName: string;
  studentNumber: string;
  departmentName: string;
  cohortCode: string;
  groupName: string;
  assignmentStatus: AssignmentStatus | null;
  subjectTitle: string | null;
  teacherFirstName: string | null;
  teacherLastName: string | null;
  assignedAt: Date | null;
};

export async function listStudentsWithAssignment(
  db: Database,
  filter: {
    departmentId?: string;
    cohortId?: string;
    groupId?: string;
    q?: string;
    assigned?: "yes" | "no";
  } = {},
): Promise<StudentAssignmentRow[]> {
  const [students, directory] = await Promise.all([
    listStudents({
      departmentId: filter.departmentId,
      cohortId: filter.cohortId,
      groupId: filter.groupId,
      q: filter.q,
    }),
    loadDirectory(),
  ]);
  if (students.length === 0) return [];

  const liveRows = await db
    .select({
      studentId: assignments.studentId,
      status: assignments.status,
      subjectTitle: subjects.title,
      teacherId: subjects.teacherId,
      assignedAt: assignments.assignedAt,
    })
    .from(assignments)
    .leftJoin(subjects, eq(subjects.id, assignments.subjectId))
    .where(
      and(
        LIVE_ASSIGNMENT,
        inArray(
          assignments.studentId,
          students.map((student) => student.id),
        ),
      ),
    );
  const byStudent = new Map(liveRows.map((row) => [row.studentId, row]));

  return students
    .map((student) => {
      const view = studentView(directory, student, student.id);
      const assignment = byStudent.get(student.id);
      const teacher = assignment
        ? teacherNames(directory, assignment.teacherId ?? "")
        : null;
      return {
        userId: student.id,
        firstName: view.studentFirstName,
        lastName: view.studentLastName,
        studentNumber: view.studentNumber,
        departmentName: view.departmentName,
        cohortCode: view.cohortCode,
        groupName: view.groupName,
        assignmentStatus: assignment?.status ?? null,
        subjectTitle: assignment?.subjectTitle ?? null,
        teacherFirstName: teacher?.teacherFirstName ?? null,
        teacherLastName: teacher?.teacherLastName ?? null,
        assignedAt: assignment?.assignedAt ?? null,
      };
    })
    .filter((row) => {
      if (filter.assigned === "yes") return row.assignmentStatus !== null;
      if (filter.assigned === "no") return row.assignmentStatus === null;
      return true;
    })
    .sort(
      (a, b) =>
        a.lastName.localeCompare(b.lastName) ||
        a.firstName.localeCompare(b.firstName),
    );
}

export async function assignmentStats(db: Database) {
  const [students, assigned, pending] = await Promise.all([
    listStudents(),
    db
      .select({ value: sql<number>`count(distinct ${assignments.studentId})`.mapWith(Number) })
      .from(assignments)
      .where(LIVE_ASSIGNMENT),
    db
      .select({ value: count() })
      .from(applications)
      .where(eq(applications.status, "PENDING")),
  ]);

  const total = students.length;
  const assignedCount = Number(assigned[0]?.value ?? 0);
  return {
    totalStudents: total,
    assignedStudents: assignedCount,
    unassignedStudents: Math.max(0, total - assignedCount),
    pendingApplications: Number(pending[0]?.value ?? 0),
  };
}

export async function listTeacherAssignedStudents(
  db: Database,
  teacherId: string,
) {
  return listAssignments(db, { teacherId, limit: 200 });
}

export async function listAssignmentSubjects(
  db: Database,
  teacherId: string,
) {
  return db
    .select({ id: subjects.id, title: subjects.title })
    .from(subjects)
    .where(eq(subjects.teacherId, teacherId))
    .orderBy(subjects.title);
}

export async function pendingApplicationsCount(
  db: Database,
  teacherId: string,
): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(applications)
    .innerJoin(subjects, eq(subjects.id, applications.subjectId))
    .where(
      and(
        eq(subjects.teacherId, teacherId),
        eq(applications.status, "PENDING"),
      ),
    );
  return Number(rows[0]?.value ?? 0);
}
