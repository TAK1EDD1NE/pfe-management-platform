import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileUp } from "lucide-react";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { getDossier } from "@/lib/services/documents";
import { PageHeader } from "@/components/app-shell";
import {
  DossierChecklist,
  DossierStatusBanner,
  DocumentsTable,
} from "@/components/documents/dossier";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function TeacherDossierPage({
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
  const dossier = await getDossier(db, id);

  if (!dossier || dossier.teacherId !== user.userId) notFound();

  return (
    <div>
      <Link
        href="/enseignant/etudiants"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="size-3.5" />
        Retour à mes étudiants
      </Link>

      <PageHeader
        title={`${dossier.studentLastName} ${dossier.studentFirstName}`}
        description={`${dossier.cohortCode} · ${dossier.groupName} · ${dossier.subjectTitle}`}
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
        <DocumentsTable dossier={dossier} />

        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Autorisation de soutenance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <p className="text-[12px] text-slate-500">
              Déposez l&apos;autorisation lorsque le travail est suffisamment avancé.
              L&apos;étudiant est notifié immédiatement.
            </p>
            <form
              action="/api/documents/upload"
              method="post"
              encType="multipart/form-data"
              className="space-y-2"
            >
              <input type="hidden" name="assignmentId" value={dossier.id} />
              <input type="hidden" name="kind" value="AUTHORIZATION" />
              <input
                type="hidden"
                name="redirectTo"
                value={`/enseignant/etudiants/${dossier.id}`}
              />
              <input
                type="file"
                name="file"
                accept="application/pdf,.pdf"
                required
                className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-[11px] file:font-medium"
              />
              <Button type="submit" className="w-full bg-blue-800 hover:bg-blue-900">
                <FileUp className="size-4" />
                Déposer l&apos;autorisation
              </Button>
              <p className="text-[10px] text-slate-400">
                PDF uniquement · 15 Mo maximum · un nouveau dépôt remplace la version
                précédente
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
