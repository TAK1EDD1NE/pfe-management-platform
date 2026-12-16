import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { getDefense, getDefenseReport } from "@/lib/services/defenses";
import { PageHeader } from "@/components/app-shell";
import { DefenseStatusBadge } from "@/components/defenses/defense-status-badge";
import { DefenseReportCard } from "@/components/defenses/report-card";
import { DefenseReportForm } from "@/components/defenses/report-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function TeacherDefenseDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const user = await requirePage("TEACHER");
  const { id } = await params;
  const flash = await searchParams;
  const db = await getDb();
  const defense = await getDefense(db, id);
  if (!defense) notFound();

  const involved =
    defense.teacherId === user.userId ||
    defense.jury.some((member) => member.teacherId === user.userId);
  if (!involved) notFound();

  const report = await getDefenseReport(db, id);
  const isPresident = defense.jury.some(
    (member) => member.teacherId === user.userId && member.role === "PRESIDENT",
  );
  const canReport =
    isPresident &&
    !report &&
    (defense.status === "SCHEDULED" || defense.status === "HELD");

  return (
    <div>
      <Link
        href="/enseignant/soutenances"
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

      {flash.ok === "report" ? (
        <Alert className="mb-4 border-emerald-200 bg-emerald-50 text-emerald-800">
          <AlertDescription>Le rapport a été déposé.</AlertDescription>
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

          {report ? <DefenseReportCard report={report} /> : null}
        </div>

        <div className="space-y-6">
          {canReport ? (
            <DefenseReportForm
              defenseId={defense.id}
              redirectTo={`/enseignant/soutenances/${defense.id}`}
            />
          ) : null}
          {!report && !canReport ? (
            <Card className="border-slate-200 shadow-none">
              <CardContent className="py-8 text-center text-[13px] text-slate-500">
                Le rapport sera déposé par le président du jury après la soutenance.
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
