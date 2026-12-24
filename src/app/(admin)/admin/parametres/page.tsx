import { requirePage } from "@/lib/auth/guards";
import { getReferenceData } from "@/lib/services/reference";
import { ACADEMIC_YEAR, MAX_UPLOAD_BYTES } from "@/lib/config";
import { PageHeader } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requirePage("ADMIN");
  const reference = await getReferenceData();

  const moduleRows = [
    { label: "Année universitaire", value: ACADEMIC_YEAR },
    {
      label: "Taille maximale d'un document",
      value: `${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} Mo`,
    },
    { label: "Rôles", value: "Administration, Enseignant, Étudiant" },
  ];

  const referenceCounts = [
    { label: "Départements", value: reference.departments.length },
    { label: "Promotions", value: reference.cohorts.length },
    { label: "Groupes", value: reference.groups.length },
    { label: "Enseignants", value: reference.teachers.length },
    { label: "Salles", value: reference.rooms.length },
  ];

  return (
    <div>
      <PageHeader
        title="Paramètres"
        description="Configuration du module PFE et référentiel du socle ESTIN."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Module PFE</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 text-[13px]">
            {moduleRows.map((row) => (
              <div key={row.label} className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-500">{row.label}</span>
                <span className="font-medium text-slate-800">{row.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Référentiel du socle ESTIN</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-[12px] text-slate-500">
              Les personnes, départements, promotions, groupes et salles sont gérés
              dans le socle ESTIN et consultés ici en lecture seule.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {referenceCounts.map((item) => (
                <div key={item.label} className="rounded-lg border border-slate-100 px-3 py-2">
                  <p className="text-[11px] tracking-wide text-slate-500 uppercase">
                    {item.label}
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Départements</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-28 pl-4">Code</TableHead>
                  <TableHead>Nom</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reference.departments.map((department) => (
                  <TableRow key={department.id}>
                    <TableCell className="pl-4 text-[12px] text-slate-500">
                      {department.code}
                    </TableCell>
                    <TableCell className="text-[13px] text-slate-700">
                      {department.name}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="gap-0 border-slate-200 shadow-none">
          <CardHeader className="border-b border-slate-100 py-3">
            <CardTitle className="text-sm">Salles</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Salle</TableHead>
                  <TableHead className="w-24">Capacité</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reference.rooms.map((room) => (
                  <TableRow key={room.id}>
                    <TableCell className="pl-4 text-[13px] text-slate-700">
                      {room.label}
                    </TableCell>
                    <TableCell className="text-[12px] tabular-nums text-slate-600">
                      {room.capacity} places
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
