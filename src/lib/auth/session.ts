import { cookies } from "next/headers";
import { getIronSession, type SessionOptions } from "iron-session";
import type { Role } from "@/lib/db/schema";
import { SESSION_COOKIE } from "./constants";

export type SessionData = {
  userId?: string;
  role?: Role;
  firstName?: string;
  lastName?: string;
  email?: string;
};

export const SESSION_TTL_SECONDS = 60 * 60 * 8;

export const sessionOptions: SessionOptions = {
  password:
    process.env.SESSION_SECRET ?? "dev-session-secret-change-me-0123456789abcdef",
  cookieName: SESSION_COOKIE,
  ttl: SESSION_TTL_SECONDS,
  cookieOptions: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  },
};

export async function getSession() {
  const store = await cookies();
  return getIronSession<SessionData>(store, sessionOptions);
}
