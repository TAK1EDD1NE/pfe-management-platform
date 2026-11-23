import { requirePage } from "@/lib/auth/guards";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePage("ADMIN");
  return <AppShell user={user}>{children}</AppShell>;
}
