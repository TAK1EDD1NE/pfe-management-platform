"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { DomainError } from "@/lib/domain/subjects";
import {
  cancelDefense,
  markDefenseHeld,
  scheduleDefense,
} from "@/lib/services/defenses";
import { defenseSchema } from "@/lib/validation/defenses";
import { firstZodError } from "@/lib/validation/subject";
import { HOME_BY_ROLE } from "@/lib/navigation";

export async function scheduleDefenseAction(formData: FormData): Promise<void> {
  const actor = await currentUser();
  if (!actor) redirect("/connexion");
  if (actor.role !== "ADMIN") redirect(HOME_BY_ROLE[actor.role]);

  const parsed = defenseSchema.safeParse({
    assignmentId: formData.get("assignmentId"),
    date: formData.get("date"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    roomId: formData.get("roomId"),
    jury1: formData.get("jury1"),
    jury2: formData.get("jury2"),
    jury3: formData.get("jury3"),
    presidentId: formData.get("presidentId"),
    notes: formData.get("notes") ?? "",
  });

  const back = "/admin/soutenances/nouvelle";
  if (!parsed.success) {
    redirect(`${back}?error=${encodeURIComponent(firstZodError(parsed.error))}`);
  }

  let error: string | null = null;
  let defenseId: string | null = null;
  try {
    const created = await scheduleDefense(await getDb(), actor, {
      assignmentId: parsed.data.assignmentId,
      date: parsed.data.date,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      roomId: parsed.data.roomId,
      juryIds: [parsed.data.jury1, parsed.data.jury2, parsed.data.jury3],
      presidentId: parsed.data.presidentId,
      notes: parsed.data.notes || undefined,
    });
    defenseId = created.id;
  } catch (caught) {
    if (caught instanceof DomainError) error = caught.message;
    else throw caught;
  }

  if (error) {
    redirect(`${back}?error=${encodeURIComponent(error)}`);
  }

  revalidatePath("/admin/soutenances");
  revalidatePath("/admin");
  revalidatePath("/etudiant/soutenance");
  redirect(`/admin/soutenances/${defenseId}?ok=1`);
}

export async function cancelDefenseAction(formData: FormData): Promise<void> {
  const actor = await currentUser();
  if (!actor) redirect("/connexion");
  if (actor.role !== "ADMIN") redirect(HOME_BY_ROLE[actor.role]);

  const defenseId = String(formData.get("defenseId") ?? "");
  const reason = String(formData.get("reason") ?? "");
  if (reason.trim().length < 5) {
    redirect(
      `/admin/soutenances/${defenseId}?error=${encodeURIComponent(
        "Le motif d'annulation est obligatoire",
      )}`,
    );
  }

  let error: string | null = null;
  try {
    await cancelDefense(await getDb(), actor, defenseId, reason);
  } catch (caught) {
    if (caught instanceof DomainError) error = caught.message;
    else throw caught;
  }
  if (error) {
    redirect(`/admin/soutenances/${defenseId}?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/admin/soutenances");
  revalidatePath(`/admin/soutenances/${defenseId}`);
  redirect(`/admin/soutenances/${defenseId}?ok=cancelled`);
}

export async function markHeldAction(formData: FormData): Promise<void> {
  const actor = await currentUser();
  if (!actor) redirect("/connexion");
  if (actor.role !== "ADMIN") redirect(HOME_BY_ROLE[actor.role]);

  const defenseId = String(formData.get("defenseId") ?? "");
  let error: string | null = null;
  try {
    await markDefenseHeld(await getDb(), actor, defenseId);
  } catch (caught) {
    if (caught instanceof DomainError) error = caught.message;
    else throw caught;
  }
  if (error) {
    redirect(`/admin/soutenances/${defenseId}?error=${encodeURIComponent(error)}`);
  }
  revalidatePath(`/admin/soutenances/${defenseId}`);
  redirect(`/admin/soutenances/${defenseId}?ok=held`);
}
