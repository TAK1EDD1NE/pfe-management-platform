import { requirePage } from "@/lib/auth/guards";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePage("TEACHER");
  return <AppShell user={user}>{children}</AppShell>;
}
