export const SUBJECT_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "CHANGES_REQUESTED",
  "APPROVED",
  "REFUSED",
  "CLOSED",
] as const;

export type SubjectStatus = (typeof SUBJECT_STATUSES)[number];
export type SubjectRole = "ADMIN" | "TEACHER" | "STUDENT";
export type ReviewDecision = "APPROVED" | "REFUSED" | "CHANGES_REQUESTED";

/** Statuses that consume a teacher's quota of 3 topics per year. */
export const OPEN_STATUSES: SubjectStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "CHANGES_REQUESTED",
  "APPROVED",
];

export const MAX_OPEN_SUBJECTS = 3;

const TRANSITIONS: Record<SubjectStatus, SubjectStatus[]> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["UNDER_REVIEW"],
  UNDER_REVIEW: ["APPROVED", "REFUSED", "CHANGES_REQUESTED"],
  CHANGES_REQUESTED: ["SUBMITTED"],
  APPROVED: ["CLOSED"],
  REFUSED: ["CLOSED"],
  CLOSED: [],
};

/** Which role may perform each transition. */
const ACTOR: Record<string, SubjectRole[]> = {
  "DRAFT->SUBMITTED": ["TEACHER"],
  "CHANGES_REQUESTED->SUBMITTED": ["TEACHER"],
  "SUBMITTED->UNDER_REVIEW": ["ADMIN"],
  "UNDER_REVIEW->APPROVED": ["ADMIN"],
  "UNDER_REVIEW->REFUSED": ["ADMIN"],
  "UNDER_REVIEW->CHANGES_REQUESTED": ["ADMIN"],
  "APPROVED->CLOSED": ["ADMIN"],
  "REFUSED->CLOSED": ["ADMIN"],
};

export type DomainErrorCode =
  | "INVALID_TRANSITION"
  | "FORBIDDEN"
  | "QUOTA_EXCEEDED"
  | "COMMENT_REQUIRED"
  | "UNKNOWN_STATUS"
  | "SUBJECT_NOT_OPEN"
  | "ALREADY_APPLIED"
  | "ALREADY_ASSIGNED"
  | "NO_SEATS"
  | "APPLICATION_NOT_PENDING"
  | "INVALID_FILE"
  | "INVALID_SLOT"
  | "INVALID_JURY"
  | "CONFLICT"
  | "NOT_FOUND";

export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export function isOpenStatus(status: SubjectStatus): boolean {
  return OPEN_STATUSES.includes(status);
}

export function nextStatuses(status: SubjectStatus): SubjectStatus[] {
  if (!(status in TRANSITIONS)) {
    throw new DomainError("UNKNOWN_STATUS", `Statut inconnu : ${status}`);
  }
  return TRANSITIONS[status];
}

export function assertTransition(
  from: SubjectStatus,
  to: SubjectStatus,
  role: SubjectRole,
): void {
  if (!TRANSITIONS[from]) {
    throw new DomainError("UNKNOWN_STATUS", `Statut inconnu : ${from}`);
  }
  if (!TRANSITIONS[from].includes(to)) {
    throw new DomainError(
      "INVALID_TRANSITION",
      `Transition impossible de ${from} vers ${to}`,
    );
  }
  const allowed = ACTOR[`${from}->${to}`] ?? [];
  if (!allowed.includes(role)) {
    throw new DomainError(
      "FORBIDDEN",
      `Le rôle ${role} ne peut pas effectuer cette action`,
    );
  }
}

export function assertTeacherQuota(openCount: number): void {
  if (openCount >= MAX_OPEN_SUBJECTS) {
    throw new DomainError(
      "QUOTA_EXCEEDED",
      `Un enseignant ne peut pas avoir plus de ${MAX_OPEN_SUBJECTS} sujets ouverts`,
    );
  }
}

export function assertReviewComment(
  decision: ReviewDecision,
  comment: string | null | undefined,
): void {
  if (
    (decision === "REFUSED" || decision === "CHANGES_REQUESTED") &&
    !(comment ?? "").trim()
  ) {
    throw new DomainError(
      "COMMENT_REQUIRED",
      "Un motif est obligatoire pour un refus ou une demande de modification",
    );
  }
}

export function canEditSubject(input: {
  status: SubjectStatus;
  role: SubjectRole;
  isOwner: boolean;
}): boolean {
  return (
    input.role === "TEACHER" &&
    input.isOwner &&
    (input.status === "DRAFT" || input.status === "CHANGES_REQUESTED")
  );
}
