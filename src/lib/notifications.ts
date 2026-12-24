import type { Database } from "@/lib/db";
import { notifications, type NotificationType } from "@/lib/db/schema";

export type NotifyInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
};

/** Notification in-app du module (stockée dans la table `notifications` du module PFE). */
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

/**
 * Destinataires « administration » : le socle P1 ne donne pas la liste des comptes
 * d'administration à un module, la notification est donc adressée au rôle collectif
 * `administration` (voir docs/socle-estin.md — le service de notifications du noyau P2
 * pourra porter ce cas quand il sera déployé).
 */
export const ADMIN_RECIPIENT = "administration";

export async function notifyAdmins(
  db: Database,
  input: Omit<NotifyInput, "userId">,
): Promise<void> {
  await db.insert(notifications).values({
    userId: ADMIN_RECIPIENT,
    type: input.type,
    title: input.title,
    body: input.body,
    link: input.link,
  });
}
