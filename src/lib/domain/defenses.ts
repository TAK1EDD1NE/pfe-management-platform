import { DomainError } from "./subjects";
import type { DefenseStatus } from "@/lib/db/schema";

export const DAY_START_MINUTES = 8 * 60;
export const DAY_END_MINUTES = 18 * 60;
export const JURY_SIZE = 3;

export function timeToMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function assertValidSlot(
  date: string,
  startTime: string,
  endTime: string,
  today: string = new Date().toISOString().slice(0, 10),
): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new DomainError("INVALID_SLOT", "Date de soutenance invalide");
  }
  if (date < today) {
    throw new DomainError("INVALID_SLOT", "La date de soutenance est passée");
  }
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (start === null || end === null) {
    throw new DomainError("INVALID_SLOT", "Créneau horaire invalide");
  }
  if (start >= end) {
    throw new DomainError(
      "INVALID_SLOT",
      "L'heure de fin doit être après l'heure de début",
    );
  }
  if (start < DAY_START_MINUTES || end > DAY_END_MINUTES) {
    throw new DomainError(
      "INVALID_SLOT",
      "Le créneau doit rester entre 08:00 et 18:00",
    );
  }
}

export function assertJuryComposition(input: {
  memberIds: string[];
  presidentId: string;
  supervisorId: string;
}): void {
  const unique = new Set(input.memberIds);
  if (input.memberIds.length !== JURY_SIZE || unique.size !== JURY_SIZE) {
    throw new DomainError(
      "INVALID_JURY",
      "Le jury doit être composé de trois enseignants distincts",
    );
  }
  if (!unique.has(input.presidentId)) {
    throw new DomainError(
      "INVALID_JURY",
      "Le président du jury doit faire partie des membres",
    );
  }
  if (unique.has(input.supervisorId)) {
    throw new DomainError(
      "INVALID_JURY",
      "L'encadrant ne peut pas être membre du jury de son propre projet",
    );
  }
}

export function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  const aStart = timeToMinutes(startA);
  const aEnd = timeToMinutes(endA);
  const bStart = timeToMinutes(startB);
  const bEnd = timeToMinutes(endB);
  if (aStart === null || aEnd === null || bStart === null || bEnd === null) {
    return false;
  }
  return aStart < bEnd && bStart < aEnd;
}

export type ExistingDefense = {
  id: string;
  roomId: string;
  startTime: string;
  endTime: string;
  juryIds: string[];
  studentId: string;
  supervisorId: string;
};

export type DefenseCandidate = ExistingDefense;

export function findConflicts(
  candidate: DefenseCandidate,
  existing: ExistingDefense[],
): string[] {
  const conflicts: string[] = [];
  for (const other of existing) {
    if (other.id === candidate.id) continue;
    if (!rangesOverlap(candidate.startTime, candidate.endTime, other.startTime, other.endTime)) {
      continue;
    }
    if (other.roomId === candidate.roomId) {
      conflicts.push("La salle est déjà occupée sur ce créneau");
    }
    const sharedJury = candidate.juryIds.filter((id) => other.juryIds.includes(id));
    if (sharedJury.length > 0) {
      conflicts.push("Un membre du jury est déjà mobilisé sur ce créneau");
    }
    if (other.studentId === candidate.studentId) {
      conflicts.push("L'étudiant a déjà une soutenance sur ce créneau");
    }
    if (other.supervisorId === candidate.supervisorId) {
      conflicts.push("L'encadrant est déjà mobilisé sur ce créneau");
    }
  }
  return Array.from(new Set(conflicts));
}

export function assertNoConflicts(
  candidate: DefenseCandidate,
  existing: ExistingDefense[],
): void {
  const conflicts = findConflicts(candidate, existing);
  if (conflicts.length > 0) {
    throw new DomainError("CONFLICT", conflicts.join(" · "));
  }
}

export function assertReportAllowed(input: {
  status: DefenseStatus;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  isPresident: boolean;
}): void {
  if (input.status !== "SCHEDULED" && input.status !== "HELD") {
    throw new DomainError(
      "FORBIDDEN",
      "Le rapport ne peut être déposé que pour une soutenance programmée ou réalisée",
    );
  }
  if (input.role === "ADMIN") return;
  if (input.role === "TEACHER" && input.isPresident) return;
  throw new DomainError(
    "FORBIDDEN",
    "Seul le président du jury ou l'administration peut déposer le rapport",
  );
}
