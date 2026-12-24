import Link from "next/link";
import { count, desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";
import { resolveActors } from "@/lib/services/reference";
import { requirePage } from "@/lib/auth/guards";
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
import { AUDIT_LABELS } from "@/lib/i18n/audit";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 30;

const ENTITY_LABELS: Record<string, string> = {
  subject: "Sujet",
  application: "Candidature",
  assignment: "Affectation",
  document: "Document",
  defense: "Soutenance",
};

export default async function AuditJournalPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requirePage("ADMIN");
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam ?? 1) || 1);
  const db = await getDb();

  const [rawRows, totalRows] = await Promise.all([
    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        createdAt: auditLogs.createdAt,
        actorId: auditLogs.actorId,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ value: count() }).from(auditLogs),
  ]);

  const actors = await resolveActors(rawRows.map((row) => row.actorId));
  const rows = rawRows.map(({ actorId, ...row }) => {
    const actor = actorId ? actors.get(actorId) : undefined;
    return {
      ...row,
      firstName: actor?.firstName ?? null,
      lastName: actor?.lastName ?? null,
      role: actor?.role ?? null,
    };
  });

  const total = Number(totalRows[0]?.value ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <PageHeader
        title="Journal d'audit"
        description="Traçabilité des décisions, affectations, dépôts et modifications effectués sur la plateforme."
      />

      <Card className="gap-0 border-slate-200 shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-52 pl-4">Date</TableHead>
                <TableHead className="w-56">Acteur</TableHead>
                <TableHead>Action</TableHead>
                <TableHead className="w-40">Objet</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-12 text-center text-[13px] text-slate-500"
                  >
                    Le journal est vide.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="pl-4 text-[12px] whitespace-nowrap text-slate-500">
                      {row.createdAt.toLocaleString("fr-FR")}
                    </TableCell>
                    <TableCell className="text-[13px] text-slate-700">
                      {row.firstName ? (
                        <>
                          {row.firstName} {row.lastName}
                          <span className="ml-2 text-[11px] text-slate-400">
                            {row.role}
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-400">Système</span>
                      )}
                    </TableCell>
                    <TableCell className="text-[13px] text-slate-700">
                      {AUDIT_LABELS[row.action] ?? row.action}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-500">
                      {ENTITY_LABELS[row.entityType] ?? row.entityType}
                      {row.entityId ? (
                        <span className="ml-1 font-mono text-[10px] text-slate-400">
                          {row.entityId.slice(0, 8)}
                        </span>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="mt-3 flex items-center justify-between text-[12px] text-slate-500">
        <span>{total} entrée(s)</span>
        <div className="flex items-center gap-2">
          <span>
            Page {page} sur {pages}
          </span>
          {page > 1 ? (
            <Link
              href={`/admin/journal?page=${page - 1}`}
              className="rounded-md border border-slate-200 px-2 py-1 hover:bg-white"
            >
              Précédent
            </Link>
          ) : null}
          {page < pages ? (
            <Link
              href={`/admin/journal?page=${page + 1}`}
              className="rounded-md border border-slate-200 px-2 py-1 hover:bg-white"
            >
              Suivant
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
