"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { authenticate } from "@/lib/auth/login";
import { signInSession } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { HOME_BY_ROLE } from "@/lib/navigation";

const loginSchema = z.object({
  email: z.string().trim().min(1, "L'adresse email est obligatoire"),
  password: z.string().min(1, "Le mot de passe est obligatoire"),
});

export type LoginState = { error?: string };

export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  const result = await authenticate(
    await getDb(),
    parsed.data.email,
    parsed.data.password,
  );

  if (!result.ok) return { error: result.error };

  await signInSession(result.user);
  redirect(HOME_BY_ROLE[result.user.role]);
}
