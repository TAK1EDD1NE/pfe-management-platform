import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { listStudentsWithAssignment } from "@/lib/services/applications";
import { getReferenceData } from "@/lib/services/reference";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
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
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    formationId?: string;
    specialityId?: string;
    groupId?: string;
    assigned?: string;
    q?: string;
  }>;
}) {
  await requirePage("ADMIN");
  const params = await searchParams;
  const assigned =
    params.assigned === "yes" || params.assigned === "no"
      ? params.assigned
      : undefined;

  const db = await getDb();
  const [rows, reference] = await Promise.all([
    listStudentsWithAssignment(db, {
      formationId: params.formationId,
      specialityId: params.specialityId,
      groupId: params.groupId,
      q: params.q?.trim() || undefined,
      assigned,
    }),
    getReferenceData(db),
  ]);

  return (
    <div>
      <PageHeader
        title="Étudiants"
        description="Liste des étudiants issue du système d'information, avec l'état de leur affectation."
      />

      <form
        action="/admin/etudiants"
        className="mb-4 grid gap-2 rounded-md border border-slate-200 bg-white p-3 sm:grid-cols-2 lg:grid-cols-5"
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
          name="assigned"
          defaultValue={assigned ?? ""}
          className="h-8 rounded-lg border border-input bg-white px-2 text-[12px]"
        >
          <option value="">Tous les étudiants</option>
          <option value="yes">Affectés</option>
          <option value="no">Sans sujet</option>
        </select>
        <div className="flex gap-2">
          <Input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Nom ou numéro…"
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
                <TableHead>N°</TableHead>
                <TableHead>Formation</TableHead>
                <TableHead>Spécialité</TableHead>
                <TableHead>Groupe</TableHead>
                <TableHead>Sujet</TableHead>
                <TableHead>Encadrant</TableHead>
                <TableHead className="w-28">État</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-12 text-center text-[13px] text-slate-500"
                  >
                    Aucun étudiant pour ces filtres.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.userId}>
                    <TableCell className="pl-4 text-[13px] font-medium whitespace-nowrap text-slate-900">
                      {row.lastName} {row.firstName}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-500">
                      {row.studentNumber}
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
                      <span className="block truncate text-[12px] text-slate-600">
                        {row.subjectTitle ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell className="text-[12px] whitespace-nowrap text-slate-600">
                      {row.teacherFirstName
                        ? `${row.teacherLastName} ${row.teacherFirstName}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {row.assignmentStatus ? (
                        <Badge
                          variant="outline"
                          className={
                            row.assignmentStatus === "VALIDATED"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-blue-200 bg-blue-50 text-blue-700"
                          }
                        >
                          {row.assignmentStatus === "VALIDATED"
                            ? "Affecté (validé)"
                            : "Affecté"}
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-amber-200 bg-amber-50 text-amber-700"
                        >
                          Sans sujet
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="mt-3 text-[12px] text-slate-500">{rows.length} étudiant(s).</p>
    </div>
  );
}
