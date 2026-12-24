import { and, count, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";
import type { Database } from "@/lib/db";
import {
  assignments,
  defenseReports,
  defenses,
  documents,
  juryMembers,
  subjects,
  type DefenseStatus,
  type JuryRole,
} from "@/lib/db/schema";
import type { SessionUser } from "@/lib/auth/guards";
import {
  assertDocumentFile,
  dossierState,
} from "@/lib/domain/documents";
import {
  assertJuryComposition,
  assertNoConflicts,
  assertReportAllowed,
  assertValidSlot,
  type ExistingDefense,
} from "@/lib/domain/defenses";
import { DomainError } from "@/lib/domain/subjects";
import { writeAudit } from "@/lib/audit";
import { notify } from "@/lib/notifications";
import { getStorage } from "@/lib/storage";
import { listDossiers } from "./documents";
import {
  getRoom,
  listActiveRooms as fetchActiveRooms,
  listDepartments,
  listRooms,
  listStudents,
  listTeachers,
  loadDirectory,
  studentsByIds,
  teacherNames,
  type Room,
} from "./reference";

export type JuryMemberRow = {
  teacherId: string;
  firstName: string;
  lastName: string;
  role: JuryRole;
};

export type DefenseRow = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: DefenseStatus;
  notes: string | null;
  roomId: string;
  roomName: string;
  roomCapacity: number;
  assignmentId: string;
  studentId: string;
  studentFirstName: string;
  studentLastName: string;
  studentNumber: string;
  subjectId: string;
  subjectTitle: string;
  teacherId: string;
  teacherFirstName: string;
  teacherLastName: string;
  departmentName: string;
  cohortCode: string;
  groupName: string;
  jury: JuryMemberRow[];
  hasReport: boolean;
  reportDecision: string | null;
  reportGrade: string | null;
};

type DefenseBaseRow = Omit<
  DefenseRow,
  "jury" | "hasReport" | "reportDecision" | "reportGrade"
>;

async function attachJury(
  db: Database,
  rows: DefenseBaseRow[],
  directory: Awaited<ReturnType<typeof loadDirectory>>,
): Promise<DefenseRow[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);

  const [juryRows, reportRows] = await Promise.all([
    db
      .select({
        defenseId: juryMembers.defenseId,
        teacherId: juryMembers.teacherId,
        role: juryMembers.role,
      })
      .from(juryMembers)
      .where(inArray(juryMembers.defenseId, ids)),
    db
      .select({
        defenseId: defenseReports.defenseId,
        decision: defenseReports.decision,
        grade: defenseReports.grade,
      })
      .from(defenseReports)
      .where(inArray(defenseReports.defenseId, ids)),
  ]);

  const juryByDefense = new Map<string, JuryMemberRow[]>();
  for (const member of juryRows) {
    const names = teacherNames(directory, member.teacherId);
    const list = juryByDefense.get(member.defenseId) ?? [];
    list.push({
      teacherId: member.teacherId,
      firstName: names.teacherFirstName,
      lastName: names.teacherLastName,
      role: member.role,
    });
    juryByDefense.set(member.defenseId, list);
  }
  const reportByDefense = new Map(
    reportRows.map((row) => [row.defenseId, row]),
  );

  return rows.map((row) => {
    const report = reportByDefense.get(row.id);
    return {
      ...row,
      jury: (juryByDefense.get(row.id) ?? []).sort((a, b) =>
        a.role === b.role ? a.lastName.localeCompare(b.lastName) : a.role === "PRESIDENT" ? -1 : 1,
      ),
      hasReport: Boolean(report),
      reportDecision: report?.decision ?? null,
      reportGrade: report?.grade ?? null,
    };
  });
}

