import { Download, FileCheck2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEFENSE_DECISION_LABELS } from "@/lib/i18n/defenses";

export type DefenseReportView = {
  id: string;
  decision: string;
  grade: string;
  observations: string | null;
  submittedAt: Date;
  documentId: string;
  authorFirstName: string;
  authorLastName: string;
  filename: string;
};

export function DefenseReportCard({ report }: { report: DefenseReportView }) {
  return (
    <Card className="gap-0 border-slate-200 shadow-none">
      <CardHeader className="border-b border-slate-100 py-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <FileCheck2 className="size-4 text-emerald-600" />
          Rapport de soutenance
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-4 text-[13px]">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              Décision
            </p>
            <p className="mt-1 font-medium text-slate-800">
              {DEFENSE_DECISION_LABELS[report.decision] ?? report.decision}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              Note
            </p>
            <p className="mt-1 font-medium text-slate-800">
              {Number(report.grade).toFixed(2)} / 20
            </p>
          </div>
        </div>
        {report.observations ? (
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              Observations
            </p>
            <p className="mt-1 whitespace-pre-line text-slate-600">
              {report.observations}
            </p>
          </div>
        ) : null}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <p className="text-[11px] text-slate-500">
            Déposé par {report.authorFirstName} {report.authorLastName} le{" "}
            {report.submittedAt.toLocaleDateString("fr-FR")}
          </p>
          <a
            href={`/api/documents/${report.documentId}/download`}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-700 hover:underline"
          >
            <Download className="size-3.5" />
            Télécharger
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
