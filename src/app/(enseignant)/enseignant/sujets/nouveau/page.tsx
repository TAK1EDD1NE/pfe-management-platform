import { requirePage } from "@/lib/auth/guards";
import { PageHeader } from "@/components/app-shell";
import { SubjectForm } from "@/components/subjects/subject-form";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const dynamic = "force-dynamic";

export default async function NewSubjectPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requirePage("TEACHER");
  const { error } = await searchParams;

  return (
    <div>
      <PageHeader
        title="Nouveau sujet de PFE"
        description="Décrivez le sujet que vous souhaitez encadrer. Il restera en brouillon jusqu'à sa soumission à l'administration."
      />
      {error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <SubjectForm />
    </div>
  );
}
