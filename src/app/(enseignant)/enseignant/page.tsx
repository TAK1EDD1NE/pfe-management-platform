import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Bell, BookOpen, CheckCircle2, Clock } from "lucide-react";
import { getDb } from "@/lib/db";
import { notifications, subjects } from "@/lib/db/schema";
import { requirePage } from "@/lib/auth/guards";
import { countByStatus, countOpenSubjects } from "@/lib/services/subjects";
import { pendingApplicationsCount } from "@/lib/services/applications";
import { PageHeader } from "@/components/app-shell";
import { SubjectStatusBadge } from "@/components/subjects/subject-status-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ACADEMIC_YEAR } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function TeacherDashboard() {
  const user = await requirePage("TEACHER");
  const db = await getDb();

  const [rows, open, notes, pendingApplications] = await Promise.all([
    db
      .select({ status: subjects.status })
      .from(subjects)
      .where(eq(subjects.teacherId, user.userId)),
    countOpenSubjects(db, user.userId, ACADEMIC_YEAR),
    db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.userId))
      .orderBy(desc(notifications.createdAt))
      .limit(5),
    pendingApplicationsCount(db, user.userId),
  ]);

  const byStatus = countByStatus(rows);

  return (
    <div>
      <PageHeader
        title={`Bonjour ${user.firstName}`}
        description={`Année universitaire ${ACADEMIC_YEAR}. Suivez vos sujets et les décisions de l'administration.`}
        actions={
          <Link
            href="/enseignant/sujets/nouveau"
            className={buttonVariants({
              className: "bg-blue-800 hover:bg-blue-900",
            })}
          >
            Proposer un sujet
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Sujets proposés",
            value: rows.length,
            hint: "Toutes années confondues",
            icon: BookOpen,
          },
          {
            label: "Sujets ouverts",
            value: open,
            hint: "Quota : 3 maximum",
            icon: Clock,
          },
          {
            label: "Validés",
            value: byStatus.APPROVED,
            hint: "Visibles par les étudiants",
            icon: CheckCircle2,
          },
          {
            label: "Candidatures à traiter",
            value: pendingApplications,
            hint: "En attente de votre décision",
            icon: Clock,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="gap-0 border-slate-200 py-4 shadow-none">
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
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="flex-row items-center justify-between border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Derniers sujets</CardTitle>
            <Link
              href="/enseignant/sujets"
              className="text-[12px] font-medium text-blue-700 hover:underline"
            >
              Tout voir
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {rows.length === 0 ? (
              <p className="px-4 py-10 text-center text-[13px] text-slate-500">
                Aucun sujet pour le moment.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {rows.slice(0, 5).map((row, index) => (
                  <li
                    key={index}
                    className="flex items-center justify-between px-4 py-3"
                  >
                    <SubjectStatusBadge status={row.status} />
                    <span className="text-[12px] text-slate-400">Sujet #{index + 1}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Bell className="size-4 text-slate-400" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {notes.length === 0 ? (
              <p className="px-4 py-10 text-center text-[13px] text-slate-500">
                Aucune notification.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {notes.map((note) => (
                  <li key={note.id} className="px-4 py-3">
                    <p className="text-[12px] font-medium text-slate-800">
                      {note.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate-500">{note.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
