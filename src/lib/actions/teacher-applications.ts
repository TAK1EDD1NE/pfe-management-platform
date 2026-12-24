"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { DomainError } from "@/lib/domain/subjects";
import { decideApplication } from "@/lib/services/applications";
import { firstZodError } from "@/lib/validation/subject";
import { applicationDecisionSchema } from "@/lib/validation/applications";
import { HOME_BY_ROLE } from "@/lib/navigation";

export async function decideApplicationAction(formData: FormData): Promise<void> {
  const actor = await currentUser();
  if (!actor) redirect("/connexion");
  if (actor.role !== "TEACHER") redirect(HOME_BY_ROLE[actor.role]);

  const parsed = applicationDecisionSchema.safeParse({
    applicationId: formData.get("applicationId"),
    decision: formData.get("decision"),
    note: formData.get("note") ?? "",
  });

  if (!parsed.success) {
    redirect(
      `/enseignant/candidatures?error=${encodeURIComponent(firstZodError(parsed.error))}`,
    );
  }

  let error: string | null = null;
  try {
    await decideApplication(await getDb(), actor, parsed.data);
  } catch (caught) {
    if (caught instanceof DomainError) error = caught.message;
    else throw caught;
  }

  if (error) {
    redirect(`/enseignant/candidatures?error=${encodeURIComponent(error)}`);
  }

  revalidatePath("/enseignant/candidatures");
  revalidatePath("/enseignant/etudiants");
  revalidatePath("/enseignant");
  revalidatePath("/admin/affectations");
  revalidatePath("/etudiant");
  redirect("/enseignant/candidatures?ok=1");
}
