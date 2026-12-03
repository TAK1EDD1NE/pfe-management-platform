import Link from "next/link";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { listStudentApplications } from "@/lib/services/applications";
import { PageHeader } from "@/components/app-shell";
import { ApplicationStatusBadge } from "@/components/applications/application-status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { withdrawAction } from "@/lib/actions/student-applications";

export const dynamic = "force-dynamic";

export default async function StudentApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const user = await requirePage("STUDENT");
  const flash = await searchParams;
  const db = await getDb();
  const rows = await listStudentApplications(db, user.userId);

  return (
    <div>
      <PageHeader
        title="Mes candidatures"
        description="Suivez l'état de vos candidatures et retirez celles qui sont encore en attente."
        actions={
          <Link
            href="/etudiant/sujets"
            className="text-[12px] font-medium text-blue-700 hover:underline"
          >
            Parcourir les sujets
          </Link>
        }
      />

      {flash.ok ? (
        <Alert className="mb-4 border-emerald-200 bg-emerald-50 text-emerald-800">
          <AlertDescription>Votre candidature a été retirée.</AlertDescription>
        </Alert>
      ) : null}
      {flash.error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{flash.error}</AlertDescription>
        </Alert>
      ) : null}

      <Card className="gap-0 border-slate-200 shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Sujet</TableHead>
                <TableHead>Enseignant</TableHead>
                <TableHead className="w-32">Déposée le</TableHead>
                <TableHead className="w-40">Statut</TableHead>
                <TableHead className="w-64">Décision</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-[13px] text-slate-500"
                  >
                    Vous n&apos;avez déposé aucune candidature.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="max-w-0 pl-4">
                      <Link
                        href={`/etudiant/sujets/${row.subjectId}`}
                        className="block truncate text-[13px] font-medium text-slate-900 hover:text-blue-800"
                      >
                        {row.subjectTitle}
                      </Link>
                    </TableCell>
                    <TableCell className="text-[13px] text-slate-600">
                      {row.teacherFirstName} {row.teacherLastName}
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-500">
                      {row.createdAt.toLocaleDateString("fr-FR")}
                    </TableCell>
                    <TableCell>
                      <ApplicationStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="text-[12px] text-slate-500">
                      {row.decisionNote ?? "—"}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {row.status === "PENDING" ? (
                        <form action={withdrawAction}>
                          <input type="hidden" name="applicationId" value={row.id} />
                          <Button type="submit" variant="outline" size="sm">
                            Retirer
                          </Button>
                        </form>
                      ) : null}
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
