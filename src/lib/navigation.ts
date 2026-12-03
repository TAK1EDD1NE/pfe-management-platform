import type { Role } from "@/lib/db/schema";

export const HOME_BY_ROLE: Record<Role, string> = {
  ADMIN: "/admin",
  TEACHER: "/enseignant",
  STUDENT: "/etudiant",
};

export type NavIcon =
  | "dashboard"
  | "topics"
  | "assignments"
  | "folders"
  | "defenses"
  | "reports"
  | "students"
  | "teachers"
  | "journal"
  | "settings"
  | "applications"
  | "project";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIcon;
  /** Sprint in which the screen ships; the shell hides later ones. */
  sprint: number;
};

/** Bumped at the end of each sprint. */
export const CURRENT_SPRINT = 2;

export const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  ADMIN: [
    { href: "/admin", label: "Tableau de bord", icon: "dashboard", sprint: 1 },
    { href: "/admin/sujets", label: "Sujets de PFE", icon: "topics", sprint: 1 },
    {
      href: "/admin/affectations",
      label: "Affectations",
      icon: "assignments",
      sprint: 2,
    },
    { href: "/admin/dossiers", label: "Dossiers", icon: "folders", sprint: 2 },
    {
      href: "/admin/soutenances",
      label: "Soutenances",
      icon: "defenses",
      sprint: 3,
    },
    { href: "/admin/rapports", label: "Rapports", icon: "reports", sprint: 3 },
    { href: "/admin/etudiants", label: "Étudiants", icon: "students", sprint: 2 },
    {
      href: "/admin/enseignants",
      label: "Enseignants",
      icon: "teachers",
      sprint: 1,
    },
    { href: "/admin/journal", label: "Journal d'audit", icon: "journal", sprint: 1 },
    {
      href: "/admin/parametres",
      label: "Paramètres",
      icon: "settings",
      sprint: 3,
    },
  ],
  TEACHER: [
    { href: "/enseignant", label: "Vue d'ensemble", icon: "dashboard", sprint: 1 },
    { href: "/enseignant/sujets", label: "Mes sujets", icon: "topics", sprint: 1 },
    {
      href: "/enseignant/candidatures",
      label: "Candidatures",
      icon: "applications",
      sprint: 2,
    },
    {
      href: "/enseignant/etudiants",
      label: "Mes étudiants",
      icon: "students",
      sprint: 2,
    },
    {
      href: "/enseignant/soutenances",
      label: "Soutenances",
      icon: "defenses",
      sprint: 3,
    },
  ],
  STUDENT: [
    { href: "/etudiant", label: "Vue d'ensemble", icon: "dashboard", sprint: 1 },
    {
      href: "/etudiant/sujets",
      label: "Sujets disponibles",
      icon: "topics",
      sprint: 2,
    },
    {
      href: "/etudiant/candidatures",
      label: "Mes candidatures",
      icon: "applications",
      sprint: 2,
    },
    { href: "/etudiant/projet", label: "Mon projet", icon: "project", sprint: 2 },
    {
      href: "/etudiant/soutenance",
      label: "Ma soutenance",
      icon: "defenses",
      sprint: 3,
    },
  ],
};

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administration",
  TEACHER: "Enseignant",
  STUDENT: "Étudiant",
};
