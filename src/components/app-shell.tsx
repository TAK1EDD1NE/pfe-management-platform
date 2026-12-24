import { LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NavLink } from "@/components/nav-link";
import type { SessionUser } from "@/lib/auth/guards";
import { fr } from "@/lib/i18n/fr";
import { CURRENT_SPRINT, NAV_BY_ROLE } from "@/lib/navigation";

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const items = NAV_BY_ROLE[user.role].filter(
    (item) => item.sprint <= CURRENT_SPRINT,
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-slate-200 px-4">
          <span className="flex size-8 items-center justify-center rounded-md bg-blue-800 text-[11px] font-bold tracking-tight text-white">
            PFE
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">{fr.appName}</p>
            <p className="text-[11px] text-slate-500">Gestion des projets</p>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
          <p className="px-2.5 pt-2 pb-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            {fr.roles[user.role]}
          </p>
          {items.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>

        <div className="border-t border-slate-200 p-3">
          <div className="mb-2 flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
              {user.firstName[0]}
              {user.lastName[0]}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-medium text-slate-900">
                {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            </div>
          </div>
          <form method="post" action="/deconnexion">
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="w-full justify-start text-slate-600"
            >
              <LogOut className="size-3.5" />
              {fr.common.logout}
            </Button>
          </form>
        </div>
      </aside>

      <div className="md:pl-60">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-6">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-slate-900 md:hidden">
              {fr.appName}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="border-slate-200 text-slate-600">
              {fr.roles[user.role]}
            </Badge>
            <span className="hidden text-[13px] text-slate-600 sm:inline">
              {user.firstName} {user.lastName}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-3xl text-[13px] text-slate-500">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
