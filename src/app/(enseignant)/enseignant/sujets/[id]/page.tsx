import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, Pencil, Send } from "lucide-react";
import { getDb } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";
import { requirePage } from "@/lib/auth/guards";
import { canEditSubject } from "@/lib/domain/subjects";
import { getSubjectDetail } from "@/lib/services/subjects";
import { PageHeader } from "@/components/app-shell";
import { SubjectStatusBadge } from "@/components/subjects/subject-status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AUDIT_LABELS } from "@/lib/i18n/audit";
import { submitSubjectAction } from "@/lib/actions/teacher-subjects";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function TeacherSubjectDetail({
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
  const detail = await getSubjectDetail(db, id);
  if (!detail || detail.subject.teacherId !== user.userId) notFound();

  const { subject } = detail;
  const editable = canEditSubject({
    status: subject.status,
    role: "TEACHER",
    isOwner: true,
  });
  const canSubmit = subject.status === "DRAFT" || subject.status === "CHANGES_REQUESTED";

  const trail = await db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.entityId, id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(15);

  return (
    <div>
      <Link
        href="/enseignant/sujets"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="size-3.5" />
        Retour à mes sujets
      </Link>

      <PageHeader
        title={subject.title}
        description={`Année universitaire ${subject.academicYear}`}
        actions={
          <div className="flex items-center gap-2">
            <SubjectStatusBadge status={subject.status} className="h-6 px-2.5" />
            {editable ? (
              <Link
                href={`/enseignant/sujets/${subject.id}/modifier`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Pencil className="size-3.5" />
                Modifier
              </Link>
            ) : null}
          </div>
        }
      />

      {flash.ok ? (
        <Alert className="mb-4 border-emerald-200 bg-emerald-50 text-emerald-800">
          <AlertDescription>Le sujet a été enregistré.</AlertDescription>
        </Alert>
      ) : null}
      {flash.error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{flash.error}</AlertDescription>
        </Alert>
      ) : null}

      {subject.adminComment ? (
        <Alert className="mb-4 border-amber-200 bg-amber-50 text-amber-900">
          <AlertDescription>
            <span className="font-medium">Commentaire de l&apos;administration :</span>{" "}
            {subject.adminComment}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Fiche descriptive</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 pt-4 text-[13px]">
            {[
              { label: "Description", value: subject.description },
              { label: "Problématique", value: subject.problem },
              { label: "Objectifs et résultats attendus", value: subject.objectives },
              { label: "Technologies et outils", value: subject.technologies },
              { label: "Compétences préalables", value: subject.skills },
              { label: "Conditions particulières", value: subject.conditions || "Aucune" },
            ].map((field) => (
              <div key={field.label}>
                <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                  {field.label}
                </p>
                <p className="mt-1 leading-relaxed whitespace-pre-line text-slate-700">
                  {field.value}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Suivi</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 text-[13px] text-slate-600">
              <p>Capacité : {subject.capacity} étudiant(s)</p>
              <p className="mt-2">
                Créé le {subject.createdAt.toLocaleDateString("fr-FR")}
              </p>
              {subject.submittedAt ? (
                <p className="mt-1">
                  Soumis le {subject.submittedAt.toLocaleDateString("fr-FR")}
                </p>
              ) : null}
              {subject.publishedAt ? (
                <p className="mt-1">
                  Validé le {subject.publishedAt.toLocaleDateString("fr-FR")}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {canSubmit ? (
            <Card className="gap-0 border-slate-200 shadow-none">
              <CardHeader className="border-b border-slate-100 py-3">
                <CardTitle className="text-sm">Soumission</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <form action={submitSubjectAction} className="space-y-3">
                  <input type="hidden" name="subjectId" value={subject.id} />
                  <p className="text-[12px] text-slate-500">
                    Une fois soumis, le sujet sera examiné par l&apos;administration et
                    ne pourra plus être modifié jusqu&apos;à sa décision.
                  </p>
                  <Button
                    type="submit"
                    className="w-full bg-blue-800 hover:bg-blue-900"
                  >
                    <Send className="size-4" />
                    Soumettre à validation
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : null}

          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Historique</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y divide-slate-100">
                {trail.map((entry) => (
                  <li key={entry.id} className="px-4 py-2.5">
                    <p className="text-[12px] text-slate-700">
                      {AUDIT_LABELS[entry.action] ?? entry.action}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {entry.createdAt.toLocaleString("fr-FR")}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
