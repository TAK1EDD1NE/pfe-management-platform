import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { listTeacherAssignedStudents } from "@/lib/services/applications";
import { PageHeader } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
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

export default async function TeacherStudentsPage() {
  const user = await requirePage("TEACHER");
  const db = await getDb();
  const rows = await listTeacherAssignedStudents(db, user.userId);

  return (
    <div>
      <PageHeader
        title="Mes étudiants"
        description="Étudiants affectés à vos sujets, avec leur département leur promotion et l'état de l'affectation."
      />

      <Card className="gap-0 border-slate-200 shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Étudiant</TableHead>
                <TableHead>Département</TableHead>
                <TableHead>Promotion</TableHead>
                <TableHead>Groupe</TableHead>
                <TableHead>Sujet</TableHead>
                <TableHead className="w-32">Affecté le</TableHead>
                <TableHead className="w-28">Statut</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-12 text-center text-[13px] text-slate-500"
                  >
                    Aucun étudiant affecté pour le moment.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="pl-4 text-[13px] font-medium text-slate-900">
                      {row.studentLastName} {row.studentFirstName}
                      <span className="ml-2 text-[11px] font-normal text-slate-400">
                        {row.studentNumber}
                      </span>
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-600">
                      {row.departmentName}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-600">
                      {row.cohortCode}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-600">
                      {row.groupName}
                    </TableCell>
                    <TableCell className="max-w-0">
                      <span className="block truncate text-[12px] text-slate-600">
                        {row.subjectTitle}
                      </span>
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-500">
                      {row.assignedAt.toLocaleDateString("fr-FR")}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-600">
                      {fr.assignmentStatuses[row.status]}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <a
                        href={`/enseignant/etudiants/${row.id}`}
                        className="text-[12px] font-medium text-blue-700 hover:underline"
                      >
                        Dossier
                      </a>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
