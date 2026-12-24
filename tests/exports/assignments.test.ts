import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import {
  buildAssignmentsPdf,
  buildAssignmentsXlsx,
} from "@/lib/exports/assignments";
import type { AssignmentRow } from "@/lib/services/applications";

const rows: AssignmentRow[] = [
  {
    id: "a1",
    status: "ASSIGNED",
    assignedAt: new Date("2026-11-20T10:00:00Z"),
    validatedAt: null,
    studentFirstName: "Amine",
    studentLastName: "Mansouri",
    studentNumber: "20260001",
    subjectId: "s1",
    studentId: "etu-0083",
    teacherId: "ens-0010",
    departmentName: "Département intelligence artificielle et science des données",
    cohortCode: "3CS-IA",
    groupName: "SI-1",
    subjectTitle: "Plateforme de gestion des projets de fin d'études",
    teacherFirstName: "Rachid",
    teacherLastName: "Meziane",
  },
];

describe("assignment exports", () => {
  it("builds a PDF document", async () => {
    const pdf = await buildAssignmentsPdf(rows, new Date("2026-11-21T09:00:00Z"));
    const header = new TextDecoder().decode(pdf.slice(0, 5));
    expect(header).toBe("%PDF-");
    expect(pdf.byteLength).toBeGreaterThan(1000);
  });

  it("builds an Excel workbook with the expected columns and rows", async () => {
    const buffer = await buildAssignmentsXlsx(rows);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    const sheet = workbook.getWorksheet("Affectations");

    expect(sheet).toBeTruthy();
    expect(sheet!.getRow(1).getCell(1).value).toBe("Étudiant");
    expect(sheet!.getRow(1).getCell(6).value).toBe("Sujet de PFE");
    expect(sheet!.getRow(2).getCell(1).value).toBe("Mansouri Amine");
    expect(sheet!.getRow(2).getCell(9).value).toBe("Affecté");
  });
});
