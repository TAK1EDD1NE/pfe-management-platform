import Link from "next/link";
import { and, desc, eq, ne } from "drizzle-orm";
import { CalendarClock, FileText, FolderKanban } from "lucide-react";
import { getDb } from "@/lib/db";
import {
  applications,
  assignments,
  subjects,
} from "@/lib/db/schema";
import { loadDirectory, teacherNames } from "@/lib/services/reference";
import { requirePage } from "@/lib/auth/guards";
import { listDefenses } from "@/lib/services/defenses";
import { PageHeader } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fr } from "@/lib/i18n/fr";

export const dynamic = "force-dynamic";

export default async function StudentDashboard() {
  const user = await requirePage("STUDENT");
  const db = await getDb();

  const [rawApplications, rawAssignments, defenseRows] = await Promise.all([
    db
      .select({
        id: applications.id,
        status: applications.status,
        createdAt: applications.createdAt,
        subjectId: subjects.id,
        subjectTitle: subjects.title,
        teacherId: subjects.teacherId,
      })
      .from(applications)
      .innerJoin(subjects, eq(subjects.id, applications.subjectId))
      .where(eq(applications.studentId, user.userId))
      .orderBy(desc(applications.createdAt)),
    db
      .select({
        id: assignments.id,
        status: assignments.status,
        assignedAt: assignments.assignedAt,
        subjectId: subjects.id,
        subjectTitle: subjects.title,
        teacherId: assignments.teacherId,
      })
      .from(assignments)
      .innerJoin(subjects, eq(subjects.id, assignments.subjectId))
      .where(
        and(
          eq(assignments.studentId, user.userId),
          ne(assignments.status, "CANCELLED"),
        ),
      )
      .limit(1),
    listDefenses(db, { studentId: user.userId }),
  ]);

  const directory = await loadDirectory();
  const applicationRows = rawApplications.map(({ teacherId, ...row }) => ({
    ...row,
    ...teacherNames(directory, teacherId),
  }));
  const rawAssignment = rawAssignments[0];
  const assignment = rawAssignment
    ? { ...rawAssignment, ...teacherNames(directory, rawAssignment.teacherId) }
    : undefined;

  return (
    <div>
      <PageHeader
        title={`Bonjour ${user.firstName}`}
        description="Suivez vos candidatures, votre affectation et les documents de votre projet."
        actions={
          <Link
            href="/etudiant/sujets"
            className="rounded-lg bg-blue-800 px-3 py-2 text-[13px] font-medium text-white hover:bg-blue-900"
          >
            Consulter les sujets
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Candidatures déposées",
            value: applicationRows.length,
            icon: FileText,
          },
          {
            label: "Affectation",
            value: assignment ? "1" : "0",
            icon: FolderKanban,
          },
          {
            label: "Soutenances à venir",
            value: defenseRows.filter((row) => row.status === "SCHEDULED").length,
            icon: CalendarClock,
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
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        {assignment ? (
          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Mon projet de fin d&apos;études</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 pt-4">
              <p className="text-[15px] font-medium text-slate-900">
                {assignment.subjectTitle}
              </p>
              <p className="text-[13px] text-slate-500">
                Encadrant : {assignment.teacherFirstName}{" "}
                {assignment.teacherLastName}
              </p>
              <p className="text-[12px] text-slate-400">
                Affecté le {assignment.assignedAt.toLocaleDateString("fr-FR")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Mon projet de fin d&apos;études</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <p className="text-[13px] text-slate-500">
                Vous n&apos;avez pas encore d&apos;affectation. Consultez les sujets
                disponibles et déposez une candidature.
              </p>
            </CardContent>
          </Card>
        )}

        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Mes candidatures</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {applicationRows.length === 0 ? (
              <p className="px-4 py-10 text-center text-[13px] text-slate-500">
                Aucune candidature déposée.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Sujet</TableHead>
                    <TableHead className="w-32">Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applicationRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="pl-4">
                        <p className="max-w-72 truncate text-[13px] font-medium text-slate-900">
                          {row.subjectTitle}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {row.teacherFirstName} {row.teacherLastName}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            row.status === "ACCEPTED"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : row.status === "REFUSED"
                                ? "border-red-200 bg-red-50 text-red-700"
                                : "border-slate-200 bg-slate-50 text-slate-600"
                          }
                        >
                          {fr.applicationStatuses[row.status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <p className="mt-6 text-[12px] text-slate-400">
        Les documents obligatoires et le suivi de soutenance seront ouverts dans votre
        espace au fil des prochains sprints.
      </p>
    </div>
  );
}
