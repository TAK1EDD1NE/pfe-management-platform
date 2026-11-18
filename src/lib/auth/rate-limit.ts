import { eq } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { rateLimits } from "@/lib/db/schema";

export const LOGIN_LIMIT = 10;
export const LOGIN_WINDOW_SECONDS = 15 * 60;

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

/**
 * Fixed-window counter stored in Postgres so every serverless instance shares
 * it. Used to blunt credential stuffing on the login form.
 */
export async function consumeRateLimit(
  db: Database,
  key: string,
  limit: number = LOGIN_LIMIT,
  windowSeconds: number = LOGIN_WINDOW_SECONDS,
  now: Date = new Date(),
): Promise<RateLimitResult> {
  const rows = await db
    .select()
    .from(rateLimits)
    .where(eq(rateLimits.key, key))
    .limit(1);
  const row = rows[0];
  const windowMs = windowSeconds * 1000;

  if (!row || now.getTime() - row.windowStart.getTime() >= windowMs) {
    await db
      .insert(rateLimits)
      .values({ key, count: 1, windowStart: now })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: { count: 1, windowStart: now },
      });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (row.count >= limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(
        (row.windowStart.getTime() + windowMs - now.getTime()) / 1000,
      ),
    );
    return { allowed: false, retryAfterSeconds };
  }

  await db
    .update(rateLimits)
    .set({ count: row.count + 1 })
    .where(eq(rateLimits.key, key));
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function resetRateLimit(
  db: Database,
  key: string,
): Promise<void> {
  await db.delete(rateLimits).where(eq(rateLimits.key, key));
}
