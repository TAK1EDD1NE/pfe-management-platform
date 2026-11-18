"use server";

import { redirect } from "next/navigation";
import { signOutSession } from "./guards";

export async function logoutAction(): Promise<void> {
  await signOutSession();
  redirect("/login");
}
