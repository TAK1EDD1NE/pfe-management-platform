import { redirect } from "next/navigation";
import type { Role } from "@/lib/db/schema";
import { getCurrentUser } from "@/lib/estin/identity/web/next";
import type { AuthenticatedUser } from "@/lib/estin/identity";
import { HOME_BY_ROLE } from "@/lib/navigation";

export type SessionUser = {
  /** Identifiant de la personne du socle P1/P2 (`etu-0083`, `ens-0010`, `adm-0001`…). */
  userId: string;
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
};

export type AuthErrorCode = "UNAUTHENTICATED" | "FORBIDDEN";

export class AuthError extends Error {
  constructor(readonly code: AuthErrorCode) {
    super(code);
    this.name = "AuthError";
  }
}

/**
 * Rôles du socle P1 → rôles de l'application. Un compte sans rôle du socle n'entre pas
 * (principe « fermé par défaut ») ; `department-head` est un enseignant pour le module PFE.
 */
export function roleFor(user: AuthenticatedUser): Role | null {
  if (user.roles.includes("administration")) return "ADMIN";
  if (user.roles.includes("teacher") || user.roles.includes("department-head")) {
    return "TEACHER";
  }
  if (user.roles.includes("student")) return "STUDENT";
  return null;
}

function splitName(user: AuthenticatedUser): { firstName: string; lastName: string } {
  const parts = user.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) {
    return { firstName: user.name.trim(), lastName: "" };
  }
  return {
    firstName: parts.slice(0, -1).join(" "),
    lastName: parts[parts.length - 1] ?? "",
  };
}

/** Session Keycloak (cookie chiffré du socle) → utilisateur applicatif ; `null` si fermé. */
export async function currentUser(): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const role = roleFor(user);
  if (!role) return null;
  const { firstName, lastName } = splitName(user);
  return {
    userId: user.personId,
    role,
    firstName,
    lastName,
    email: user.email ?? "",
  };
}

/** Server actions and route handlers: throw so the caller can answer 401/403. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new AuthError("UNAUTHENTICATED");
  if (roles.length > 0 && !roles.includes(user.role)) {
    throw new AuthError("FORBIDDEN");
  }
  return user;
}

/** Server components: redirect instead of rendering an error. */
export async function requirePage(...roles: Role[]): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  if (roles.length > 0 && !roles.includes(user.role)) {
    redirect(HOME_BY_ROLE[user.role]);
  }
  return user;
}
