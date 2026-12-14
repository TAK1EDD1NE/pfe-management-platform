import Link from "next/link";
import { CheckCircle2, Circle, FileSearch } from "lucide-react";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { dossierStats, listDossiers } from "@/lib/services/documents";
import { PageHeader } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AdminDossiersPage({
  searchParams,
}: {
  searchParams: Promise<{ complete?: string; q?: string }>;
}) {
  await requirePage("ADMIN");
  const params = await searchParams;
  const complete =
    params.complete === "yes" ? true : params.complete === "no" ? false : undefined;

  const db = await getDb();
  const [rows, stats] = await Promise.all([
    listDossiers(db, { complete, q: params.q?.trim() || undefined }),
    dossierStats(db),
  ]);

  return (
    <div>
      <PageHeader
        title="Dossiers"
        description="Suivi de la complétude des dossiers : autorisation de soutenance, mémoire final et rapport de plagiat."
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Dossiers suivis", value: stats.total },
          { label: "Complets", value: stats.complete },
          { label: "Incomplets", value: stats.incomplete },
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

      <form action="/admin/dossiers" className="mb-4 flex flex-wrap items-center gap-2">
        <select
          name="complete"
          defaultValue={params.complete ?? ""}
          className="h-8 rounded-lg border border-input bg-white px-2.5 text-sm"
        >
          <option value="">Tous les dossiers</option>
          <option value="yes">Complets</option>
          <option value="no">Incomplets</option>
        </select>
        <Input
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Étudiant ou sujet…"
          className="h-8 max-w-64 text-[12px]"
        />
        <Button type="submit" size="sm" variant="outline">
          Filtrer
        </Button>
      </form>

      <Card className="gap-0 border-slate-200 shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Étudiant</TableHead>
                <TableHead>Sujet</TableHead>
                <TableHead>Encadrant</TableHead>
                <TableHead className="w-20 text-center">Autorisation</TableHead>
                <TableHead className="w-20 text-center">Mémoire</TableHead>
                <TableHead className="w-20 text-center">Plagiat</TableHead>
                <TableHead className="w-24">État</TableHead>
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
                    Aucun dossier pour ces filtres.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => {
                  const has = (kind: string) =>
                    row.documents.some((doc) => doc.kind === kind);
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="pl-4 text-[13px] font-medium whitespace-nowrap text-slate-900">
                        {row.studentLastName} {row.studentFirstName}
                        <span className="ml-1.5 text-[11px] font-normal text-slate-400">
                          {row.studentNumber}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-0">
                        <span className="block truncate text-[12px] text-slate-600">
                          {row.subjectTitle}
                        </span>
                      </TableCell>
                      <TableCell className="text-[12px] whitespace-nowrap text-slate-600">
                        {row.teacherLastName} {row.teacherFirstName}
                      </TableCell>
                      {(["AUTHORIZATION", "THESIS", "PLAGIARISM"] as const).map(
                        (kind) => (
                          <TableCell key={kind} className="text-center">
                            {has(kind) ? (
                              <CheckCircle2 className="mx-auto size-4 text-emerald-600" />
                            ) : (
                              <Circle className="mx-auto size-4 text-amber-500" />
                            )}
                          </TableCell>
                        ),
                      )}
                      <TableCell>
                        <span
                          className={
                            row.dossier.complete
                              ? "text-[12px] font-medium text-emerald-700"
                              : "text-[12px] font-medium text-amber-700"
                          }
                        >
                          {row.dossier.complete ? "Complet" : "Incomplet"}
                        </span>
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <Link
                          href={`/admin/dossiers/${row.id}`}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-700 hover:underline"
                        >
                          <FileSearch className="size-3.5" />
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
