"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { DomainError } from "@/lib/domain/subjects";
import { cancelAssignment } from "@/lib/services/applications";
import { firstZodError } from "@/lib/validation/subject";
import { cancelAssignmentSchema } from "@/lib/validation/applications";
import { HOME_BY_ROLE } from "@/lib/navigation";

export async function cancelAssignmentAction(formData: FormData): Promise<void> {
  const actor = await currentUser();
  if (!actor) redirect("/connexion");
  if (actor.role !== "ADMIN") redirect(HOME_BY_ROLE[actor.role]);

  const parsed = cancelAssignmentSchema.safeParse({
    assignmentId: formData.get("assignmentId"),
    reason: formData.get("reason") ?? "",
  });

  if (!parsed.success) {
    redirect(
      `/admin/affectations?error=${encodeURIComponent(firstZodError(parsed.error))}`,
    );
  }

  let error: string | null = null;
  try {
    await cancelAssignment(await getDb(), actor, parsed.data);
  } catch (caught) {
    if (caught instanceof DomainError) error = caught.message;
    else throw caught;
  }

  if (error) {
    redirect(`/admin/affectations?error=${encodeURIComponent(error)}`);
  }

  revalidatePath("/admin/affectations");
  revalidatePath("/admin/etudiants");
  revalidatePath("/admin");
  redirect("/admin/affectations?ok=1");
}
