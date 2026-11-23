import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import type { SubjectInput } from "@/lib/validation/subject";
import { saveSubjectAction } from "@/lib/actions/teacher-subjects";

export type SubjectFormValues = Partial<SubjectInput> & { id?: string };

export function SubjectForm({
  values,
}: {
  values?: SubjectFormValues;
}) {
  return (
    <Card className="gap-0 border-slate-200 shadow-none">
      <CardContent className="p-0">
        <form action={saveSubjectAction} className="divide-y divide-slate-100">
          {values?.id ? (
            <input type="hidden" name="id" value={values.id} />
          ) : null}

          <div className="grid gap-4 p-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="title">
                Titre du sujet <span className="text-red-600">*</span>
              </Label>
              <Input
                id="title"
                name="title"
                required
                minLength={5}
                maxLength={160}
                defaultValue={values?.title ?? ""}
                placeholder="Ex. Plateforme de gestion des projets de fin d'études"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="capacity">Étudiants par sujet</Label>
              <select
                id="capacity"
                name="capacity"
                defaultValue={String(values?.capacity ?? 1)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {[1, 2, 3, 4].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5 p-4">
            <Label htmlFor="description">
              Description détaillée <span className="text-red-600">*</span>
            </Label>
            <Textarea
              id="description"
              name="description"
              rows={4}
              required
              minLength={40}
              defaultValue={values?.description ?? ""}
              placeholder="Contexte du projet, périmètre fonctionnel, résultats attendus…"
            />
          </div>

          <div className="grid gap-4 p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="problem">
                Problématique <span className="text-red-600">*</span>
              </Label>
              <Textarea
                id="problem"
                name="problem"
                rows={3}
                required
                minLength={20}
                defaultValue={values?.problem ?? ""}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="objectives">
                Objectifs et résultats attendus <span className="text-red-600">*</span>
              </Label>
              <Textarea
                id="objectives"
                name="objectives"
                rows={3}
                required
                minLength={20}
                defaultValue={values?.objectives ?? ""}
              />
            </div>
          </div>

          <div className="grid gap-4 p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="technologies">
                Technologies et outils <span className="text-red-600">*</span>
              </Label>
              <Input
                id="technologies"
                name="technologies"
                required
                defaultValue={values?.technologies ?? ""}
                placeholder="Next.js, PostgreSQL, Drizzle ORM…"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="skills">
                Compétences préalables <span className="text-red-600">*</span>
              </Label>
              <Input
                id="skills"
                name="skills"
                required
                defaultValue={values?.skills ?? ""}
                placeholder="TypeScript, SQL, Git…"
              />
            </div>
          </div>

          <div className="space-y-1.5 p-4">
            <Label htmlFor="conditions">Conditions particulières</Label>
            <Textarea
              id="conditions"
              name="conditions"
              rows={2}
              defaultValue={values?.conditions ?? ""}
              placeholder="Contraintes, prérequis, matériel nécessaire…"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/60 p-4">
            <p className="text-[12px] text-slate-500">
              Un sujet soumis ne peut plus être modifié jusqu&apos;à la décision de
              l&apos;administration.
            </p>
            <div className="flex items-center gap-2">
              <Button type="submit" name="intent" value="draft" variant="outline">
                Enregistrer le brouillon
              </Button>
              <Button
                type="submit"
                name="intent"
                value="submit"
                className="bg-blue-800 hover:bg-blue-900"
              >
                Soumettre à validation
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
