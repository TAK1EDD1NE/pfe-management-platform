import { and, desc, eq, inArray } from "drizzle-orm";
import type { Database } from "@/lib/db";
import {
  assignments,
  documents,
  subjects,
  type DocumentKind,
  type DocumentRow,
} from "@/lib/db/schema";
import type { SessionUser } from "@/lib/auth/guards";
import {
  DOCUMENT_LABELS,
  assertDocumentFile,
  assertDownloadAllowed,
  assertUploadAllowed,
  dossierState,
  type DossierState,
} from "@/lib/domain/documents";
import { DomainError } from "@/lib/domain/subjects";
import { getStorage } from "@/lib/storage";
import { writeAudit } from "@/lib/audit";
import { notify, notifyAdmins } from "@/lib/notifications";
import {
  getLiveAssignment,
  listAssignments,
  type AssignmentRow,
} from "./applications";

export type DossierDocument = {
  id: string;
  kind: DocumentKind;
  filename: string;
  sizeBytes: number;
  version: number;
  uploadedAt: Date;
  uploadedBy: string;
};

export type DossierRow = AssignmentRow & {
  documents: DossierDocument[];
  dossier: DossierState;
};

export async function uploadDocument(
  db: Database,
  actor: SessionUser,
  input: {
    assignmentId: string;
    kind: DocumentKind;
    filename: string;
    mimeType: string;
    bytes: Uint8Array;
  },
): Promise<{ id: string }> {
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

  assertUploadAllowed({
    kind: input.kind,
    role: actor.role,
    isSupervisor: row.subject.teacherId === actor.userId,
    isOwnerStudent: row.assignment.studentId === actor.userId,
  });
  assertDocumentFile(input.mimeType, input.bytes.byteLength);

  const liveRows = await db
    .select()
    .from(documents)
    .where(
      and(
        eq(documents.subjectId, row.subject.id),
        eq(documents.isLive, true),
      ),
    );
  const previous = liveRows.find((doc) => doc.kind === input.kind) ?? null;
  const version = (previous?.version ?? 0) + 1;
  const key = `documents/${row.subject.id}/${input.kind.toLowerCase()}-v${version}-${Date.now()}.pdf`;

  await getStorage().put(key, input.bytes, input.mimeType);

  let documentId: string;
  try {
    documentId = await db.transaction(async (trx) => {
      const tx = trx as unknown as Database;

      if (previous) {
        await tx
          .update(documents)
          .set({ isLive: false })
          .where(eq(documents.id, previous.id));
      }

      const inserted = await tx
        .insert(documents)
        .values({
          kind: input.kind,
          subjectId: row.subject.id,
          studentId: row.assignment.studentId,
          uploadedBy: actor.userId,
          filename: input.filename,
          mimeType: input.mimeType,
          sizeBytes: input.bytes.byteLength,
          storageKey: key,
          version,
          supersedesId: previous?.id ?? null,
          isLive: true,
        })
        .returning({ id: documents.id });

      await writeAudit(tx, {
        actorId: actor.userId,
        action: "DOCUMENT_UPLOADED",
        entityType: "document",
        entityId: inserted[0].id,
        summary: {
          kind: input.kind,
          subjectId: row.subject.id,
          version,
          filename: input.filename,
        },
      });

      const kinds = Array.from(
        new Set<DocumentKind>([...liveRows.map((doc) => doc.kind), input.kind]),
      );
      const state = dossierState(kinds);

      if (input.kind === "AUTHORIZATION") {
        await notify(tx, {
          userId: row.assignment.studentId,
          type: "DOCUMENT_MISSING",
          title: "Autorisation de soutenance déposée",
          body: `Votre encadrant a déposé l'autorisation de soutenance. Déposez votre mémoire et votre rapport de plagiat.`,
          link: "/etudiant/projet",
        });
      } else if (state.complete) {
        await notify(tx, {
          userId: row.subject.teacherId,
          type: "DOCUMENT_MISSING",
          title: "Dossier complet",
          body: `Le dossier de ${input.filename} est complet : autorisation, mémoire et rapport de plagiat.`,
          link: "/enseignant/etudiants",
        });
        await notifyAdmins(tx, {
          type: "DOCUMENT_MISSING",
          title: "Dossier complet à programmer",
          body: `Le dossier du sujet « ${row.subject.title} » est prêt pour la soutenance.`,
          link: "/admin/dossiers",
        });
      } else {
        await notify(tx, {
          userId: row.subject.teacherId,
          type: "DOCUMENT_MISSING",
          title: "Document déposé",
          body: `${DOCUMENT_LABELS[input.kind]} déposé.`,
          link: "/enseignant/etudiants",
        });
      }

      return inserted[0].id;
    });
  } catch (error) {
    await getStorage().delete(key);
    throw error;
  }

  return { id: documentId };
}

