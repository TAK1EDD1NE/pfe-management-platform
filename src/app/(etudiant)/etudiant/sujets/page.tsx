import Link from "next/link";
import { Search, Users } from "lucide-react";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import { listPublishedSubjects } from "@/lib/services/applications";
import { PageHeader } from "@/components/app-shell";
import { ApplicationStatusBadge } from "@/components/applications/application-status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function StudentSubjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requirePage("STUDENT");
  const { q } = await searchParams;
  const db = await getDb();
  const rows = await listPublishedSubjects(db, user.userId, {
    q: (q ?? "").trim() || undefined,
  });

  return (
    <div>
      <PageHeader
        title="Sujets disponibles"
        description="Consultez les sujets validés par l'administration et déposez votre candidature."
      />

      <form action="/etudiant/sujets" className="mb-5 flex max-w-xl items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute top-2 left-2.5 size-4 text-slate-400" />
          <Input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Rechercher par titre, domaine ou technologie…"
            className="pl-8"
          />
        </div>
        <Button type="submit" variant="outline">
          Rechercher
        </Button>
      </form>

      {rows.length === 0 ? (
        <Card className="border-slate-200 shadow-none">
          <CardContent className="py-16 text-center">
            <p className="text-[13px] text-slate-500">
              Aucun sujet ne correspond à votre recherche.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((row) => {
            const seatsLeft = row.capacity - row.usedSeats;
            return (
              <Card
                key={row.id}
                className="gap-0 border-slate-200 shadow-none transition-colors hover:border-slate-300"
              >
                <CardContent className="flex h-full flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/etudiant/sujets/${row.id}`}
                      className="text-[15px] font-semibold text-slate-900 hover:text-blue-800"
                    >
                      {row.title}
                    </Link>
                    {row.applicationStatus ? (
                      <ApplicationStatusBadge status={row.applicationStatus} />
                    ) : null}
                  </div>
                  <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-slate-600">
                    {row.description}
                  </p>
                  <p className="mt-3 text-[12px] text-slate-500">
                    <span className="font-medium text-slate-700">
                      {row.teacherFirstName} {row.teacherLastName}
                    </span>
                    {" · "}
                    {row.technologies}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="flex items-center gap-1.5 text-[12px] text-slate-500">
                      <Users className="size-3.5" />
                      {seatsLeft > 0
                        ? `${seatsLeft} place(s) disponible(s)`
                        : "Complet"}
                    </span>
                    <Link
                      href={`/etudiant/sujets/${row.id}`}
                      className="text-[12px] font-medium text-blue-700 hover:underline"
                    >
                      Consulter
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
