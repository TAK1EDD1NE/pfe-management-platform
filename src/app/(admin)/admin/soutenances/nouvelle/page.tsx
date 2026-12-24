import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getDb } from "@/lib/db";
import { requirePage } from "@/lib/auth/guards";
import {
  activeRooms,
  eligibleAssignments,
  juryCandidates,
} from "@/lib/services/defenses";
import { PageHeader } from "@/components/app-shell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { scheduleDefenseAction } from "@/lib/actions/defenses";

export const dynamic = "force-dynamic";

export default async function NewDefensePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requirePage("ADMIN");
  const { error } = await searchParams;
  const db = await getDb();
  const [eligible, rooms, candidates] = await Promise.all([
    eligibleAssignments(db),
    activeRooms(),
    juryCandidates("00000000-0000-0000-0000-000000000000"),
  ]);

  return (
    <div>
      <Link
        href="/admin/soutenances"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="size-3.5" />
        Retour aux soutenances
      </Link>

      <PageHeader
        title="Programmer une soutenance"
        description="Seuls les dossiers complets sans soutenance existante sont proposés. Les conflits de salle, de jury, d'étudiant et d'encadrant sont vérifiés avant l'enregistrement."
      />

      {error ? (
        <Alert variant="destructive" className="mb-4 border-red-200 bg-red-50">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {eligible.length === 0 ? (
        <Card className="border-slate-200 shadow-none">
          <CardContent className="py-12 text-center text-[13px] text-slate-500">
            Aucun dossier complet n&apos;est disponible pour la programmation.
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 border-slate-200 shadow-none">
          <CardContent className="p-0">
            <form action={scheduleDefenseAction} className="divide-y divide-slate-100">
              <div className="grid gap-4 p-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="assignmentId">Dossier</Label>
                  <select
                    id="assignmentId"
                    name="assignmentId"
                    required
                    className="h-8 w-full rounded-lg border border-input bg-white px-2.5 text-sm"
                  >
                    {eligible.map((dossier) => (
                      <option key={dossier.id} value={dossier.id}>
                        {dossier.studentLastName} {dossier.studentFirstName} —{" "}
                        {dossier.subjectTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="date">Date</Label>
                  <Input id="date" name="date" type="date" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="startTime">Début</Label>
                    <Input
                      id="startTime"
                      name="startTime"
                      type="time"
                      min="08:00"
                      max="18:00"
                      defaultValue="09:00"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="endTime">Fin</Label>
                    <Input
                      id="endTime"
                      name="endTime"
                      type="time"
                      min="08:00"
                      max="18:00"
                      defaultValue="10:00"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="roomId">Salle</Label>
                  <select
                    id="roomId"
                    name="roomId"
                    required
                    className="h-8 w-full rounded-lg border border-input bg-white px-2.5 text-sm"
                  >
                    {rooms.map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name} ({room.capacity} places)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="presidentId">Président du jury</Label>
                  <select
                    id="presidentId"
                    name="presidentId"
                    required
                    className="h-8 w-full rounded-lg border border-input bg-white px-2.5 text-sm"
                  >
                    {candidates.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.lastName} {teacher.firstName} — {teacher.department}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 p-4 sm:grid-cols-3">
                {(["jury1", "jury2", "jury3"] as const).map((field, index) => (
                  <div key={field} className="space-y-1.5">
                    <Label htmlFor={field}>Membre du jury {index + 1}</Label>
                    <select
                      id={field}
                      name={field}
                      required
                      className="h-8 w-full rounded-lg border border-input bg-white px-2.5 text-sm"
                    >
                      {candidates.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.lastName} {teacher.firstName}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 p-4">
                <Label htmlFor="notes">Observations administratives</Label>
                <Textarea id="notes" name="notes" rows={2} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 p-4">
                <p className="text-[12px] text-slate-500">
                  Le jury doit comporter trois enseignants distincts, dont le président,
                  et ne peut pas inclure l&apos;encadrant du projet.
                </p>
                <Button type="submit" className="bg-blue-800 hover:bg-blue-900">
                  Programmer la soutenance
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