export async function listDefenses(
  db: Database,
  filter: {
    defenseId?: string;
    teacherId?: string;
    studentId?: string;
    status?: DefenseStatus;
    q?: string;
    dateFrom?: string;
  } = {},
): Promise<DefenseRow[]> {
  const conditions = [];
  if (filter.defenseId) conditions.push(eq(defenses.id, filter.defenseId));
  if (filter.studentId) conditions.push(eq(assignments.studentId, filter.studentId));
  if (filter.status) conditions.push(eq(defenses.status, filter.status));
  if (filter.dateFrom) conditions.push(sql`${defenses.date} >= ${filter.dateFrom}`);
  if (filter.teacherId) {
    conditions.push(
      or(
        eq(subjects.teacherId, filter.teacherId),
        inArray(
          defenses.id,
          db
            .select({ id: juryMembers.defenseId })
            .from(juryMembers)
            .where(eq(juryMembers.teacherId, filter.teacherId)),
        ),
      )!,
    );
  }
  if (filter.q) {
    const pattern = `%${filter.q}%`;
    const lower = filter.q.toLowerCase();
    const [matchingStudents, rooms] = await Promise.all([
      listStudents({ q: filter.q }).catch(() => []),
      listRooms(),
    ]);
    const matchingRoomIds = rooms
      .filter((room) => room.label.toLowerCase().includes(lower))
      .map((room) => room.id);
    conditions.push(
      or(
        ilike(subjects.title, pattern),
        matchingStudents.length > 0
          ? inArray(
              assignments.studentId,
              matchingStudents.map((student) => student.id),
            )
          : undefined,
        matchingRoomIds.length > 0
          ? inArray(defenses.roomId, matchingRoomIds)
          : undefined,
      )!,
    );
  }

  const rows = await db
    .select({
      id: defenses.id,
      date: defenses.date,
      startTime: defenses.startTime,
      endTime: defenses.endTime,
      status: defenses.status,
      notes: defenses.notes,
      roomId: defenses.roomId,
      assignmentId: assignments.id,
      studentId: assignments.studentId,
      subjectId: subjects.id,
      subjectTitle: subjects.title,
      teacherId: subjects.teacherId,
    })
    .from(defenses)
    .innerJoin(assignments, eq(assignments.id, defenses.assignmentId))
    .innerJoin(subjects, eq(subjects.id, assignments.subjectId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(defenses.date), defenses.startTime);

  if (rows.length === 0) return [];
  const [directory, students, rooms] = await Promise.all([
    loadDirectory(),
    studentsByIds(rows.map((row) => row.studentId)),
    listRooms(),
  ]);
  const roomById = new Map(rooms.map((room) => [room.id, room]));

  const base: DefenseBaseRow[] = rows.map((row) => {
    const student = students.get(row.studentId);
    const room = roomById.get(row.roomId);
    const teacher = teacherNames(directory, row.teacherId);
    return {
      ...row,
      studentFirstName: student?.firstName ?? "Étudiant",
      studentLastName: student?.lastName ?? row.studentId,
      studentNumber: student?.registrationNumber ?? "—",
      teacherFirstName: teacher.teacherFirstName,
      teacherLastName: teacher.teacherLastName,
      departmentName:
        (student ? directory.departments.get(student.departmentId)?.name : undefined) ??
        student?.departmentId ??
        "—",
      cohortCode:
        (student ? directory.cohorts.get(student.cohortId)?.code : undefined) ??
        student?.cohortId ??
        "—",
      groupName:
        (student ? directory.groups.get(student.groupId)?.label : undefined) ??
        student?.groupId ??
        "—",
      roomName: room?.label ?? row.roomId,
      roomCapacity: room?.capacity ?? 0,
    };
  });

  return attachJury(db, base, directory);
}

export async function getDefense(db: Database, id: string): Promise<DefenseRow | null> {
  const rows = await listDefenses(db, { defenseId: id });
  return rows[0] ?? null;
}

export async function eligibleAssignments(db: Database) {
  const dossiers = await listDossiers(db, { complete: true });
  if (dossiers.length === 0) return [];
  const existing = await db
    .select({ assignmentId: defenses.assignmentId })
    .from(defenses)
    .where(ne(defenses.status, "CANCELLED"));
  const taken = new Set(existing.map((row) => row.assignmentId));
  return dossiers.filter((dossier) => !taken.has(dossier.id));
}

export async function juryCandidates(supervisorId: string) {
  const [teachers, departments] = await Promise.all([
    listTeachers(),
    listDepartments(),
  ]);
  const departmentById = new Map(
    departments.map((department) => [department.id, department]),
  );
  return teachers
    .filter((teacher) => teacher.active && teacher.id !== supervisorId)
    .map((teacher) => ({
      id: teacher.id,
      firstName: teacher.firstName,
      lastName: teacher.lastName,
      department:
        departmentById.get(teacher.departmentId)?.name ?? teacher.departmentId,
    }))
    .sort((a, b) => a.lastName.localeCompare(b.lastName));
}

export async function activeRooms(): Promise<
  Array<Pick<Room, "id" | "capacity"> & { name: string }>
> {
  const rooms = await fetchActiveRooms();
  return rooms
    .map((room) => ({ id: room.id, name: room.label, capacity: room.capacity }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function scheduleDefense(
  db: Database,
  actor: SessionUser,
  input: {
    assignmentId: string;
    date: string;
    startTime: string;
    endTime: string;
    roomId: string;
    juryIds: string[];
    presidentId: string;
    notes?: string;
  },
): Promise<{ id: string }> {
  if (actor.role !== "ADMIN") {
    throw new DomainError("FORBIDDEN", "Seule l'administration peut programmer");
  }

  const rows = await db
    .select({ assignment: assignments, subject: subjects })
    .from(assignments)
    .innerJoin(subjects, eq(subjects.id, assignments.subjectId))
    .where(eq(assignments.id, input.assignmentId))
    .limit(1);
  const row = rows[0];
  if (!row || row.assignment.status === "CANCELLED") {
    throw new DomainError("NOT_FOUND", "Affectation introuvable");
  }

  const dossierDocs = await db
    .select({ kind: documents.kind })
    .from(documents)
    .where(and(eq(documents.subjectId, row.subject.id), eq(documents.isLive, true)));
  if (!dossierState(dossierDocs.map((doc) => doc.kind)).complete) {
    throw new DomainError(
      "NOT_FOUND",
      "Le dossier doit contenir les trois documents obligatoires avant la programmation",
    );
  }

  const room = await getRoom(input.roomId);
  if (!room || !room.active) {
    throw new DomainError("NOT_FOUND", "Salle introuvable ou inactive");
  }

  const teachers = await listTeachers();
  const teacherIds = new Set(teachers.filter((teacher) => teacher.active).map((teacher) => teacher.id));
  if (input.juryIds.some((id) => !teacherIds.has(id))) {
    throw new DomainError(
      "INVALID_JURY",
      "Un membre du jury n'est pas un enseignant actif du référentiel",
    );
  }

  assertStringSlot(input);
  assertJuryComposition({
    memberIds: input.juryIds,
    presidentId: input.presidentId,
    supervisorId: row.subject.teacherId,
  });

  const sameDay = await db
    .select({
      id: defenses.id,
      roomId: defenses.roomId,
      startTime: defenses.startTime,
      endTime: defenses.endTime,
      studentId: assignments.studentId,
      supervisorId: subjects.teacherId,
    })
    .from(defenses)
    .innerJoin(assignments, eq(assignments.id, defenses.assignmentId))
    .innerJoin(subjects, eq(subjects.id, assignments.subjectId))
    .where(and(eq(defenses.date, input.date), ne(defenses.status, "CANCELLED")));

  const juryRows = sameDay.length
    ? await db
        .select({ defenseId: juryMembers.defenseId, teacherId: juryMembers.teacherId })
        .from(juryMembers)
        .where(inArray(juryMembers.defenseId, sameDay.map((defense) => defense.id)))
    : [];

  const existing: ExistingDefense[] = sameDay.map((defense) => ({
    id: defense.id,
    roomId: defense.roomId,
    startTime: defense.startTime,
    endTime: defense.endTime,
    juryIds: juryRows
      .filter((member) => member.defenseId === defense.id)
      .map((member) => member.teacherId),
    studentId: defense.studentId,
    supervisorId: defense.supervisorId,
  }));

  assertNoConflicts(
    {
      id: "new",
      roomId: input.roomId,
      startTime: input.startTime,
      endTime: input.endTime,
      juryIds: input.juryIds,
      studentId: row.assignment.studentId,
      supervisorId: row.subject.teacherId,
    },
    existing,
  );

  const created = await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    const inserted = await tx
      .insert(defenses)
      .values({
        assignmentId: input.assignmentId,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        roomId: input.roomId,
        status: "SCHEDULED",
        notes: input.notes?.trim() || null,
        createdBy: actor.userId,
      })
      .returning({ id: defenses.id });

    const defenseId = inserted[0].id;
    await tx.insert(juryMembers).values(
      input.juryIds.map((teacherId) => ({
        defenseId,
        teacherId,
        role: (teacherId === input.presidentId ? "PRESIDENT" : "MEMBER") as JuryRole,
      })),
    );

    await writeAudit(tx, {
      actorId: actor.userId,
      action: "DEFENSE_SCHEDULED",
      entityType: "defense",
      entityId: defenseId,
      summary: {
        assignmentId: input.assignmentId,
        date: input.date,
        startTime: input.startTime,
        roomId: input.roomId,
      },
    });

    const body = `Soutenance le ${input.date} de ${input.startTime} à ${input.endTime}, salle ${room.label}.`;
    await notify(tx, {
      userId: row.assignment.studentId,
      type: "DEFENSE_SCHEDULED",
      title: "Soutenance programmée",
      body,
      link: "/etudiant/soutenance",
    });
    await notify(tx, {
      userId: row.subject.teacherId,
      type: "DEFENSE_SCHEDULED",
      title: "Soutenance programmée",
      body: `Le dossier de ${row.subject.title} est programmé. ${body}`,
      link: "/enseignant/soutenances",
    });

    return inserted[0].id;
  });

  return { id: created };
}

function assertStringSlot(input: {
  date: string;
  startTime: string;
  endTime: string;
}): void {
  assertValidSlot(input.date, input.startTime, input.endTime);
}

export async function cancelDefense(
  db: Database,
  actor: SessionUser,
  defenseId: string,
  reason: string,
): Promise<void> {
  if (actor.role !== "ADMIN") {
    throw new DomainError("FORBIDDEN", "Seule l'administration peut annuler");
  }
  const rows = await db
    .select()
    .from(defenses)
    .where(eq(defenses.id, defenseId))
    .limit(1);
  if (!rows[0] || rows[0].status === "CANCELLED") {
    throw new DomainError("NOT_FOUND", "Soutenance introuvable");
  }

  await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    await tx
      .update(defenses)
      .set({ status: "CANCELLED", notes: reason.trim() })
      .where(eq(defenses.id, defenseId));
    await writeAudit(tx, {
      actorId: actor.userId,
      action: "DEFENSE_CANCELLED",
      entityType: "defense",
      entityId: defenseId,
      summary: { reason },
    });
  });
}

