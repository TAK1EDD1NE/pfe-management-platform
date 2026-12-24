"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { DomainError } from "@/lib/domain/subjects";
import {
  createSubject,
  submitSubject,
  updateSubject,
} from "@/lib/services/subjects";
import { firstZodError, subjectSchema } from "@/lib/validation/subject";
import { ACADEMIC_YEAR } from "@/lib/config";
import { HOME_BY_ROLE } from "@/lib/navigation";

function parseForm(formData: FormData) {
  return subjectSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    problem: formData.get("problem"),
    objectives: formData.get("objectives"),
    technologies: formData.get("technologies"),
    skills: formData.get("skills"),
    conditions: formData.get("conditions") ?? "",
    capacity: formData.get("capacity"),
  });
}

export async function saveSubjectAction(formData: FormData): Promise<void> {
  const actor = await currentUser();
  if (!actor) redirect("/connexion");
  if (actor.role !== "TEACHER") redirect(HOME_BY_ROLE[actor.role]);

  const rawId = formData.get("id");
  const currentId = rawId ? String(rawId) : null;
  const intent = formData.get("intent") === "submit" ? "submit" : "draft";
  const backTo = currentId
    ? `/enseignant/sujets/${currentId}/modifier`
    : "/enseignant/sujets/nouveau";

  const parsed = parseForm(formData);
  if (!parsed.success) {
    redirect(`${backTo}?error=${encodeURIComponent(firstZodError(parsed.error))}`);
  }

  const db = await getDb();
  let subjectId = currentId;
  let error: string | null = null;

  try {
    if (subjectId) {
      await updateSubject(db, actor, subjectId, parsed.data);
    } else {
      const created = await createSubject(db, actor, parsed.data, ACADEMIC_YEAR);
      subjectId = created.id;
    }
    if (intent === "submit" && subjectId) {
      await submitSubject(db, actor, subjectId);
    }
  } catch (caught) {
    if (caught instanceof DomainError) {
      error = caught.message;
    } else {
      throw caught;
    }
  }

  if (error) {
    const target = subjectId ? `/enseignant/sujets/${subjectId}` : backTo;
    redirect(`${target}?error=${encodeURIComponent(error)}`);
  }

  revalidatePath("/enseignant");
  revalidatePath("/enseignant/sujets");
  revalidatePath("/admin/sujets");
  redirect(`/enseignant/sujets/${subjectId}?ok=1`);
}

export async function submitSubjectAction(formData: FormData): Promise<void> {
  const actor = await currentUser();
  if (!actor) redirect("/connexion");
  if (actor.role !== "TEACHER") redirect(HOME_BY_ROLE[actor.role]);

  const subjectId = String(formData.get("subjectId") ?? "");
  const target = `/enseignant/sujets/${subjectId}`;

  let error: string | null = null;
  try {
    await submitSubject(await getDb(), actor, subjectId);
  } catch (caught) {
    if (caught instanceof DomainError) {
      error = caught.message;
    } else {
      throw caught;
    }
  }

  if (error) {
    redirect(`${target}?error=${encodeURIComponent(error)}`);
  }

  revalidatePath("/enseignant");
  revalidatePath("/enseignant/sujets");
  revalidatePath(target);
  redirect(`${target}?ok=1`);
}
