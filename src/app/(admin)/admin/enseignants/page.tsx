import { asc, count, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { subjects, teacherProfiles, users } from "@/lib/db/schema";
import { requirePage } from "@/lib/auth/guards";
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

  const rows = await db
    .select({
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      department: teacherProfiles.department,
      subjectCount: count(subjects.id),
    })
    .from(users)
    .leftJoin(subjects, eq(subjects.teacherId, users.id))
    .leftJoin(teacherProfiles, eq(teacherProfiles.userId, users.id))
    .where(eq(users.role, "TEACHER"))
    .groupBy(
      users.id,
      users.firstName,
      users.lastName,
      users.email,
      teacherProfiles.department,
    )
    .orderBy(asc(users.lastName));

  return (
    <div>
      <PageHeader
        title="Enseignants"
        description="Comptes enseignants disponibles pour l'encadrement et les jurys."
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
                    {Number(row.subjectCount)}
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
