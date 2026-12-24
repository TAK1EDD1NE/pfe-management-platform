import Link from "next/link";
import { count, desc, eq, ilike, and, or, type SQL } from "drizzle-orm";
import { Search } from "lucide-react";
import { getDb } from "@/lib/db";
import { subjects } from "@/lib/db/schema";
import { loadDirectory, teacherNames } from "@/lib/services/reference";
import { SUBJECT_STATUSES, type SubjectStatus } from "@/lib/domain/subjects";
import { requirePage } from "@/lib/auth/guards";
import { PageHeader } from "@/components/app-shell";
import { SubjectStatusBadge } from "@/components/subjects/subject-status-badge";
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
import { fr } from "@/lib/i18n/fr";

export const dynamic = "force-dynamic";

type SearchParams = {
  status?: string;
  q?: string;
  page?: string;
};

const PAGE_SIZE = 20;

export default async function AdminSubjectsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePage("ADMIN");
  const params = await searchParams;
  const status =
    params.status && SUBJECT_STATUSES.includes(params.status as SubjectStatus)
      ? (params.status as SubjectStatus)
      : "ALL";
  const q = (params.q ?? "").trim();
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const db = await getDb();
  const conditions: SQL[] = [];
  if (status !== "ALL") conditions.push(eq(subjects.status, status));
  if (q) {
    conditions.push(
      or(ilike(subjects.title, `%${q}%`), ilike(subjects.description, `%${q}%`))!,
    );
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rawRows, totalRows, counts] = await Promise.all([
    db
      .select({
        id: subjects.id,
        title: subjects.title,
        status: subjects.status,
        capacity: subjects.capacity,
        submittedAt: subjects.submittedAt,
        createdAt: subjects.createdAt,
        teacherId: subjects.teacherId,
      })
      .from(subjects)
      .where(where)
      .orderBy(desc(subjects.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ value: count() }).from(subjects).where(where),
    db
      .select({ status: subjects.status, value: count() })
      .from(subjects)
      .groupBy(subjects.status),
  ]);

  const directory = rawRows.length > 0 ? await loadDirectory() : null;
  const rows = rawRows.map(({ teacherId, ...row }) => ({
    ...row,
    ...(directory
      ? teacherNames(directory, teacherId)
      : { teacherFirstName: "Enseignant", teacherLastName: teacherId }),
  }));

  const total = Number(totalRows[0]?.value ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const countByStatus = new Map(
    counts.map((row) => [row.status, Number(row.value)]),
  );
  const allCount = counts.reduce((sum, row) => sum + Number(row.value), 0);

  const tabHref = (value: string) => {
    const search = new URLSearchParams();
    if (value !== "ALL") search.set("status", value);
    if (q) search.set("q", q);
    const suffix = search.toString();
    return `/admin/sujets${suffix ? `?${suffix}` : ""}`;
  };

  return (
    <div>
      <PageHeader
        title="Sujets de PFE"
        description="Examiner les propositions, valider les sujets conformes et demander des modifications."
      />

      <div className="mb-4 flex flex-wrap items-center gap-1 border-b border-slate-200 pb-px">
        <Link
          href={tabHref("ALL")}
          className={`-mb-px border-b-2 px-3 py-2 text-[13px] font-medium ${
            status === "ALL"
              ? "border-blue-700 text-blue-800"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Tous
          <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] tabular-nums text-slate-600">
            {allCount}
          </span>
        </Link>
        {SUBJECT_STATUSES.map((value) => (
          <Link
            key={value}
            href={tabHref(value)}
            className={`-mb-px border-b-2 px-3 py-2 text-[13px] font-medium ${
              status === value
                ? "border-blue-700 text-blue-800"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {fr.statuses[value]}
            <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] tabular-nums text-slate-600">
              {countByStatus.get(value) ?? 0}
            </span>
          </Link>
        ))}
      </div>

      <Card className="gap-0 border-slate-200 shadow-none">
        <CardContent className="p-0">
          <form
            action="/admin/sujets"
            className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3"
          >
            {status !== "ALL" ? (
              <input type="hidden" name="status" value={status} />
            ) : null}
            <div className="relative min-w-64 flex-1">
              <Search className="absolute top-2 left-2.5 size-4 text-slate-400" />
              <Input
                name="q"
                defaultValue={q}
                placeholder="Rechercher un titre ou une description…"
                className="pl-8"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              Rechercher
            </Button>
          </form>

          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Sujet</TableHead>
                <TableHead>Enseignant</TableHead>
                <TableHead className="w-24">Capacité</TableHead>
                <TableHead className="w-40">Soumis le</TableHead>
                <TableHead className="w-48">Statut</TableHead>
                <TableHead className="w-28" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-[13px] text-slate-500"
                  >
                    Aucun sujet ne correspond à ces filtres.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="max-w-0 pl-4">
                      <Link
                        href={`/admin/sujets/${row.id}`}
                        className="block truncate text-[13px] font-medium text-slate-900 hover:text-blue-800"
                      >
                        {row.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-[13px] text-slate-600">
                      {row.teacherFirstName} {row.teacherLastName}
                    </TableCell>
                    <TableCell className="text-[13px] tabular-nums text-slate-600">
                      {row.capacity}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-500">
                      {row.submittedAt
                        ? row.submittedAt.toLocaleDateString("fr-FR")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <SubjectStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <Link
                        href={`/admin/sujets/${row.id}`}
                        className="text-[12px] font-medium text-blue-700 hover:underline"
                      >
                        Examiner
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="mt-3 flex items-center justify-between text-[12px] text-slate-500">
        <span>
          {total} sujet{total > 1 ? "s" : ""}
        </span>
        <div className="flex items-center gap-2">
          <span>
            {fr.common.page} {page} {fr.common.of} {pages}
          </span>
          {page > 1 ? (
            <Link
              href={`/admin/sujets?${new URLSearchParams({
                ...(status !== "ALL" ? { status } : {}),
                ...(q ? { q } : {}),
                page: String(page - 1),
              })}`}
              className="rounded-md border border-slate-200 px-2 py-1 hover:bg-white"
            >
              {fr.common.previous}
            </Link>
          ) : null}
          {page < pages ? (
            <Link
              href={`/admin/sujets?${new URLSearchParams({
                ...(status !== "ALL" ? { status } : {}),
                ...(q ? { q } : {}),
                page: String(page + 1),
              })}`}
              className="rounded-md border border-slate-200 px-2 py-1 hover:bg-white"
            >
              {fr.common.next}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
