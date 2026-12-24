"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { DomainError } from "@/lib/domain/subjects";
import {
  applyToSubject,
  withdrawApplication,
} from "@/lib/services/applications";
import { applicationSchema } from "@/lib/validation/applications";
import { firstZodError } from "@/lib/validation/subject";
import { HOME_BY_ROLE } from "@/lib/navigation";

export async function applyAction(formData: FormData): Promise<void> {
  const actor = await currentUser();
  if (!actor) redirect("/connexion");
  if (actor.role !== "STUDENT") redirect(HOME_BY_ROLE[actor.role]);

  const parsed = applicationSchema.safeParse({
    subjectId: formData.get("subjectId"),
    motivation: formData.get("motivation") ?? "",
  });
  const subjectId = String(formData.get("subjectId") ?? "");
  const target = `/etudiant/sujets/${subjectId}`;

  if (!parsed.success) {
    redirect(`${target}?error=${encodeURIComponent(firstZodError(parsed.error))}`);
  }

  let error: string | null = null;
  try {
    await applyToSubject(await getDb(), actor, parsed.data);
  } catch (caught) {
    if (caught instanceof DomainError) error = caught.message;
    else throw caught;
  }

  if (error) redirect(`${target}?error=${encodeURIComponent(error)}`);

  revalidatePath("/etudiant/sujets");
  revalidatePath(target);
  revalidatePath("/etudiant/candidatures");
  revalidatePath("/etudiant");
  redirect(`${target}?ok=1`);
}

export async function withdrawAction(formData: FormData): Promise<void> {
  const actor = await currentUser();
  if (!actor) redirect("/connexion");
  if (actor.role !== "STUDENT") redirect(HOME_BY_ROLE[actor.role]);

  const applicationId = String(formData.get("applicationId") ?? "");
  let error: string | null = null;
  try {
    await withdrawApplication(await getDb(), actor, applicationId);
  } catch (caught) {
    if (caught instanceof DomainError) error = caught.message;
    else throw caught;
  }

  if (error) {
    redirect(`/etudiant/candidatures?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/etudiant/candidatures");
  revalidatePath("/etudiant");
  redirect("/etudiant/candidatures?ok=1");
}
