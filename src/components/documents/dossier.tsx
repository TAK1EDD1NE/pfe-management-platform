import { CheckCircle2, Circle, FileText } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { DOCUMENT_LABELS, REQUIRED_KINDS } from "@/lib/domain/documents";
import type { DossierRow } from "@/lib/services/documents";
import { cn } from "@/lib/utils";

export function DossierChecklist({ dossier }: { dossier: DossierRow }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {REQUIRED_KINDS.map((kind) => {
        const doc = dossier.documents.find((item) => item.kind === kind);
        return (
          <div
            key={kind}
            className={cn(
              "flex items-start gap-2 rounded-md border p-3",
              doc
                ? "border-emerald-200 bg-emerald-50/60"
                : "border-amber-200 bg-amber-50/60",
            )}
          >
            {doc ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
            ) : (
              <Circle className="mt-0.5 size-4 shrink-0 text-amber-600" />
            )}
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-slate-800">
                {DOCUMENT_LABELS[kind]}
              </p>
              {doc ? (
                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                  v{doc.version} · {doc.uploadedAt.toLocaleDateString("fr-FR")}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-amber-700">Manquant</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DossierStatusBanner({ dossier }: { dossier: DossierRow }) {
  if (dossier.dossier.complete) {
    return (
      <Alert className="border-emerald-200 bg-emerald-50 text-emerald-800">
        <CheckCircle2 className="size-4" />
        <AlertDescription>
          Dossier complet : les trois documents obligatoires sont présents. La
          soutenance peut être programmée.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert className="border-amber-200 bg-amber-50 text-amber-900">
      <FileText className="size-4" />
      <AlertDescription>
        Dossier incomplet — manque :{" "}
        {dossier.dossier.missing.map((kind) => DOCUMENT_LABELS[kind]).join(", ")}.
      </AlertDescription>
    </Alert>
  );
}

export function DocumentsTable({
  dossier,
  canDownload = true,
}: {
  dossier: DossierRow;
  canDownload?: boolean;
}) {
  return (
    <Card className="gap-0 border-slate-200 shadow-none">
      <CardContent className="p-0">
        {dossier.documents.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-slate-500">
            Aucun document déposé pour ce dossier.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {dossier.documents.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-slate-800">
                    {DOCUMENT_LABELS[doc.kind]}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    v{doc.version} · {doc.filename} ·{" "}
                    {(doc.sizeBytes / 1024).toFixed(0)} Ko ·{" "}
                    {doc.uploadedAt.toLocaleDateString("fr-FR")}
                  </p>
                </div>
                {canDownload ? (
                  <a
                    href={`/api/documents/${doc.id}/download`}
                    className="shrink-0 text-[12px] font-medium text-blue-700 hover:underline"
                  >
                    Télécharger
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
