import { and, count, desc, eq, ilike, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { Database } from "@/lib/db";
import {
  applications,
  assignments,
  formations,
  groups,
  specialities,
  studentProfiles,
  subjects,
  users,
  type ApplicationStatus,
  type AssignmentStatus,
} from "@/lib/db/schema";
import type { SessionUser } from "@/lib/auth/guards";
import {
  DomainError,
} from "@/lib/domain/subjects";
import {
  assertApplicationPending,
  assertCanApply,
  assertSeatAvailable,
} from "@/lib/domain/applications";
import { writeAudit } from "@/lib/audit";
import { notify } from "@/lib/notifications";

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
      title: subjects.title,
      description: subjects.description,
      technologies: subjects.technologies,
      capacity: subjects.capacity,
      teacherFirstName: users.firstName,
      teacherLastName: users.lastName,
      usedSeats: sql<number>`(
        select count(*) from ${assignments} a
        where a.subject_id = ${subjects.id} and a.status <> 'CANCELLED'
      )`.mapWith(Number),
      applicationStatus: sql<ApplicationStatus | null>`(
        select ap.status from ${applications} ap
        where ap.subject_id = ${subjects.id} and ap.student_id = ${studentId}
        limit 1
      )`,
    })
    .from(subjects)
    .innerJoin(users, eq(users.id, subjects.teacherId))
    .where(and(...conditions))
    .orderBy(desc(subjects.publishedAt), subjects.title);

  return rows;
}

export async function listStudentApplications(
  db: Database,
  studentId: string,
) {
  return db
    .select({
      id: applications.id,
      status: applications.status,
      motivation: applications.motivation,
      createdAt: applications.createdAt,
      decisionNote: applications.decisionNote,
      subjectId: subjects.id,
      subjectTitle: subjects.title,
      subjectStatus: subjects.status,
      teacherFirstName: users.firstName,
      teacherLastName: users.lastName,
    })
    .from(applications)
    .innerJoin(subjects, eq(subjects.id, applications.subjectId))
    .innerJoin(users, eq(users.id, subjects.teacherId))
    .where(eq(applications.studentId, studentId))
    .orderBy(desc(applications.createdAt));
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
  specialityName: string;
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

  return db
    .select({
      id: applications.id,
      status: applications.status,
      motivation: applications.motivation,
      createdAt: applications.createdAt,
      subjectId: subjects.id,
      subjectTitle: subjects.title,
      studentFirstName: users.firstName,
      studentLastName: users.lastName,
      studentNumber: studentProfiles.studentNumber,
      specialityName: specialities.name,
      groupName: groups.name,
    })
    .from(applications)
    .innerJoin(subjects, eq(subjects.id, applications.subjectId))
    .innerJoin(users, eq(users.id, applications.studentId))
    .innerJoin(studentProfiles, eq(studentProfiles.userId, applications.studentId))
    .innerJoin(specialities, eq(specialities.id, studentProfiles.specialityId))
    .innerJoin(groups, eq(groups.id, studentProfiles.groupId))
    .where(and(...conditions))
    .orderBy(desc(applications.createdAt));
}

const teacherUser = alias(users, "teacher_user");
const studentUser = alias(users, "student_user");

export type AssignmentFilters = {
  assignmentId?: string;
  formationId?: string;
  specialityId?: string;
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
  formationName: string;
  specialityName: string;
  groupName: string;
  subjectTitle: string;
  teacherFirstName: string;
  teacherLastName: string;
};

