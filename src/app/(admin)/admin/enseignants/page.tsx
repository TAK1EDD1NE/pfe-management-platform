import { count } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { subjects } from "@/lib/db/schema";
import { requirePage } from "@/lib/auth/guards";
import { listDepartments, listTeachers } from "@/lib/services/reference";
import { PageHeader } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AdminTeachersPage() {
  await requirePage("ADMIN");
  const db = await getDb();

  const [teachers, departments, counts] = await Promise.all([
    listTeachers(),
    listDepartments(),
    db
      .select({ teacherId: subjects.teacherId, value: count() })
      .from(subjects)
      .groupBy(subjects.teacherId),
  ]);
  const departmentById = new Map(
    departments.map((department) => [department.id, department.name]),
  );
  const countByTeacher = new Map(
    counts.map((row) => [row.teacherId, Number(row.value)]),
  );
  const rows = teachers
    .map((teacher) => ({
      id: teacher.id,
      firstName: teacher.firstName,
      lastName: teacher.lastName,
      email: teacher.institutionalEmail,
      department: departmentById.get(teacher.departmentId) ?? teacher.departmentId,
      subjectCount: countByTeacher.get(teacher.id) ?? 0,
    }))
    .sort((a, b) => a.lastName.localeCompare(b.lastName));

  return (
    <div>
      <PageHeader
        title="Enseignants"
        description="Enseignants du référentiel ESTIN (P2), disponibles pour l'encadrement et les jurys."
      />

      <Card className="gap-0 border-slate-200 shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Enseignant</TableHead>
                <TableHead>Département</TableHead>
                <TableHead className="w-40 text-right">Sujets proposés</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="pl-4 text-[13px] font-medium text-slate-900">
                    {row.firstName} {row.lastName}
                  </TableCell>
                  <TableCell className="text-[13px] text-slate-600">
                    {row.department}
                  </TableCell>
                  <TableCell className="text-right text-[13px] tabular-nums text-slate-600">
                    {row.subjectCount}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
