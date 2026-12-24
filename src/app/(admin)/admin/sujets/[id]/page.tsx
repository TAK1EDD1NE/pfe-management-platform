import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, CalendarDays, UserRound, Users } from "lucide-react";
import { getDb } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";
import { requirePage } from "@/lib/auth/guards";
import { resolveActors } from "@/lib/services/reference";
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
import { Textarea } from "@/components/ui/textarea";
import { AUDIT_LABELS } from "@/lib/i18n/audit";
import { reviewSubjectAction } from "../actions";

export const dynamic = "force-dynamic";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-[13px] leading-relaxed whitespace-pre-line text-slate-700">
        {children}
      </dd>
    </div>
  );
}

export default async function AdminSubjectDetail({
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
  const detail = await getSubjectDetail(db, id);
  if (!detail) notFound();

  const rawTrail = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      createdAt: auditLogs.createdAt,
      actorId: auditLogs.actorId,
    })
    .from(auditLogs)
    .where(eq(auditLogs.entityId, id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(20);
  const trailActors = await resolveActors(rawTrail.map((row) => row.actorId));
  const trail = rawTrail.map(({ actorId, ...row }) => ({
    ...row,
    firstName: actorId ? trailActors.get(actorId)?.firstName ?? null : null,
    lastName: actorId ? trailActors.get(actorId)?.lastName ?? null : null,
  }));

  const { subject } = detail;
  const waiting = subject.status === "SUBMITTED" || subject.status === "UNDER_REVIEW";

  return (
    <div>
      <Link
        href="/admin/sujets"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="size-3.5" />
        Retour aux sujets
      </Link>

      <PageHeader
        title={subject.title}
        description={`Proposé par ${detail.teacherFirstName} ${detail.teacherLastName} · année ${subject.academicYear}`}
        actions={<SubjectStatusBadge status={subject.status} className="h-6 px-2.5" />}
      />

      {flash.ok ? (
        <Alert className="mb-4 border-emerald-200 bg-emerald-50 text-emerald-800">
          <AlertDescription>La décision a été enregistrée et le suivi mis à jour.</AlertDescription>
        </Alert>
      ) : null}
      {flash.error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{flash.error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Fiche descriptive</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <dl className="space-y-5">
                <Field label="Description">{subject.description}</Field>
                <Field label="Problématique">{subject.problem}</Field>
                <Field label="Objectifs et résultats attendus">{subject.objectives}</Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Technologies et outils">{subject.technologies}</Field>
                  <Field label="Compétences préalables">{subject.skills}</Field>
                </div>
                <Field label="Conditions particulières">
                  {subject.conditions || "Aucune"}
                </Field>
              </dl>
            </CardContent>
          </Card>

          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Historique de la décision</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {trail.length === 0 ? (
                <p className="px-4 py-8 text-center text-[13px] text-slate-500">
                  Aucune action enregistrée pour ce sujet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {trail.map((entry) => (
                    <li key={entry.id} className="flex items-start justify-between gap-4 px-4 py-2.5">
                      <div>
                        <p className="text-[12px] text-slate-700">
                          <span className="font-medium">
                            {entry.firstName ?? "Système"} {entry.lastName ?? ""}
                          </span>{" "}
                          · {AUDIT_LABELS[entry.action] ?? entry.action}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {entry.createdAt.toLocaleString("fr-FR")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="gap-0 border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-100 py-3">
              <CardTitle className="text-sm">Informations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-[13px]">
              <p className="flex items-center gap-2 text-slate-600">
                <UserRound className="size-4 text-slate-400" />
                {detail.teacherFirstName} {detail.teacherLastName}
              </p>
              <p className="flex items-center gap-2 text-slate-600">
                <Users className="size-4 text-slate-400" />
                Capacité : {subject.capacity} étudiant
                {subject.capacity > 1 ? "s" : ""}
              </p>
              <p className="flex items-center gap-2 text-slate-600">
                <CalendarDays className="size-4 text-slate-400" />
                Soumis le{" "}
                {subject.submittedAt
                  ? subject.submittedAt.toLocaleDateString("fr-FR")
                  : "—"}
              </p>
              <p className="text-[12px] text-slate-400">
                Créé le {subject.createdAt.toLocaleDateString("fr-FR")}
              </p>
            </CardContent>
          </Card>

          {waiting ? (
            <Card className="gap-0 border-slate-200 shadow-none">
              <CardHeader className="border-b border-slate-100 py-3">
                <CardTitle className="text-sm">Décision administrative</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <form action={reviewSubjectAction} className="space-y-3">
                  <input type="hidden" name="subjectId" value={subject.id} />
                  <div className="space-y-1.5">
                    <label
                      htmlFor="comment"
                      className="text-[12px] font-medium text-slate-700"
                    >
                      Commentaire (obligatoire pour un refus ou une demande de
                      modification)
                    </label>
                    <Textarea
                      id="comment"
                      name="comment"
                      rows={4}
                      placeholder="Motif de la décision, points à corriger…"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button
                      type="submit"
                      name="decision"
                      value="APPROVED"
                      className="bg-emerald-700 hover:bg-emerald-800"
                    >
                      Valider et publier
                    </Button>
                    <Button
                      type="submit"
                      name="decision"
                      value="CHANGES_REQUESTED"
                      variant="outline"
                    >
                      Demander des modifications
                    </Button>
                    <Button
                      type="submit"
                      name="decision"
                      value="REFUSED"
                      variant="destructive"
                    >
                      Refuser le sujet
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Card className="gap-0 border-slate-200 shadow-none">
              <CardHeader className="border-b border-slate-100 py-3">
                <CardTitle className="text-sm">Décision enregistrée</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 text-[13px] text-slate-600">
                <p>
                  Statut actuel : <SubjectStatusBadge status={subject.status} />
                </p>
                {subject.adminComment ? (
                  <p className="mt-3 rounded-md bg-slate-50 p-3 text-[12px] whitespace-pre-line text-slate-600">
                    {subject.adminComment}
                  </p>
                ) : null}
                {subject.publishedAt ? (
                  <p className="mt-3 text-[12px] text-slate-500">
                    Publié le {subject.publishedAt.toLocaleDateString("fr-FR")}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
