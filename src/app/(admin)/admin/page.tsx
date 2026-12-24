import Link from "next/link";
import { desc, inArray } from "drizzle-orm";
import { ArrowRight, Clock, GraduationCap, Users } from "lucide-react";
import { getDb } from "@/lib/db";
import { auditLogs, subjects } from "@/lib/db/schema";
import { requirePage } from "@/lib/auth/guards";
import { countByStatus } from "@/lib/services/subjects";
import { assignmentStats } from "@/lib/services/applications";
import { defenseStats, eligibleAssignments } from "@/lib/services/defenses";
import {
  listStudents,
  listTeachers,
  loadDirectory,
  resolveActors,
  teacherNames,
} from "@/lib/services/reference";
import { PageHeader } from "@/components/app-shell";
import { SubjectStatusBadge } from "@/components/subjects/subject-status-badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { AUDIT_LABELS } from "@/lib/i18n/audit";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requirePage("ADMIN");
  const db = await getDb();

  const [subjectRows, teacherList, studentList, pendingRows, auditRows, assignStats, defenseCounts, readyToSchedule] =
    await Promise.all([
      db.select({ status: subjects.status }).from(subjects),
      listTeachers(),
      listStudents(),
      db
        .select({
          id: subjects.id,
          title: subjects.title,
          status: subjects.status,
          teacherId: subjects.teacherId,
        })
        .from(subjects)
        .where(inArray(subjects.status, ["SUBMITTED", "UNDER_REVIEW"]))
        .orderBy(desc(subjects.submittedAt))
        .limit(5),
      db
        .select({
          id: auditLogs.id,
          action: auditLogs.action,
          createdAt: auditLogs.createdAt,
          actorId: auditLogs.actorId,
        })
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(6),
      assignmentStats(db),
      defenseStats(db),
      eligibleAssignments(db),
    ]);

  const directory = await loadDirectory();
  const pending = pendingRows.map(({ teacherId, ...row }) => ({
    ...row,
    ...teacherNames(directory, teacherId),
  }));
  const actors = await resolveActors(auditRows.map((row) => row.actorId));
  const recentAudit = auditRows.map((row) => {
    const actor = row.actorId ? actors.get(row.actorId) : undefined;
    return {
      id: row.id,
      action: row.action,
      createdAt: row.createdAt,
      actorFirstName: actor?.firstName ?? null,
      actorLastName: actor?.lastName ?? null,
    };
  });

  const byStatus = countByStatus(subjectRows);
  const pendingCount = byStatus.SUBMITTED + byStatus.UNDER_REVIEW;

  const stats = [
    {
      label: "Sujets proposés",
      value: subjectRows.length,
      hint: `${byStatus.APPROVED} validés · ${byStatus.DRAFT} brouillons`,
      icon: Clock,
    },
    {
      label: "En attente de décision",
      value: pendingCount,
      hint: "À traiter par l'administration",
      icon: ArrowRight,
      href: "/admin/sujets?status=SUBMITTED",
    },
    {
      label: "Enseignants",
      value: teacherList.length,
      hint: "Enseignants actifs du référentiel",
      icon: Users,
    },
    {
      label: "Étudiants",
      value: studentList.length,
      hint: `${assignStats.assignedStudents} affectés · ${assignStats.unassignedStudents} sans sujet`,
      icon: GraduationCap,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Tableau de bord"
        description="Vue d'ensemble des sujets, des comptes et des actions administratives en attente."
        actions={
          <Link
            href="/admin/sujets"
            className={buttonVariants({
              className: "bg-blue-800 hover:bg-blue-900",
            })}
          >
            Examiner les sujets
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const content = (
            <Card className="h-full gap-0 border-slate-200 py-4 shadow-none transition-colors hover:border-slate-300">
              <CardContent className="px-4">
                <div className="flex items-start justify-between">
                  <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    {stat.label}
                  </p>
                  <Icon className="size-4 text-slate-400" />
                </div>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                  {stat.value}
                </p>
                <p className="mt-1 text-[12px] text-slate-500">{stat.hint}</p>
              </CardContent>
            </Card>
          );
          return stat.href ? (
            <Link key={stat.label} href={stat.href}>
              {content}
            </Link>
          ) : (
            <div key={stat.label}>{content}</div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="flex-row items-center justify-between border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Sujets en attente</CardTitle>
            <Link
              href="/admin/sujets?status=SUBMITTED"
              className="text-[12px] font-medium text-blue-700 hover:underline"
            >
              Tout voir
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {pending.length === 0 ? (
              <p className="px-4 py-10 text-center text-[13px] text-slate-500">
                Aucun sujet en attente de décision.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {pending.map((subject) => (
                  <li key={subject.id}>
                    <Link
                      href={`/admin/sujets/${subject.id}`}
                      className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-slate-900">
                          {subject.title}
                        </p>
                        <p className="mt-0.5 text-[12px] text-slate-500">
                          {subject.teacherFirstName} {subject.teacherLastName}
                        </p>
                      </div>
                      <SubjectStatusBadge status={subject.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Répartition des sujets</CardTitle>
            </CardHeader>
            <CardContent className="p-3">
              <ul className="space-y-1">
                {(
                  [
                    "SUBMITTED",
                    "UNDER_REVIEW",
                    "APPROVED",
                    "CHANGES_REQUESTED",
                    "REFUSED",
                    "DRAFT",
                    "CLOSED",
                  ] as const
                ).map((status) => (
                  <li key={status}>
                    <Link
                      href={`/admin/sujets?status=${status}`}
                      className="flex items-center justify-between rounded-md px-1.5 py-1.5 hover:bg-slate-50"
                    >
                      <SubjectStatusBadge status={status} />
                      <span className="text-[13px] font-medium tabular-nums text-slate-700">
                        {byStatus[status]}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="flex-row items-center justify-between border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Soutenances</CardTitle>
              <Link
                href="/admin/soutenances"
                className="text-[12px] font-medium text-blue-700 hover:underline"
              >
                Gérer
              </Link>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-2 p-4 text-center">
              {[
                { label: "Programmées", value: defenseCounts.scheduled },
                { label: "Réalisées", value: defenseCounts.held },
                { label: "Rapports", value: defenseCounts.reported },
              ].map((item) => (
                <div key={item.label}>
                  <p className="text-xl font-semibold tabular-nums text-slate-900">
                    {item.value}
                  </p>
                  <p className="text-[10px] tracking-wide text-slate-500 uppercase">
                    {item.label}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="gap-0 border-slate-200 shadow-none">
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-[12px] font-medium text-slate-800">
                  Dossiers prêts à programmer
                </p>
                <p className="text-[11px] text-slate-500">
                  Complétude vérifiée, sans soutenance
                </p>
              </div>
              <Link
                href="/admin/soutenances/nouvelle"
                className="rounded-lg bg-blue-800 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-blue-900"
              >
                {readyToSchedule.length} dossier(s)
              </Link>
            </CardContent>
          </Card>

          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="flex-row items-center justify-between border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Activité récente</CardTitle>
              <Link
                href="/admin/journal"
                className="text-[12px] font-medium text-blue-700 hover:underline"
              >
                Journal
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y divide-slate-100">
                {recentAudit.map((entry) => (
                  <li key={entry.id} className="px-4 py-2.5">
                    <p className="text-[12px] text-slate-700">
                      <span className="font-medium">
                        {entry.actorFirstName ?? "Système"}{" "}
                        {entry.actorLastName ?? ""}
                      </span>{" "}
                      · {AUDIT_LABELS[entry.action] ?? entry.action}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {entry.createdAt.toLocaleString("fr-FR")}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