export async function listAssignments(
  db: Database,
  filter: AssignmentFilters = {},
): Promise<AssignmentRow[]> {
  const conditions = [];
  if (filter.assignmentId) conditions.push(eq(assignments.id, filter.assignmentId));
  if (filter.formationId) conditions.push(eq(studentProfiles.formationId, filter.formationId));
  if (filter.specialityId) {
    conditions.push(eq(studentProfiles.specialityId, filter.specialityId));
  }
  if (filter.groupId) conditions.push(eq(studentProfiles.groupId, filter.groupId));
  if (filter.teacherId) conditions.push(eq(subjects.teacherId, filter.teacherId));
  if (filter.status) conditions.push(eq(assignments.status, filter.status));
  if (filter.q) {
    const pattern = `%${filter.q}%`;
    conditions.push(
      or(
        ilike(studentUser.firstName, pattern),
        ilike(studentUser.lastName, pattern),
        ilike(studentProfiles.studentNumber, pattern),
        ilike(subjects.title, pattern),
      )!,
    );
  }

  return db
    .select({
      id: assignments.id,
      subjectId: assignments.subjectId,
      studentId: assignments.studentId,
      teacherId: subjects.teacherId,
      status: assignments.status,
      assignedAt: assignments.assignedAt,
      validatedAt: assignments.validatedAt,
      studentFirstName: studentUser.firstName,
      studentLastName: studentUser.lastName,
      studentNumber: studentProfiles.studentNumber,
      formationName: formations.name,
      specialityName: specialities.name,
      groupName: groups.name,
      subjectTitle: subjects.title,
      teacherFirstName: teacherUser.firstName,
      teacherLastName: teacherUser.lastName,
    })
    .from(assignments)
    .innerJoin(subjects, eq(subjects.id, assignments.subjectId))
    .innerJoin(teacherUser, eq(teacherUser.id, subjects.teacherId))
    .innerJoin(studentUser, eq(studentUser.id, assignments.studentId))
    .innerJoin(studentProfiles, eq(studentProfiles.userId, assignments.studentId))
    .innerJoin(formations, eq(formations.id, studentProfiles.formationId))
    .innerJoin(specialities, eq(specialities.id, studentProfiles.specialityId))
    .innerJoin(groups, eq(groups.id, studentProfiles.groupId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(assignments.assignedAt))
    .limit(filter.limit ?? 500);
}

export async function listUnassignedStudents(
  db: Database,
): Promise<
  Array<{
    userId: string;
    firstName: string;
    lastName: string;
    studentNumber: string;
    formationName: string;
    specialityName: string;
    groupName: string;
  }>
> {
  return db
    .select({
      userId: studentUser.id,
      firstName: studentUser.firstName,
      lastName: studentUser.lastName,
      studentNumber: studentProfiles.studentNumber,
      formationName: formations.name,
      specialityName: specialities.name,
      groupName: groups.name,
    })
    .from(studentUser)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, studentUser.id))
    .innerJoin(formations, eq(formations.id, studentProfiles.formationId))
    .innerJoin(specialities, eq(specialities.id, studentProfiles.specialityId))
    .innerJoin(groups, eq(groups.id, studentProfiles.groupId))
    .leftJoin(
      assignments,
      and(
        eq(assignments.studentId, studentUser.id),
        ne(assignments.status, "CANCELLED"),
      ),
    )
    .where(and(eq(studentUser.role, "STUDENT"), isNull(assignments.id)))
    .orderBy(studentUser.lastName, studentUser.firstName);
}

export type StudentAssignmentRow = {
  userId: string;
  firstName: string;
  lastName: string;
  studentNumber: string;
  formationName: string;
  specialityName: string;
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
    formationId?: string;
    specialityId?: string;
    groupId?: string;
    q?: string;
    assigned?: "yes" | "no";
  } = {},
): Promise<StudentAssignmentRow[]> {
  const conditions = [eq(studentUser.role, "STUDENT")];
  if (filter.formationId) {
    conditions.push(eq(studentProfiles.formationId, filter.formationId));
  }
  if (filter.specialityId) {
    conditions.push(eq(studentProfiles.specialityId, filter.specialityId));
  }
  if (filter.groupId) conditions.push(eq(studentProfiles.groupId, filter.groupId));
  if (filter.q) {
    const pattern = `%${filter.q}%`;
    conditions.push(
      or(
        ilike(studentUser.firstName, pattern),
        ilike(studentUser.lastName, pattern),
        ilike(studentProfiles.studentNumber, pattern),
      )!,
    );
  }
  if (filter.assigned === "yes") conditions.push(isNotNull(assignments.id));
  if (filter.assigned === "no") conditions.push(isNull(assignments.id));

  return db
    .select({
      userId: studentUser.id,
      firstName: studentUser.firstName,
      lastName: studentUser.lastName,
      studentNumber: studentProfiles.studentNumber,
      formationName: formations.name,
      specialityName: specialities.name,
      groupName: groups.name,
      assignmentStatus: assignments.status,
      subjectTitle: subjects.title,
      teacherFirstName: teacherUser.firstName,
      teacherLastName: teacherUser.lastName,
      assignedAt: assignments.assignedAt,
    })
    .from(studentUser)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, studentUser.id))
    .innerJoin(formations, eq(formations.id, studentProfiles.formationId))
    .innerJoin(specialities, eq(specialities.id, studentProfiles.specialityId))
    .innerJoin(groups, eq(groups.id, studentProfiles.groupId))
    .leftJoin(
      assignments,
      and(
        eq(assignments.studentId, studentUser.id),
        ne(assignments.status, "CANCELLED"),
      ),
    )
    .leftJoin(subjects, eq(subjects.id, assignments.subjectId))
    .leftJoin(teacherUser, eq(teacherUser.id, subjects.teacherId))
    .where(and(...conditions))
    .orderBy(studentUser.lastName, studentUser.firstName);
}

export async function assignmentStats(db: Database) {
  const [totalStudents, assigned, pending] = await Promise.all([
    db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, "STUDENT")),
    db
      .select({ value: sql<number>`count(distinct ${assignments.studentId})`.mapWith(Number) })
      .from(assignments)
      .where(LIVE_ASSIGNMENT),
    db
      .select({ value: count() })
      .from(applications)
      .where(eq(applications.status, "PENDING")),
  ]);

  const total = Number(totalStudents[0]?.value ?? 0);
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
