import Link from "next/link";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { listDefenses } from "@/lib/services/defenses";
import { PageHeader } from "@/components/app-shell";
import { DefenseStatusBadge } from "@/components/defenses/defense-status-badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function TeacherDefensesPage() {
  const user = await requirePage("TEACHER");
  const db = await getDb();
  const rows = await listDefenses(db, { teacherId: user.userId });

  return (
    <div>
      <PageHeader
        title="Soutenances"
        description="Soutenances où vous êtes encadrant ou membre du jury."
      />

      <Card className="gap-0 border-slate-200 shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-32 pl-4">Date</TableHead>
                <TableHead className="w-24">Créneau</TableHead>
                <TableHead>Étudiant</TableHead>
                <TableHead>Sujet</TableHead>
                <TableHead className="w-24">Salle</TableHead>
                <TableHead className="w-32">Mon rôle</TableHead>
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
                    Vous n&apos;êtes impliqué dans aucune soutenance.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => {
                  const isPresident = row.jury.some(
                    (member) =>
                      member.teacherId === user.userId && member.role === "PRESIDENT",
                  );
                  const isSupervisor = row.teacherId === user.userId;
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="pl-4 text-[12px] whitespace-nowrap text-slate-600">
                        {new Date(`${row.date}T00:00:00`).toLocaleDateString("fr-FR")}
                      </TableCell>
                      <TableCell className="text-[12px] whitespace-nowrap text-slate-600">
                        {row.startTime}–{row.endTime}
                      </TableCell>
                      <TableCell className="text-[13px] font-medium whitespace-nowrap text-slate-900">
                        {row.studentLastName} {row.studentFirstName}
                      </TableCell>
                      <TableCell className="max-w-0">
                        <span className="block truncate text-[12px] text-slate-600">
                          {row.subjectTitle}
                        </span>
                      </TableCell>
                      <TableCell className="text-[12px] text-slate-600">
                        {row.roomName}
                      </TableCell>
                      <TableCell className="text-[12px] text-slate-600">
                        {isPresident
                          ? "Président du jury"
                          : isSupervisor
                            ? "Encadrant"
                            : "Membre du jury"}
                      </TableCell>
                      <TableCell>
                        <DefenseStatusBadge status={row.status} />
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <Link
                          href={`/enseignant/soutenances/${row.id}`}
                          className="text-[12px] font-medium text-blue-700 hover:underline"
                        >
                          Ouvrir
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
