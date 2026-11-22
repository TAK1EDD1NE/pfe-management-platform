import { eq } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { notifications, users, type NotificationType } from "@/lib/db/schema";

export type NotifyInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
};

export async function notify(
  db: Database,
  input: NotifyInput,
): Promise<void> {
  await db.insert(notifications).values({
    userId: input.userId,
    type: input.type,
    title: input.title,
    body: input.body,
    link: input.link,
  });
}

export async function notifyAdmins(
  db: Database,
  input: Omit<NotifyInput, "userId">,
): Promise<void> {
  const admins = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "ADMIN"));
  if (admins.length === 0) return;
  await db.insert(notifications).values(
    admins.map((admin) => ({
      userId: admin.id,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link,
    })),
  );
}
