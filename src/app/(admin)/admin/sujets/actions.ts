"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { DomainError } from "@/lib/domain/subjects";
import { reviewSubject } from "@/lib/services/subjects";
import {
  firstZodError,
  reviewSchema,
} from "@/lib/validation/subject";
import { HOME_BY_ROLE } from "@/lib/navigation";

export async function reviewSubjectAction(formData: FormData): Promise<void> {
  const actor = await currentUser();
  if (!actor) redirect("/connexion");
  if (actor.role !== "ADMIN") redirect(HOME_BY_ROLE[actor.role]);

  const subjectId = String(formData.get("subjectId") ?? "");
  const parsed = reviewSchema.safeParse({
    subjectId,
    decision: formData.get("decision"),
    comment: formData.get("comment") ?? "",
  });

  const target = `/admin/sujets/${subjectId}`;

  if (!parsed.success) {
    redirect(`${target}?error=${encodeURIComponent(firstZodError(parsed.error))}`);
  }

  let error: string | null = null;
  try {
    await reviewSubject(await getDb(), actor, parsed.data);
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

  revalidatePath("/admin");
  revalidatePath("/admin/sujets");
  revalidatePath(target);
  redirect(`${target}?ok=1`);
}
