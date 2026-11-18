import { eq } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { users, type Role } from "@/lib/db/schema";
import { verifyPassword } from "./password";
import { consumeRateLimit, resetRateLimit } from "./rate-limit";

export type AuthenticatedUser = {
  userId: string;
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
};

export type LoginResult =
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; error: string; retryAfterSeconds?: number };

const GENERIC_ERROR = "Email ou mot de passe incorrect.";

export async function authenticate(
  db: Database,
  email: string,
  password: string,
): Promise<LoginResult> {
  const normalized = email.trim().toLowerCase();
  const key = `login:${normalized}`;
  const limit = await consumeRateLimit(db, key);

  if (!limit.allowed) {
    return {
      ok: false,
      error: "Trop de tentatives de connexion. Réessayez dans quelques minutes.",
      retryAfterSeconds: limit.retryAfterSeconds,
    };
  }

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, normalized))
    .limit(1);
  const user = rows[0];

  if (!user) {
    // Constant-ish work to avoid leaking existence through latency.
    await verifyPassword(password, "$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin");
    return { ok: false, error: GENERIC_ERROR };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid || !user.active) {
    return { ok: false, error: GENERIC_ERROR };
  }

  await resetRateLimit(db, key);

  return {
    ok: true,
    user: {
      userId: user.id,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    },
  };
}
