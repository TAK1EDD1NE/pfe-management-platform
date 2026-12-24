import { and, count, desc, eq, ilike, inArray, ne, or } from "drizzle-orm";
import type { Database } from "@/lib/db";
import {
  subjects,
  type SubjectStatus,
} from "@/lib/db/schema";
import { loadDirectory, teacherNames } from "./reference";
import type { SessionUser } from "@/lib/auth/guards";
import {
  DomainError,
  OPEN_STATUSES,
  assertReviewComment,
  assertTeacherQuota,
  assertTransition,
  canEditSubject,
  type ReviewDecision,
} from "@/lib/domain/subjects";
import type { SubjectInput } from "@/lib/validation/subject";
import { writeAudit } from "@/lib/audit";
import { notify, notifyAdmins } from "@/lib/notifications";

export type SubjectListItem = {
  id: string;
  title: string;
  status: SubjectStatus;
  capacity: number;
  academicYear: string;
  submittedAt: Date | null;
  createdAt: Date;
  teacherFirstName: string;
  teacherLastName: string;
  applicationCount: number;
};

const OPEN = OPEN_STATUSES;

export async function countOpenSubjects(
  db: Database,
  teacherId: string,
  academicYear: string,
  excludeId?: string,
): Promise<number> {
  const conditions = [
    eq(subjects.teacherId, teacherId),
    eq(subjects.academicYear, academicYear),
    inArray(subjects.status, [...OPEN]),
  ];
  if (excludeId) conditions.push(ne(subjects.id, excludeId));

  const rows = await db
    .select({ value: count() })
    .from(subjects)
    .where(and(...conditions));
  return Number(rows[0]?.value ?? 0);
}

export async function createSubject(
  db: Database,
  actor: SessionUser,
  input: SubjectInput,
  academicYear: string,
): Promise<{ id: string }> {
  if (actor.role !== "TEACHER") {
    throw new DomainError("FORBIDDEN", "Seul un enseignant peut proposer un sujet");
  }

  const id = await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    const inserted = await tx
      .insert(subjects)
      .values({
        teacherId: actor.userId,
        title: input.title,
        description: input.description,
        problem: input.problem,
        objectives: input.objectives,
        technologies: input.technologies,
        skills: input.skills,
        conditions: input.conditions || null,
        capacity: input.capacity,
        academicYear,
        status: "DRAFT",
      })
      .returning({ id: subjects.id });

    await writeAudit(tx, {
      actorId: actor.userId,
      action: "SUBJECT_CREATED",
      entityType: "subject",
      entityId: inserted[0].id,
      summary: { title: input.title },
    });
    return inserted[0].id;
  });

  return { id };
}

export async function updateSubject(
  db: Database,
  actor: SessionUser,
  subjectId: string,
  input: SubjectInput,
): Promise<void> {
  const existing = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, subjectId))
    .limit(1);
  const subject = existing[0];
  if (!subject) throw new DomainError("INVALID_TRANSITION", "Sujet introuvable");

  if (
    !canEditSubject({
      status: subject.status,
      role: actor.role,
      isOwner: subject.teacherId === actor.userId,
    })
  ) {
    throw new DomainError(
      "FORBIDDEN",
      "Ce sujet n'est plus modifiable à cette étape",
    );
  }

  await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    await tx
      .update(subjects)
      .set({
        title: input.title,
        description: input.description,
        problem: input.problem,
        objectives: input.objectives,
        technologies: input.technologies,
        skills: input.skills,
        conditions: input.conditions || null,
        capacity: input.capacity,
        updatedAt: new Date(),
      })
      .where(eq(subjects.id, subjectId));

    await writeAudit(tx, {
      actorId: actor.userId,
      action: "SUBJECT_UPDATED",
      entityType: "subject",
      entityId: subjectId,
      summary: { title: input.title },
    });
  });
}

export async function submitSubject(
  db: Database,
  actor: SessionUser,
  subjectId: string,
): Promise<void> {
  const existing = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, subjectId))
    .limit(1);
  const subject = existing[0];
  if (!subject) throw new DomainError("INVALID_TRANSITION", "Sujet introuvable");

  if (subject.teacherId !== actor.userId || actor.role !== "TEACHER") {
    throw new DomainError("FORBIDDEN", "Vous n'êtes pas l'auteur de ce sujet");
  }

  assertTransition(subject.status, "SUBMITTED", "TEACHER");

  const open = await countOpenSubjects(
    db,
    actor.userId,
    subject.academicYear,
    subjectId,
  );
  assertTeacherQuota(open);

  await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    await tx
      .update(subjects)
      .set({ status: "SUBMITTED", submittedAt: new Date(), updatedAt: new Date() })
      .where(eq(subjects.id, subjectId));

    await writeAudit(tx, {
      actorId: actor.userId,
      action: "SUBJECT_SUBMITTED",
      entityType: "subject",
      entityId: subjectId,
      summary: { from: subject.status, to: "SUBMITTED" },
    });

    await notifyAdmins(tx, {
      type: "SUBJECT_SUBMITTED",
      title: "Nouveau sujet à valider",
      body: `${actor.firstName} ${actor.lastName} a soumis « ${subject.title} ».`,
      link: `/admin/sujets/${subjectId}`,
    });
  });
}

