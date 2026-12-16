import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { getDefenseReport, listDefenses } from "@/lib/services/defenses";
import { PageHeader } from "@/components/app-shell";
import { DefenseStatusBadge } from "@/components/defenses/defense-status-badge";
import { DefenseReportCard } from "@/components/defenses/report-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function StudentDefensePage() {
  const user = await requirePage("STUDENT");
  const db = await getDb();
  const rows = await listDefenses(db, { studentId: user.userId });
  const defense = rows[0];

  if (!defense) {
    return (
      <div>
        <PageHeader title="Ma soutenance" description="Votre soutenance de fin d'études." />
        <Card className="border-slate-200 shadow-none">
          <CardContent className="py-16 text-center text-[13px] text-slate-500">
            Aucune soutenance n&apos;est encore programmée.
          </CardContent>
        </Card>
      </div>
    );
  }

  const report = await getDefenseReport(db, defense.id);

  return (
    <div>
      <PageHeader
        title="Ma soutenance"
        description={`${defense.subjectTitle}`}
        actions={<DefenseStatusBadge status={defense.status} className="h-6 px-2.5" />}
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Convocation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-4 text-[13px] text-slate-700">
            <p>
              <span className="text-slate-400">Date :</span>{" "}
              {new Date(`${defense.date}T00:00:00`).toLocaleDateString("fr-FR", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            <p>
              <span className="text-slate-400">Horaire :</span> {defense.startTime} –{" "}
              {defense.endTime}
            </p>
            <p>
              <span className="text-slate-400">Salle :</span> {defense.roomName}
            </p>
            <p>
              <span className="text-slate-400">Encadrant :</span>{" "}
              {defense.teacherFirstName} {defense.teacherLastName}
            </p>
            {defense.notes ? (
              <p className="rounded-md bg-slate-50 p-3 text-[12px] whitespace-pre-line text-slate-600">
                {defense.notes}
              </p>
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
      </div>

      {report ? (
        <div className="mt-6">
          <DefenseReportCard report={report} />
        </div>
      ) : null}
    </div>
  );
}
