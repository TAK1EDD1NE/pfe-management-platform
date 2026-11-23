import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { Plus } from "lucide-react";
import { getDb } from "@/lib/db";
import { subjects } from "@/lib/db/schema";
import { requirePage } from "@/lib/auth/guards";
import { countOpenSubjects } from "@/lib/services/subjects";
import { PageHeader } from "@/components/app-shell";
import { SubjectStatusBadge } from "@/components/subjects/subject-status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ACADEMIC_YEAR } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function TeacherSubjectsPage() {
  const user = await requirePage("TEACHER");
  const db = await getDb();

  const [rows, open] = await Promise.all([
    db
      .select()
      .from(subjects)
      .where(eq(subjects.teacherId, user.userId))
      .orderBy(desc(subjects.updatedAt), asc(subjects.title)),
    countOpenSubjects(db, user.userId, ACADEMIC_YEAR),
  ]);

  return (
    <div>
      <PageHeader
        title="Mes sujets"
        description={`Propositions de l'année ${ACADEMIC_YEAR}. Vous pouvez encadrer au maximum 3 sujets ouverts simultanément.`}
        actions={
          <Link
            href="/enseignant/sujets/nouveau"
            className={buttonVariants({
              className: "bg-blue-800 hover:bg-blue-900",
            })}
          >
            <Plus className="size-4" />
            Nouveau sujet
          </Link>
        }
      />

      <div className="mb-4 flex items-center gap-3 rounded-md border border-slate-200 bg-white px-4 py-3">
        <div className="flex-1">
          <p className="text-[12px] font-medium text-slate-700">
            Quota d&apos;encadrement
          </p>
          <div className="mt-1.5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-700"
              style={{ width: `${Math.min(100, (open / 3) * 100)}%` }}
            />
          </div>
        </div>
        <p className="text-[13px] tabular-nums text-slate-600">
          <span className="text-lg font-semibold text-slate-900">{open}</span> / 3
        </p>
      </div>

      <Card className="gap-0 border-slate-200 shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Sujet</TableHead>
                <TableHead className="w-20">Places</TableHead>
                <TableHead className="w-44">Statut</TableHead>
                <TableHead className="w-32">Mis à jour</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-12 text-center text-[13px] text-slate-500"
                  >
                    Vous n&apos;avez encore proposé aucun sujet.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="max-w-0 pl-4">
                      <Link
                        href={`/enseignant/sujets/${row.id}`}
                        className="block truncate text-[13px] font-medium text-slate-900 hover:text-blue-800"
                      >
                        {row.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-[13px] tabular-nums text-slate-600">
                      {row.capacity}
                    </TableCell>
                    <TableCell>
                      <SubjectStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-500">
                      {row.updatedAt.toLocaleDateString("fr-FR")}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <Link
                        href={`/enseignant/sujets/${row.id}`}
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