export async function reviewSubject(
  db: Database,
  actor: SessionUser,
  input: { subjectId: string; decision: ReviewDecision; comment?: string },
): Promise<void> {
  if (actor.role !== "ADMIN") {
    throw new DomainError("FORBIDDEN", "Seule l'administration peut valider un sujet");
  }

  const existing = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, input.subjectId))
    .limit(1);
  const subject = existing[0];
  if (!subject) throw new DomainError("INVALID_TRANSITION", "Sujet introuvable");

  // A submitted topic is first taken under review, then decided.
  if (subject.status === "SUBMITTED") {
    assertTransition("SUBMITTED", "UNDER_REVIEW", "ADMIN");
  } else {
    assertTransition(subject.status, input.decision, "ADMIN");
  }
  assertReviewComment(input.decision, input.comment);

  await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    await tx
      .update(subjects)
      .set({
        status: input.decision,
        adminComment: input.comment?.trim() || null,
        publishedAt: input.decision === "APPROVED" ? new Date() : subject.publishedAt,
        updatedAt: new Date(),
      })
      .where(eq(subjects.id, input.subjectId));

    await writeAudit(tx, {
      actorId: actor.userId,
      action: `SUBJECT_${input.decision}`,
      entityType: "subject",
      entityId: input.subjectId,
      summary: {
        from: subject.status,
        to: input.decision,
        comment: input.comment ?? null,
      },
    });

    await notify(tx, {
      userId: subject.teacherId,
      type: "SUBJECT_DECIDED",
      title:
        input.decision === "APPROVED"
          ? "Sujet validé"
          : input.decision === "REFUSED"
            ? "Sujet refusé"
            : "Modifications demandées",
      body: `Votre sujet « ${subject.title} » a été examiné.`,
      link: `/enseignant/sujets/${subject.id}`,
    });
  });
}

export type SubjectFilter = {
  status?: SubjectStatus | "ALL";
  q?: string;
  teacherId?: string;
  page?: number;
  pageSize?: number;
};

export async function listSubjects(
  db: Database,
  filter: SubjectFilter = {},
): Promise<{ items: SubjectListItem[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, filter.page ?? 1);
  const pageSize = Math.min(50, filter.pageSize ?? 20);
  const conditions = [];

  if (filter.status && filter.status !== "ALL") {
    conditions.push(eq(subjects.status, filter.status));
  }
  if (filter.teacherId) conditions.push(eq(subjects.teacherId, filter.teacherId));
  if (filter.q) {
    const pattern = `%${filter.q}%`;
    conditions.push(
      or(ilike(subjects.title, pattern), ilike(subjects.description, pattern)),
    );
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select({
      id: subjects.id,
      teacherId: subjects.teacherId,
      title: subjects.title,
      status: subjects.status,
      capacity: subjects.capacity,
      academicYear: subjects.academicYear,
      submittedAt: subjects.submittedAt,
      createdAt: subjects.createdAt,
    })
    .from(subjects)
    .where(where)
    .orderBy(desc(subjects.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const totalRows = await db
    .select({ value: count() })
    .from(subjects)
    .where(where);

  const directory = rows.length > 0 ? await loadDirectory() : null;

  return {
    items: rows.map(({ teacherId, ...row }) => ({
      ...row,
      ...(directory ? teacherNames(directory, teacherId) : {
        teacherFirstName: "Enseignant",
        teacherLastName: teacherId,
      }),
      applicationCount: 0,
    })),
    total: Number(totalRows[0]?.value ?? 0),
    page,
    pageSize,
  };
}

export async function getSubjectDetail(db: Database, subjectId: string) {
  const rows = await db
    .select({ subject: subjects })
    .from(subjects)
    .where(eq(subjects.id, subjectId))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  const directory = await loadDirectory();
  const teacher = directory.teachers.get(row.subject.teacherId);
  return {
    subject: row.subject,
    ...teacherNames(directory, row.subject.teacherId),
    teacherEmail: teacher?.institutionalEmail ?? "",
  };
}

export function countByStatus(
  rows: { status: SubjectStatus }[],
): Record<SubjectStatus, number> {
  const result = {
    DRAFT: 0,
    SUBMITTED: 0,
    UNDER_REVIEW: 0,
    CHANGES_REQUESTED: 0,
    APPROVED: 0,
    REFUSED: 0,
    CLOSED: 0,
  } as Record<SubjectStatus, number>;
  for (const row of rows) result[row.status] += 1;
  return result;
}

export function isOpen(status: SubjectStatus): boolean {
  return OPEN_STATUSES.includes(status);
}
