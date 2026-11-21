"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  ClipboardList,
  FileCheck2,
  FolderKanban,
  FolderOpen,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  ListChecks,
  ScrollText,
  Settings,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavIcon, NavItem } from "@/lib/navigation";

const ICONS: Record<NavIcon, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  topics: ListChecks,
  assignments: ClipboardList,
  folders: FolderOpen,
  defenses: CalendarClock,
  reports: FileCheck2,
  students: GraduationCap,
  teachers: Users,
  journal: ScrollText,
  settings: Settings,
  applications: Inbox,
  project: FolderKanban,
};

export function NavLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const active =
    item.href === pathname ||
    (item.href !== "/admin" &&
      item.href !== "/enseignant" &&
      item.href !== "/etudiant" &&
      pathname.startsWith(`${item.href}/`)) ||
    (item.href !== "/" && pathname === item.href);
  const Icon = ICONS[item.icon];

  return (
    <Link
      href={item.href}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900",
        active && "bg-blue-50 text-blue-800 hover:bg-blue-50 hover:text-blue-800",
      )}
      aria-current={active ? "page" : undefined}
    >
      <Icon className="size-4 shrink-0" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}
