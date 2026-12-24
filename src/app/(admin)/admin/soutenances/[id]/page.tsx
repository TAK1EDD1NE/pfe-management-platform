import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarCheck2 } from "lucide-react";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { getDefense, getDefenseReport } from "@/lib/services/defenses";
import { getDossier } from "@/lib/services/documents";
import { PageHeader } from "@/components/app-shell";
import { DefenseStatusBadge } from "@/components/defenses/defense-status-badge";
import { DefenseReportCard } from "@/components/defenses/report-card";
import { DefenseReportForm } from "@/components/defenses/report-form";
import { DossierChecklist } from "@/components/documents/dossier";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cancelDefenseAction, markHeldAction } from "@/lib/actions/defenses";

export const dynamic = "force-dynamic";

export default async function AdminDefenseDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePage("ADMIN");
  const { id } = await params;
  const flash = await searchParams;
  const db = await getDb();
  const defense = await getDefense(db, id);
  if (!defense) notFound();

  const [report, dossier] = await Promise.all([
    getDefenseReport(db, id),
    getDossier(db, defense.assignmentId),
  ]);

  const canReport =
    !report && (defense.status === "SCHEDULED" || defense.status === "HELD");

  return (
    <div>
      <Link
        href="/admin/soutenances"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="size-3.5" />
        Retour aux soutenances
      </Link>

      <PageHeader
        title={`${defense.studentLastName} ${defense.studentFirstName}`}
        description={`${defense.subjectTitle} · ${new Date(`${defense.date}T00:00:00`).toLocaleDateString("fr-FR")} · ${defense.startTime}–${defense.endTime} · ${defense.roomName}`}
        actions={<DefenseStatusBadge status={defense.status} className="h-6 px-2.5" />}
      />

      {flash.ok ? (
        <Alert className="mb-4 border-emerald-200 bg-emerald-50 text-emerald-800">
          <AlertDescription>L&apos;opération a été enregistrée.</AlertDescription>
        </Alert>
      ) : null}
      {flash.error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{flash.error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Informations</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 pt-4 text-[13px] sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                  Étudiant
                </p>
                <p className="mt-1 text-slate-700">
                  {defense.studentLastName} {defense.studentFirstName} (
                  {defense.studentNumber})
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                  Département
                </p>
                <p className="mt-1 text-slate-700">
                  {defense.departmentName} · {defense.cohortCode} ·{" "}
                  {defense.groupName}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                  Encadrant
                </p>
                <p className="mt-1 text-slate-700">
                  {defense.teacherFirstName} {defense.teacherLastName}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                  Salle
                </p>
                <p className="mt-1 text-slate-700">
                  {defense.roomName} ({defense.roomCapacity} places)
                </p>
              </div>
              {defense.notes ? (
                <div className="sm:col-span-2">
                  <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                    Observations
                  </p>
                  <p className="mt-1 whitespace-pre-line text-slate-700">
                    {defense.notes}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Jury</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y divide-slate-100">
                {defense.jury.map((member) => (
                  <li
                    key={member.teacherId}
                    className="flex items-center justify-between px-4 py-2.5 text-[13px]"
                  >
                    <span className="text-slate-700">
                      {member.lastName} {member.firstName}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {member.role === "PRESIDENT" ? "Président" : "Membre"}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {dossier ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-medium text-slate-900">Dossier</h2>
                <Link
                  href={`/admin/dossiers/${dossier.id}`}
                  className="text-[12px] font-medium text-blue-700 hover:underline"
                >
                  Ouvrir le dossier
                </Link>
              </div>
              <DossierChecklist dossier={dossier} />
            </div>
          ) : null}

          {report ? <DefenseReportCard report={report} /> : null}
        </div>

        <div className="space-y-6">
          {canReport ? (
            <DefenseReportForm
              defenseId={defense.id}
              redirectTo={`/admin/soutenances/${defense.id}`}
            />
          ) : null}

          {defense.status === "SCHEDULED" ? (
            <Card className="gap-0 border-slate-200 shadow-none">
              <CardHeader className="border-b border-slate-100 py-3">
                <CardTitle className="text-sm">Suivi</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <form action={markHeldAction}>
                  <input type="hidden" name="defenseId" value={defense.id} />
                  <Button type="submit" variant="outline" className="w-full">
                    <CalendarCheck2 className="size-4" />
                    Marquer comme réalisée
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {defense.status !== "CANCELLED" && defense.status !== "REPORT_SUBMITTED" ? (
            <Card className="gap-0 border-slate-200 shadow-none">
              <CardHeader className="border-b border-slate-100 py-3">
                <CardTitle className="text-sm">Annulation</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <form action={cancelDefenseAction} className="space-y-2">
                  <input type="hidden" name="defenseId" value={defense.id} />
                  <Input
                    name="reason"
                    placeholder="Motif d'annulation (obligatoire)"
                    required
                    minLength={5}
                  />
                  <Button type="submit" variant="destructive" className="w-full">
                    Annuler la soutenance
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