export async function markDefenseHeld(
  db: Database,
  actor: SessionUser,
  defenseId: string,
): Promise<void> {
  if (actor.role !== "ADMIN") {
    throw new DomainError("FORBIDDEN", "Seule l'administration peut mettre à jour");
  }
  const rows = await db
    .select()
    .from(defenses)
    .where(eq(defenses.id, defenseId))
    .limit(1);
  if (!rows[0] || rows[0].status !== "SCHEDULED") {
    throw new DomainError("NOT_FOUND", "Soutenance non programmée");
  }
  await db.transaction(async (trx) => {
    const tx = trx as unknown as Database;
    await tx
      .update(defenses)
      .set({ status: "HELD" })
      .where(eq(defenses.id, defenseId));
    await writeAudit(tx, {
      actorId: actor.userId,
      action: "DEFENSE_HELD",
      entityType: "defense",
      entityId: defenseId,
    });
  });
}

export async function uploadDefenseReport(
  db: Database,
  actor: SessionUser,
  input: {
    defenseId: string;
    decision: "ADMIS" | "ADMIS_RESERVES" | "ADJOURNE";
    grade: number;
    observations?: string;
    filename: string;
    mimeType: string;
    bytes: Uint8Array;
  },
): Promise<{ id: string }> {
  const rows = await db
    .select({
      defense: defenses,
      assignment: assignments,
      subject: subjects,
    })
    .from(defenses)
    .innerJoin(assignments, eq(assignments.id, defenses.assignmentId))
    .innerJoin(subjects, eq(subjects.id, assignments.subjectId))
    .where(eq(defenses.id, input.defenseId))
    .limit(1);
  const row = rows[0];
  if (!row) throw new DomainError("NOT_FOUND", "Soutenance introuvable");

  const president = await db
    .select({ teacherId: juryMembers.teacherId })
    .from(juryMembers)
    .where(
      and(
        eq(juryMembers.defenseId, input.defenseId),
        eq(juryMembers.role, "PRESIDENT"),
      ),
    )
    .limit(1);

  assertReportAllowed({
    status: row.defense.status,
    role: actor.role,
    isPresident: president[0]?.teacherId === actor.userId,
  });
  assertDocumentFile(input.mimeType, input.bytes.byteLength);

  const key = `documents/${row.subject.id}/defense-report-${Date.now()}.pdf`;
  await getStorage().put(key, input.bytes, input.mimeType);

  try {
    const reportId = await db.transaction(async (trx) => {
      const tx = trx as unknown as Database;
      const documentRow = await tx
        .insert(documents)
        .values({
          kind: "DEFENSE_REPORT",
          subjectId: row.subject.id,
          studentId: row.assignment.studentId,
          uploadedBy: actor.userId,
          filename: input.filename,
          mimeType: input.mimeType,
          sizeBytes: input.bytes.byteLength,
          storageKey: key,
          version: 1,
          isLive: true,
        })
        .returning({ id: documents.id });

      const reportRow = await tx
        .insert(defenseReports)
        .values({
          defenseId: input.defenseId,
          documentId: documentRow[0].id,
          authorId: actor.userId,
          decision: input.decision,
          grade: input.grade.toFixed(2),
          observations: input.observations?.trim() || null,
        })
        .returning({ id: defenseReports.id });

      await tx
        .update(defenses)
        .set({ status: "REPORT_SUBMITTED" })
        .where(eq(defenses.id, input.defenseId));

      await writeAudit(tx, {
        actorId: actor.userId,
        action: "DEFENSE_REPORT_UPLOADED",
        entityType: "defense",
        entityId: input.defenseId,
        summary: {
          decision: input.decision,
          grade: input.grade,
        },
      });

      await notify(tx, {
        userId: row.assignment.studentId,
        type: "REPORT_READY",
        title: "Rapport de soutenance disponible",
        body: `Le rapport de votre soutenance est consultable dans votre espace.`,
        link: "/etudiant/soutenance",
      });
      await notify(tx, {
        userId: row.subject.teacherId,
        type: "REPORT_READY",
        title: "Rapport de soutenance déposé",
        body: `Le rapport de ${row.subject.title} a été déposé.`,
        link: "/enseignant/soutenances",
      });

      return reportRow[0].id;
    });
    return { id: reportId };
  } catch (error) {
    await getStorage().delete(key);
    throw error;
  }
}

