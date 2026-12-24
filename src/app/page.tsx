import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/guards";
import { HOME_BY_ROLE } from "@/lib/navigation";

export default async function HomePage() {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  redirect(HOME_BY_ROLE[user.role]);
}
