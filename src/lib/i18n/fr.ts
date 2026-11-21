import type {
  ApplicationStatus,
  AssignmentStatus,
  DefenseStatus,
  Role,
  SubjectStatus,
} from "@/lib/db/schema";

export const fr = {
  appName: "PFE ESTIN",
  appTagline: "Plateforme de gestion des projets de fin d'études",
  establishment: "École supérieure en sciences et technologies de l'informatique",
  roles: {
    ADMIN: "Administration",
    TEACHER: "Enseignant",
    STUDENT: "Étudiant",
  } satisfies Record<Role, string>,
  roleDescriptions: {
    ADMIN: "Validation des sujets, suivi des affectations, dossiers et soutenances.",
    TEACHER: "Proposition des sujets, examen des candidatures et encadrement.",
    STUDENT: "Consultation des sujets, candidatures et dépôt des documents.",
  } satisfies Record<Role, string>,
  statuses: {
    DRAFT: "Brouillon",
    SUBMITTED: "Soumis",
    UNDER_REVIEW: "En cours de vérification",
    CHANGES_REQUESTED: "À modifier",
    APPROVED: "Validé",
    REFUSED: "Refusé",
    CLOSED: "Clôturé",
  } satisfies Record<SubjectStatus, string>,
  applicationStatuses: {
    PENDING: "En attente",
    ACCEPTED: "Acceptée",
    REFUSED: "Refusée",
    WITHDRAWN: "Retirée",
  } satisfies Record<ApplicationStatus, string>,
  assignmentStatuses: {
    ASSIGNED: "Affecté",
    VALIDATED: "Validé",
    CANCELLED: "Annulé",
  } satisfies Record<AssignmentStatus, string>,
  defenseStatuses: {
    SCHEDULED: "Programmée",
    HELD: "Réalisée",
    REPORT_SUBMITTED: "Rapport déposé",
    CANCELLED: "Annulée",
  } satisfies Record<DefenseStatus, string>,
  common: {
    search: "Rechercher",
    filters: "Filtres",
    all: "Tous",
    save: "Enregistrer",
    cancel: "Annuler",
    back: "Retour",
    next: "Suivant",
    previous: "Précédent",
    actions: "Actions",
    details: "Détails",
    date: "Date",
    student: "Étudiant",
    teacher: "Enseignant",
    capacity: "Capacité",
    status: "Statut",
    title: "Titre",
    noResult: "Aucun résultat",
    loading: "Chargement…",
    required: "obligatoire",
    logout: "Déconnexion",
    page: "Page",
    of: "sur",
    yes: "Oui",
    no: "Non",
  },
} as const;

export function subjectStatusLabel(status: SubjectStatus): string {
  return fr.statuses[status];
}
