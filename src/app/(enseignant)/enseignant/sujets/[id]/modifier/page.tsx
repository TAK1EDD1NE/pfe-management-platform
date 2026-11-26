import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { subjects } from "@/lib/db/schema";
import { requirePage } from "@/lib/auth/guards";
import { canEditSubject } from "@/lib/domain/subjects";
import { PageHeader } from "@/components/app-shell";
import { SubjectForm } from "@/components/subjects/subject-form";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const dynamic = "force-dynamic";

export default async function EditSubjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requirePage("TEACHER");
  const { id } = await params;
  const { error } = await searchParams;
  const db = await getDb();

  const rows = await db
    .select()
    .from(subjects)
    .where(eq(subjects.id, id))
    .limit(1);
  const subject = rows[0];
  if (!subject || subject.teacherId !== user.userId) notFound();

  if (
    !canEditSubject({
      status: subject.status,
      role: "TEACHER",
      isOwner: true,
    })
  ) {
    return (
      <div>
        <PageHeader
          title="Sujet non modifiable"
          description="Ce sujet a été soumis ou fait déjà l'objet d'une décision."
        />
        <Alert className="border-amber-200 bg-amber-50 text-amber-800">
          <AlertDescription>
            Seuls les brouillons et les sujets à modifier peuvent être édités.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Modifier le sujet"
        description="Les modifications restent en brouillon jusqu'à une nouvelle soumission."
      />
      {error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <SubjectForm
        values={{
          id: subject.id,
          title: subject.title,
          description: subject.description,
          problem: subject.problem,
          objectives: subject.objectives,
          technologies: subject.technologies,
          skills: subject.skills,
          conditions: subject.conditions ?? "",
          capacity: subject.capacity,
        }}
      />
    </div>
  );
}
