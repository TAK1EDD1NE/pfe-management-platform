import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ArrowLeft, Send } from "lucide-react";
import { getDb } from "@/lib/db";
import { applications } from "@/lib/db/schema";
import { requirePage } from "@/lib/auth/guards";
import { getSubjectDetail } from "@/lib/services/subjects";
import { getLiveAssignment, usedSeats } from "@/lib/services/applications";
import { PageHeader } from "@/components/app-shell";
import { ApplicationStatusBadge } from "@/components/applications/application-status-badge";
import { SubjectStatusBadge } from "@/components/subjects/subject-status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { applyAction } from "@/lib/actions/student-applications";

export const dynamic = "force-dynamic";

export default async function StudentSubjectDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const user = await requirePage("STUDENT");
  const { id } = await params;
  const flash = await searchParams;
  const db = await getDb();

  const detail = await getSubjectDetail(db, id);
  if (!detail) notFound();
  const { subject } = detail;

  const seats = await usedSeats(db, id);
  const live = await getLiveAssignment(db, user.userId);
  const myApplication = await db
    .select({ status: applications.status })
    .from(applications)
    .where(
      and(eq(applications.subjectId, id), eq(applications.studentId, user.userId)),
    )
    .limit(1);

  const canApply =
    subject.status === "APPROVED" &&
    seats < subject.capacity &&
    !live &&
    !myApplication[0];

  return (
    <div>
      <Link
        href="/etudiant/sujets"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="size-3.5" />
        Retour aux sujets
      </Link>

      <PageHeader
        title={subject.title}
        description={`Proposé par ${detail.teacherFirstName} ${detail.teacherLastName}`}
        actions={<SubjectStatusBadge status={subject.status} className="h-6 px-2.5" />}
      />

      {flash.ok ? (
        <Alert className="mb-4 border-emerald-200 bg-emerald-50 text-emerald-800">
          <AlertDescription>
            Votre candidature a été enregistrée. Vous pouvez suivre son état dans
            « Mes candidatures ».
          </AlertDescription>
        </Alert>
      ) : null}
      {flash.error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{flash.error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Fiche du sujet</CardTitle>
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
              <CardTitle className="text-sm">Candidature</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-[13px]">
              <p className="text-slate-600">
                Places : {seats} / {subject.capacity}
              </p>

              {myApplication[0] ? (
                <div>
                  <p className="text-[12px] text-slate-500">Votre candidature</p>
                  <ApplicationStatusBadge
                    status={myApplication[0].status}
                    className="mt-1"
                  />
                </div>
              ) : null}

              {live ? (
                <Alert className="border-slate-200 bg-slate-50 text-slate-700">
                  <AlertDescription>
                    Vous avez déjà une affectation définitive : vous ne pouvez plus
                    candidater.
                  </AlertDescription>
                </Alert>
              ) : null}

              {canApply ? (
                <form action={applyAction} className="space-y-2">
                  <input type="hidden" name="subjectId" value={subject.id} />
                  <label
                    htmlFor="motivation"
                    className="text-[12px] font-medium text-slate-700"
                  >
                    Motivation (facultative)
                  </label>
                  <Textarea
                    id="motivation"
                    name="motivation"
                    rows={4}
                    placeholder="Expliquez en quelques lignes pourquoi ce sujet vous intéresse."
                  />
                  <Button
                    type="submit"
                    className="w-full bg-blue-800 hover:bg-blue-900"
                  >
                    <Send className="size-4" />
                    Déposer ma candidature
                  </Button>
                </form>
              ) : null}

              {subject.status !== "APPROVED" ? (
                <p className="text-[12px] text-slate-500">
                  Ce sujet n&apos;est pas ouvert aux candidatures.
                </p>
              ) : null}
              {seats >= subject.capacity ? (
                <p className="text-[12px] text-slate-500">Ce sujet est complet.</p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
