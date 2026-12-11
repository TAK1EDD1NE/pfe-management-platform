import type { DocumentKind } from "@/lib/db/schema";
import { DomainError } from "./subjects";

export const MAX_DOCUMENT_BYTES = 15 * 1024 * 1024;
export const PDF_MIME = "application/pdf";

export const REQUIRED_KINDS = [
  "AUTHORIZATION",
  "THESIS",
  "PLAGIARISM",
] as const;

export type RequiredKind = (typeof REQUIRED_KINDS)[number];

export const DOCUMENT_LABELS: Record<DocumentKind, string> = {
  AUTHORIZATION: "Autorisation de soutenance",
  THESIS: "Mémoire final",
  PLAGIARISM: "Rapport de plagiat",
  DEFENSE_REPORT: "Rapport de soutenance",
};

export type DossierState = {
  complete: boolean;
  present: RequiredKind[];
  missing: RequiredKind[];
};

export function dossierState(liveKinds: DocumentKind[]): DossierState {
  const present = REQUIRED_KINDS.filter((kind) => liveKinds.includes(kind));
  const missing = REQUIRED_KINDS.filter((kind) => !liveKinds.includes(kind));
  return { complete: missing.length === 0, present, missing };
}

export function assertDocumentFile(mimeType: string, sizeBytes: number): void {
  if (sizeBytes <= 0) {
    throw new DomainError("INVALID_FILE", "Le fichier est vide");
  }
  if (sizeBytes > MAX_DOCUMENT_BYTES) {
    throw new DomainError(
      "INVALID_FILE",
      "Le fichier dépasse la taille maximale de 15 Mo",
    );
  }
  if (mimeType !== PDF_MIME) {
    throw new DomainError("INVALID_FILE", "Seuls les fichiers PDF sont acceptés");
  }
}

export function assertUploadAllowed(input: {
  kind: DocumentKind;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  isSupervisor: boolean;
  isOwnerStudent: boolean;
}): void {
  if (!REQUIRED_KINDS.includes(input.kind as RequiredKind)) {
    throw new DomainError(
      "FORBIDDEN",
      "Ce type de document ne se dépose pas depuis cet écran",
    );
  }
  if (input.kind === "AUTHORIZATION") {
    if (input.role !== "TEACHER" || !input.isSupervisor) {
      throw new DomainError(
        "FORBIDDEN",
        "Seul l'enseignant encadrant peut déposer l'autorisation de soutenance",
      );
    }
    return;
  }
  if (input.role !== "STUDENT" || !input.isOwnerStudent) {
    throw new DomainError(
      "FORBIDDEN",
      "Seul l'étudiant concerné peut déposer ce document",
    );
  }
}

export function assertDownloadAllowed(input: {
  role: "ADMIN" | "TEACHER" | "STUDENT";
  isSupervisor: boolean;
  isOwnerStudent: boolean;
}): void {
  if (input.role === "ADMIN") return;
  if (input.role === "TEACHER" && input.isSupervisor) return;
  if (input.role === "STUDENT" && input.isOwnerStudent) return;
  throw new DomainError("FORBIDDEN", "Vous n'avez pas accès à ce document");
}
