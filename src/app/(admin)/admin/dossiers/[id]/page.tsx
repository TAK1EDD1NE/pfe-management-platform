import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { getDossier } from "@/lib/services/documents";
import { PageHeader } from "@/components/app-shell";
import {
  DossierChecklist,
  DossierStatusBanner,
  DocumentsTable,
} from "@/components/documents/dossier";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminDossierDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePage("ADMIN");
  const { id } = await params;
  const db = await getDb();
  const dossier = await getDossier(db, id);
  if (!dossier) notFound();

  return (
    <div>
      <Link
        href="/admin/dossiers"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="size-3.5" />
        Retour aux dossiers
      </Link>

      <PageHeader
        title={`${dossier.studentLastName} ${dossier.studentFirstName}`}
        description={`${dossier.departmentName} · ${dossier.cohortCode} · ${dossier.groupName}`}
      />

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
            <CardTitle className="text-sm">Projet</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-4 text-[13px] text-slate-600">
            <p>
              <span className="text-slate-400">Sujet :</span> {dossier.subjectTitle}
            </p>
            <p>
              <span className="text-slate-400">Encadrant :</span>{" "}
              {dossier.teacherFirstName} {dossier.teacherLastName}
            </p>
            <p>
              <span className="text-slate-400">Affecté le :</span>{" "}
              {dossier.assignedAt.toLocaleDateString("fr-FR")}
            </p>
            <p className="pt-2 text-[12px] text-slate-400">
              La programmation de la soutenance sera disponible au sprint 3, une fois le
              dossier complet.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
