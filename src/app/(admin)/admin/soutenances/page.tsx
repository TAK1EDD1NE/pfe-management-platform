import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import type { DefenseStatus } from "@/lib/db/schema";
import { defenseStats, listDefenses } from "@/lib/services/defenses";
import { PageHeader } from "@/components/app-shell";
import { DefenseStatusBadge } from "@/components/defenses/defense-status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

const STATUSES: DefenseStatus[] = [
  "SCHEDULED",
  "HELD",
  "REPORT_SUBMITTED",
  "CANCELLED",
];

export default async function AdminDefensesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await requirePage("ADMIN");
  const params = await searchParams;
  const status = STATUSES.includes(params.status as DefenseStatus)
    ? (params.status as DefenseStatus)
    : undefined;

  const db = await getDb();
  const [rows, stats] = await Promise.all([
    listDefenses(db, { q: params.q?.trim() || undefined, status }),
    defenseStats(db),
  ]);

  return (
    <div>
      <PageHeader
        title="Soutenances"
        description="Programmation des soutenances, composition des jurys et suivi des rapports."
        actions={
          <Link
            href="/admin/soutenances/nouvelle"
            className={buttonVariants({
              className: "bg-blue-800 hover:bg-blue-900",
            })}
          >
            <CalendarPlus className="size-4" />
            Programmer une soutenance
          </Link>
        }
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-4">
        {[
          { label: "Programmées", value: stats.scheduled },
          { label: "Réalisées", value: stats.held },
          { label: "Rapports déposés", value: stats.reported },
          { label: "Total", value: stats.total },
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
        action="/admin/soutenances"
        className="mb-4 flex flex-wrap items-center gap-2"
      >
        <select
          name="status"
          defaultValue={status ?? ""}
          className="h-8 rounded-lg border border-input bg-white px-2.5 text-sm"
        >
          <option value="">Tous les statuts</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {fr.defenseStatuses[value]}
            </option>
          ))}
        </select>
        <Input
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Étudiant, sujet ou salle…"
          className="h-8 max-w-64 text-[12px]"
        />
        <Button type="submit" variant="outline" size="sm">
          Filtrer
        </Button>
      </form>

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
                <TableHead>Jury</TableHead>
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
                    Aucune soutenance pour ces filtres.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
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
                    <TableCell className="max-w-56">
                      <span className="block truncate text-[11px] text-slate-500">
                        {row.jury
                          .map(
                            (member) =>
                              `${member.lastName}${member.role === "PRESIDENT" ? " (prés.)" : ""}`,
                          )
                          .join(", ")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <DefenseStatusBadge status={row.status} />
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
