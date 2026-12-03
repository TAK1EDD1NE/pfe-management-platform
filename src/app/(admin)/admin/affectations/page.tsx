import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import {
  assignmentStats,
  listAssignments,
} from "@/lib/services/applications";
import { getReferenceData } from "@/lib/services/reference";
import { PageHeader } from "@/components/app-shell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fr } from "@/lib/i18n/fr";
import { cancelAssignmentAction } from "@/lib/actions/admin-assignments";
import { FileSpreadsheet, FileText } from "lucide-react";
import type { AssignmentStatus } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

const STATUSES: AssignmentStatus[] = ["ASSIGNED", "VALIDATED", "CANCELLED"];

export default async function AdminAssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    formationId?: string;
    specialityId?: string;
    groupId?: string;
    teacherId?: string;
    status?: string;
    q?: string;
    ok?: string;
    error?: string;
  }>;
}) {
  await requirePage("ADMIN");
  const params = await searchParams;
  const status = STATUSES.includes(params.status as AssignmentStatus)
    ? (params.status as AssignmentStatus)
    : undefined;

  const db = await getDb();
  const [rows, stats, reference] = await Promise.all([
    listAssignments(db, {
      formationId: params.formationId,
      specialityId: params.specialityId,
      groupId: params.groupId,
      teacherId: params.teacherId,
      status,
      q: params.q?.trim() || undefined,
    }),
    assignmentStats(db),
    getReferenceData(db),
  ]);

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({
    formationId: params.formationId,
    specialityId: params.specialityId,
    groupId: params.groupId,
    teacherId: params.teacherId,
    status,
    q: params.q,
  })) {
    if (value) query.set(key, value);
  }
  const base = query.toString();
  const suffix = base ? `${base}&` : "";
  const pdfHref = `/api/exports/affectations?${suffix}format=pdf`;
  const xlsxHref = `/api/exports/affectations?${suffix}format=xlsx`;

  return (
    <div>
      <PageHeader
        title="Affectations"
        description="Supervision des projets attribués, des étudiants sans sujet et des incohérences."
        actions={
          <div className="flex items-center gap-2">
            <a href={pdfHref} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <FileText className="size-3.5" />
              Export PDF
            </a>
            <a
              href={xlsxHref}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <FileSpreadsheet className="size-3.5" />
              Export Excel
            </a>
          </div>
        }
      />

      {params.ok ? (
        <Alert className="mb-4 border-emerald-200 bg-emerald-50 text-emerald-800">
          <AlertDescription>L&apos;affectation a été annulée.</AlertDescription>
        </Alert>
      ) : null}
      {params.error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{params.error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Étudiants", value: stats.totalStudents },
          { label: "Affectés", value: stats.assignedStudents },
          { label: "Sans sujet", value: stats.unassignedStudents },
          { label: "Candidatures en attente", value: stats.pendingApplications },
        ].map((stat) => (
          <Card key={stat.label} className="gap-0 border-slate-200 py-3 shadow-none">
            <CardContent className="px-4">
              <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                {stat.label}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                {stat.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <form
        action="/admin/affectations"
        className="my-4 grid gap-2 rounded-md border border-slate-200 bg-white p-3 sm:grid-cols-2 lg:grid-cols-6"
      >
        <select
          name="formationId"
          defaultValue={params.formationId ?? ""}
          className="h-8 rounded-lg border border-input bg-white px-2 text-[12px]"
        >
          <option value="">Toutes formations</option>
          {reference.formations.map((formation) => (
            <option key={formation.id} value={formation.id}>
              {formation.name}
            </option>
          ))}
        </select>
        <select
          name="specialityId"
          defaultValue={params.specialityId ?? ""}
          className="h-8 rounded-lg border border-input bg-white px-2 text-[12px]"
        >
          <option value="">Toutes spécialités</option>
          {reference.specialities.map((speciality) => (
            <option key={speciality.id} value={speciality.id}>
              {speciality.name}
            </option>
          ))}
        </select>
        <select
          name="groupId"
          defaultValue={params.groupId ?? ""}
          className="h-8 rounded-lg border border-input bg-white px-2 text-[12px]"
        >
          <option value="">Tous groupes</option>
          {reference.groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </select>
        <select
          name="teacherId"
          defaultValue={params.teacherId ?? ""}
          className="h-8 rounded-lg border border-input bg-white px-2 text-[12px]"
        >
          <option value="">Tous encadrants</option>
          {reference.teachers.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>
              {teacher.lastName} {teacher.firstName}
            </option>
          ))}
        </select>
        <select
          name="status"
          defaultValue={status ?? ""}
          className="h-8 rounded-lg border border-input bg-white px-2 text-[12px]"
        >
          <option value="">Tous statuts</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {fr.assignmentStatuses[value]}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <Input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Étudiant ou sujet…"
            className="h-8 text-[12px]"
          />
          <Button type="submit" size="sm">
            Filtrer
          </Button>
        </div>
      </form>

      <Card className="gap-0 border-slate-200 shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Étudiant</TableHead>
                <TableHead>Formation</TableHead>
                <TableHead>Spécialité</TableHead>
                <TableHead>Groupe</TableHead>
                <TableHead>Sujet</TableHead>
                <TableHead>Encadrant</TableHead>
                <TableHead className="w-28">Affecté le</TableHead>
                <TableHead className="w-24">Statut</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={9}
                    className="py-12 text-center text-[13px] text-slate-500"
                  >
                    Aucune affectation pour ces filtres.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="pl-4 text-[13px] font-medium whitespace-nowrap text-slate-900">
                      {row.studentLastName} {row.studentFirstName}
                      <span className="ml-1.5 text-[11px] font-normal text-slate-400">
                        {row.studentNumber}
                      </span>
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-600">
                      {row.formationName}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-600">
                      {row.specialityName}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-600">
                      {row.groupName}
                    </TableCell>
                    <TableCell className="max-w-0">
                      <span className="block truncate text-[12px] text-slate-700">
                        {row.subjectTitle}
                      </span>
                    </TableCell>
                    <TableCell className="text-[12px] whitespace-nowrap text-slate-600">
                      {row.teacherLastName} {row.teacherFirstName}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-500">
                      {row.assignedAt.toLocaleDateString("fr-FR")}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-600">
                      {fr.assignmentStatuses[row.status]}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {row.status !== "CANCELLED" ? (
                        <details className="text-left">
                          <summary className="cursor-pointer text-[11px] font-medium text-red-700">
                            Annuler
                          </summary>
                          <form
                            action={cancelAssignmentAction}
                            className="mt-2 w-48 space-y-1 rounded-md border border-slate-200 bg-white p-2 shadow-sm"
                          >
                            <input type="hidden" name="assignmentId" value={row.id} />
                            <Input
                              name="reason"
                              placeholder="Motif (obligatoire)"
                              className="h-7 text-[11px]"
                              required
                              minLength={5}
                            />
                            <Button
                              type="submit"
                              variant="destructive"
                              size="sm"
                              className="w-full"
                            >
                              Confirmer
                            </Button>
                          </form>
                        </details>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="mt-3 text-[12px] text-slate-500">
        {rows.length} affectation(s) affichée(s).
      </p>
    </div>
  );
}
