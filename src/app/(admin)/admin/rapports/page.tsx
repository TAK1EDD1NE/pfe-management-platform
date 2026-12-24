import Link from "next/link";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { defenseStats, listDefenses } from "@/lib/services/defenses";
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
import { DEFENSE_DECISION_LABELS } from "@/lib/i18n/defenses";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  await requirePage("ADMIN");
  const db = await getDb();
  const [rows, stats] = await Promise.all([
    listDefenses(db, { status: "REPORT_SUBMITTED" }),
    defenseStats(db),
  ]);

  return (
    <div>
      <PageHeader
        title="Rapports"
        description="Rapports de soutenance déposés par le président du jury ou l'administration."
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Rapports déposés", value: stats.reported },
          {
            label: "Soutenances sans rapport",
            value: stats.scheduled + stats.held,
          },
          { label: "Soutenances au total", value: stats.total },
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

      <Card className="gap-0 border-slate-200 shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-32 pl-4">Soutenance</TableHead>
                <TableHead>Étudiant</TableHead>
                <TableHead>Sujet</TableHead>
                <TableHead className="w-40">Décision</TableHead>
                <TableHead className="w-24">Note</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-[13px] text-slate-500"
                  >
                    Aucun rapport de soutenance déposé.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="pl-4 text-[12px] whitespace-nowrap text-slate-600">
                      {new Date(`${row.date}T00:00:00`).toLocaleDateString("fr-FR")}
                    </TableCell>
                    <TableCell className="text-[13px] font-medium whitespace-nowrap text-slate-900">
                      {row.studentLastName} {row.studentFirstName}
                    </TableCell>
                    <TableCell className="max-w-0">
                      <span className="block truncate text-[12px] text-slate-600">
                        {row.subjectTitle}
                      </span>
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-700">
                      {row.reportDecision
                        ? (DEFENSE_DECISION_LABELS[row.reportDecision] ?? row.reportDecision)
                        : "—"}
                    </TableCell>
                    <TableCell className="text-[12px] tabular-nums text-slate-700">
                      {row.reportGrade ? `${Number(row.reportGrade).toFixed(2)} / 20` : "—"}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <Link
                        href={`/admin/soutenances/${row.id}`}
                        className="text-[12px] font-medium text-blue-700 hover:underline"
                      >
                        Ouvrir
                      </Link>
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
