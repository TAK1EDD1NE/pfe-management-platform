import { redirect } from "next/navigation";
import type { Role } from "@/lib/db/schema";
import { getSession, type SessionData } from "./session";
import { HOME_BY_ROLE } from "@/lib/navigation";

export type SessionUser = {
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

export async function currentUser(): Promise<SessionUser | null> {
  const session: SessionData = await getSession();
  if (
    !session.userId ||
    !session.role ||
    !session.firstName ||
    !session.lastName ||
    !session.email
  ) {
    return null;
  }
  return {
    userId: session.userId,
    role: session.role,
    firstName: session.firstName,
    lastName: session.lastName,
    email: session.email,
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
  if (!user) redirect("/login");
  if (roles.length > 0 && !roles.includes(user.role)) {
    redirect(HOME_BY_ROLE[user.role]);
  }
  return user;
}

export async function signInSession(user: SessionUser): Promise<void> {
  const session = await getSession();
  session.userId = user.userId;
  session.role = user.role;
  session.firstName = user.firstName;
  session.lastName = user.lastName;
  session.email = user.email;
  await session.save();
}

export async function signOutSession(): Promise<void> {
  const session = await getSession();
  session.destroy();
}