export async function defenseStats(db: Database) {
  const rows = await db
    .select({ status: defenses.status, value: count() })
    .from(defenses)
    .groupBy(defenses.status);
  const byStatus = new Map(rows.map((row) => [row.status, Number(row.value)]));
  return {
    scheduled: byStatus.get("SCHEDULED") ?? 0,
    held: byStatus.get("HELD") ?? 0,
    reported: byStatus.get("REPORT_SUBMITTED") ?? 0,
    total: rows.reduce((sum, row) => sum + Number(row.value), 0),
  };
}

export async function getDefenseReport(db: Database, defenseId: string) {
  const rows = await db
    .select({
      id: defenseReports.id,
      decision: defenseReports.decision,
      grade: defenseReports.grade,
      observations: defenseReports.observations,
      submittedAt: defenseReports.submittedAt,
      documentId: defenseReports.documentId,
      authorId: defenseReports.authorId,
      filename: documents.filename,
    })
    .from(defenseReports)
    .innerJoin(documents, eq(documents.id, defenseReports.documentId))
    .where(eq(defenseReports.defenseId, defenseId))
    .limit(1);
  const report = rows[0];
  if (!report) return null;
  const directory = await loadDirectory();
  const author = teacherNames(directory, report.authorId);
  return {
    id: report.id,
    decision: report.decision,
    grade: report.grade,
    observations: report.observations,
    submittedAt: report.submittedAt,
    documentId: report.documentId,
    filename: report.filename,
    authorFirstName: author.teacherFirstName,
    authorLastName: author.teacherLastName,
  };
}
