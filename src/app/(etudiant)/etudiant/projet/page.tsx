import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { getStudentProject } from "@/lib/services/documents";
import { PageHeader } from "@/components/app-shell";
import {
  DossierChecklist,
  DossierStatusBanner,
  DocumentsTable,
} from "@/components/documents/dossier";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DOCUMENT_LABELS } from "@/lib/domain/documents";

export const dynamic = "force-dynamic";

export default async function StudentProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const user = await requirePage("STUDENT");
  const flash = await searchParams;
  const db = await getDb();
  const dossier = await getStudentProject(db, user.userId);

  if (!dossier) {
    return (
      <div>
        <PageHeader title="Mon projet" description="Votre projet de fin d'études." />
        <Card className="border-slate-200 shadow-none">
          <CardContent className="py-16 text-center text-[13px] text-slate-500">
            Vous n&apos;avez pas encore d&apos;affectation. Consultez les sujets
            disponibles et candidatez.
          </CardContent>
        </Card>
      </div>
    );
  }

  const uploadForm = (kind: "THESIS" | "PLAGIARISM") => {
    const existing = dossier.documents.find((doc) => doc.kind === kind);
    return (
      <form
        key={kind}
        action="/api/documents/upload"
        method="post"
        encType="multipart/form-data"
        className="space-y-2 rounded-md border border-slate-200 p-3"
      >
        <input type="hidden" name="assignmentId" value={dossier.id} />
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="redirectTo" value="/etudiant/projet" />
        <p className="text-[12px] font-medium text-slate-700">
          {DOCUMENT_LABELS[kind]}
        </p>
        <input
          type="file"
          name="file"
          accept="application/pdf,.pdf"
          required
          className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-[11px] file:font-medium"
        />
        <Button type="submit" size="sm" variant="outline" className="w-full">
          {existing ? "Remplacer le document" : "Déposer le document"}
        </Button>
        <p className="text-[10px] text-slate-400">PDF uniquement · 15 Mo maximum</p>
      </form>
    );
  };

  return (
    <div>
      <PageHeader
        title="Mon projet"
        description={`${dossier.subjectTitle} · encadrant : ${dossier.teacherFirstName} ${dossier.teacherLastName}`}
      />

      {flash.ok === "document" ? (
        <Alert className="mb-4 border-emerald-200 bg-emerald-50 text-emerald-800">
          <AlertDescription>Le document a été déposé.</AlertDescription>
        </Alert>
      ) : null}
      {flash.error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{flash.error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mb-4">
        <DossierStatusBanner dossier={dossier} />
      </div>

      <div className="mb-6">
        <DossierChecklist dossier={dossier} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <CardHeader className="mb-2 px-0">
            <CardTitle className="text-sm">Documents du dossier</CardTitle>
          </CardHeader>
          <DocumentsTable dossier={dossier} />
        </div>

        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Dépôt des documents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <p className="text-[12px] text-slate-500">
              L&apos;autorisation de soutenance est déposée par votre encadrant. Vous
              devez déposer le mémoire final et le rapport de plagiat.
            </p>
            {uploadForm("THESIS")}
            {uploadForm("PLAGIARISM")}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