export async function listDossiers(
  db: Database,
  filter: {
    assignmentId?: string;
    teacherId?: string;
    q?: string;
    complete?: boolean;
  } = {},
): Promise<DossierRow[]> {
  const assignmentsRows = await listAssignments(db, {
    assignmentId: filter.assignmentId,
    teacherId: filter.teacherId,
    q: filter.q,
    limit: 1000,
  });
  if (assignmentsRows.length === 0) return [];

  const subjectIds = Array.from(
    new Set(assignmentsRows.map((row) => row.subjectId)),
  );
  const docRows = await db
    .select()
    .from(documents)
    .where(
      and(eq(documents.isLive, true), inArray(documents.subjectId, subjectIds)),
    )
    .orderBy(desc(documents.uploadedAt));

  const bySubject = new Map<string, DocumentRow[]>();
  for (const doc of docRows) {
    const list = bySubject.get(doc.subjectId) ?? [];
    list.push(doc);
    bySubject.set(doc.subjectId, list);
  }

  return assignmentsRows
    .map((assignment) => {
      const docs = bySubject.get(assignment.subjectId) ?? [];
      const dossier = dossierState(docs.map((doc) => doc.kind));
      return {
        ...assignment,
        documents: docs.map((doc) => ({
          id: doc.id,
          kind: doc.kind,
          filename: doc.filename,
          sizeBytes: doc.sizeBytes,
          version: doc.version,
          uploadedAt: doc.uploadedAt,
          uploadedBy: doc.uploadedBy,
        })),
        dossier,
      };
    })
    .filter((row) =>
      filter.complete === undefined ? true : row.dossier.complete === filter.complete,
    );
}

export async function getDossier(
  db: Database,
  assignmentId: string,
): Promise<DossierRow | null> {
  const rows = await listDossiers(db, { assignmentId });
  return rows[0] ?? null;
}

export async function getStudentProject(db: Database, studentId: string) {
  const assignment = await getLiveAssignment(db, studentId);
  if (!assignment) return null;
  return getDossier(db, assignment.id);
}

export async function getDocumentForDownload(
  db: Database,
  user: SessionUser,
  documentId: string,
): Promise<{ document: DocumentRow; isLive: boolean }> {
  const rows = await db
    .select({ document: documents, subject: subjects })
    .from(documents)
    .innerJoin(subjects, eq(subjects.id, documents.subjectId))
    .where(eq(documents.id, documentId))
    .limit(1);
  const row = rows[0];
  if (!row) throw new DomainError("NOT_FOUND", "Document introuvable");

  assertDownloadAllowed({
    role: user.role,
    isSupervisor: row.subject.teacherId === user.userId,
    isOwnerStudent: row.document.studentId === user.userId,
  });

  return { document: row.document, isLive: row.document.isLive };
}

export async function dossierStats(db: Database) {
  const rows = await listDossiers(db);
  const complete = rows.filter((row) => row.dossier.complete).length;
  return {
    total: rows.length,
    complete,
    incomplete: rows.length - complete,
  };
}
