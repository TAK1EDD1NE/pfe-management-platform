import { NextResponse, type NextRequest } from "next/server";
import { AuthError, requireRole } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import type { AssignmentStatus } from "@/lib/db/schema";
import { listAssignments } from "@/lib/services/applications";
import {
  buildAssignmentsPdf,
  buildAssignmentsXlsx,
} from "@/lib/exports/assignments";

export const dynamic = "force-dynamic";

const STATUSES: AssignmentStatus[] = ["ASSIGNED", "VALIDATED", "CANCELLED"];

export async function GET(request: NextRequest) {
  try {
    await requireRole("ADMIN");
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.code === "FORBIDDEN" ? "Accès refusé" : "Non authentifié" },
        { status: error.code === "FORBIDDEN" ? 403 : 401 },
      );
    }
    throw error;
  }

  const params = request.nextUrl.searchParams;
  const format = params.get("format") === "xlsx" ? "xlsx" : "pdf";
  const statusParam = params.get("status");
  const status =
    statusParam && STATUSES.includes(statusParam as AssignmentStatus)
      ? (statusParam as AssignmentStatus)
      : undefined;

  const rows = await listAssignments(await getDb(), {
    departmentId: params.get("departmentId") ?? undefined,
    cohortId: params.get("cohortId") ?? undefined,
    groupId: params.get("groupId") ?? undefined,
    teacherId: params.get("teacherId") ?? undefined,
    status,
    q: params.get("q") ?? undefined,
    limit: 5000,
  });

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "xlsx") {
    const buffer = await buildAssignmentsXlsx(rows);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "content-type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": `attachment; filename="affectations-${stamp}.xlsx"`,
        "cache-control": "no-store",
      },
    });
  }

  const pdf = await buildAssignmentsPdf(rows);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="affectations-${stamp}.pdf"`,
      "cache-control": "no-store",
    },
  });
}
