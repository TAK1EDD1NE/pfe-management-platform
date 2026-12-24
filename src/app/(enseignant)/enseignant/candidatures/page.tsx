import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import type { ApplicationStatus } from "@/lib/db/schema";
import {
  listAssignmentSubjects,
  listTeacherApplications,
} from "@/lib/services/applications";
import { PageHeader } from "@/components/app-shell";
import { ApplicationStatusBadge } from "@/components/applications/application-status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { fr } from "@/lib/i18n/fr";
import { decideApplicationAction } from "@/lib/actions/teacher-applications";

export const dynamic = "force-dynamic";

const STATUSES: ApplicationStatus[] = [
  "PENDING",
  "ACCEPTED",
  "REFUSED",
  "WITHDRAWN",
];

export default async function TeacherApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    subjectId?: string;
    status?: string;
    ok?: string;
    error?: string;
  }>;
}) {
  const user = await requirePage("TEACHER");
  const params = await searchParams;
  const status = STATUSES.includes(params.status as ApplicationStatus)
    ? (params.status as ApplicationStatus)
    : undefined;

  const db = await getDb();
  const [rows, subjects] = await Promise.all([
    listTeacherApplications(db, user.userId, {
      subjectId: params.subjectId,
      status,
    }),
    listAssignmentSubjects(db, user.userId),
  ]);

  return (
    <div>
      <PageHeader
        title="Candidatures"
        description="Examinez les demandes reçues sur vos sujets, acceptez un étudiant ou refusez une candidature."
      />

      {params.ok ? (
        <Alert className="mb-4 border-emerald-200 bg-emerald-50 text-emerald-800">
          <AlertDescription>La décision a été enregistrée.</AlertDescription>
        </Alert>
      ) : null}
      {params.error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{params.error}</AlertDescription>
        </Alert>
      ) : null}

      <form
        action="/enseignant/candidatures"
        className="mb-4 flex flex-wrap items-center gap-2"
      >
        <select
          name="subjectId"
          defaultValue={params.subjectId ?? ""}
          className="h-8 rounded-lg border border-input bg-white px-2.5 text-sm"
        >
          <option value="">Tous mes sujets</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.title}
            </option>
          ))}
        </select>
        <select
          name="status"
          defaultValue={status ?? ""}
          className="h-8 rounded-lg border border-input bg-white px-2.5 text-sm"
        >
          <option value="">Tous les statuts</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {fr.applicationStatuses[value]}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" size="sm">
          Filtrer
        </Button>
      </form>

      {rows.length === 0 ? (
        <Card className="border-slate-200 shadow-none">
          <CardContent className="py-16 text-center text-[13px] text-slate-500">
            Aucune candidature pour ces filtres.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <Card
              key={row.id}
              data-testid={`application-${row.id}`}
              className="gap-0 border-slate-200 shadow-none"
            >
              <CardContent className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[14px] font-semibold text-slate-900">
                      {row.studentFirstName} {row.studentLastName}
                      <span className="ml-2 text-[11px] font-normal text-slate-400">
                        {row.studentNumber}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate-500">
                      {row.cohortCode} · {row.groupName} · {row.subjectTitle}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={row.status} />
                </div>

                {row.motivation ? (
                  <p className="mt-3 rounded-md bg-slate-50 p-3 text-[12px] leading-relaxed text-slate-600">
                    {row.motivation}
                  </p>
                ) : null}

                {row.status === "PENDING" ? (
                  <form
                    action={decideApplicationAction}
                    className="mt-3 flex flex-wrap items-end gap-2"
                  >
                    <input type="hidden" name="applicationId" value={row.id} />
                    <div className="min-w-64 flex-1">
                      <label
                        htmlFor={`note-${row.id}`}
                        className="text-[11px] font-medium text-slate-500"
                      >
                        Note de décision (facultative)
                      </label>
                      <Textarea
                        id={`note-${row.id}`}
                        name="note"
                        rows={2}
                        className="mt-1"
                        placeholder="Commentaire visible par l'étudiant…"
                      />
                    </div>
                    <div className="flex items-center gap-2 pb-0.5">
                      <Button
                        type="submit"
                        name="decision"
                        value="ACCEPTED"
                        className="bg-emerald-700 hover:bg-emerald-800"
                        size="sm"
                      >
                        Accepter et affecter
                      </Button>
                      <Button
                        type="submit"
                        name="decision"
                        value="REFUSED"
                        variant="destructive"
                        size="sm"
                      >
                        Refuser
                      </Button>
                    </div>
                  </form>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
