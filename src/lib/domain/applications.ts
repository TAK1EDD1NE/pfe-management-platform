import { DomainError } from "./subjects";
import type { ApplicationStatus } from "@/lib/db/schema";

export type ApplyContext = {
  subjectStatus: string;
  capacity: number;
  usedSeats: number;
  hasLiveAssignment: boolean;
  existingApplicationStatus?: ApplicationStatus | null;
};

export function assertCanApply(context: ApplyContext): void {
  if (context.subjectStatus !== "APPROVED") {
    throw new DomainError(
      "SUBJECT_NOT_OPEN",
      "Ce sujet n'est pas ouvert aux candidatures",
    );
  }
  if (context.existingApplicationStatus === "PENDING") {
    throw new DomainError(
      "ALREADY_APPLIED",
      "Vous avez déjà une candidature en attente sur ce sujet",
    );
  }
  if (context.hasLiveAssignment) {
    throw new DomainError(
      "ALREADY_ASSIGNED",
      "Vous avez déjà une affectation définitive",
    );
  }
  if (context.usedSeats >= context.capacity) {
    throw new DomainError("NO_SEATS", "Ce sujet est complet");
  }
}

export function assertApplicationPending(status: ApplicationStatus): void {
  if (status !== "PENDING") {
    throw new DomainError(
      "APPLICATION_NOT_PENDING",
      "Cette candidature a déjà été traitée",
    );
  }
}

export function assertSeatAvailable(capacity: number, usedSeats: number): void {
  if (usedSeats >= capacity) {
    throw new DomainError("NO_SEATS", "La capacité du sujet est atteinte");
  }
}
