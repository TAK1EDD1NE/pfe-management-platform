import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { AssignmentRow } from "@/lib/services/applications";
import { fr } from "@/lib/i18n/fr";

const COLUMNS: Array<{ label: string; width: number; value: (row: AssignmentRow) => string }> = [
  {
    label: "Étudiant",
    width: 120,
    value: (row) => `${row.studentLastName} ${row.studentFirstName}`,
  },
  { label: "N°", width: 55, value: (row) => row.studentNumber },
  { label: "Département", width: 80, value: (row) => row.departmentName },
  { label: "Promotion", width: 95, value: (row) => row.cohortCode },
  { label: "Groupe", width: 45, value: (row) => row.groupName },
  { label: "Sujet de PFE", width: 165, value: (row) => row.subjectTitle },
  {
    label: "Encadrant",
    width: 95,
    value: (row) => `${row.teacherLastName} ${row.teacherFirstName}`,
  },
  {
    label: "Affecté le",
    width: 55,
    value: (row) => row.assignedAt.toLocaleDateString("fr-FR"),
  },
  { label: "Statut", width: 55, value: (row) => fr.assignmentStatuses[row.status] },
];

function truncate(
  text: string,
  font: { widthOfTextAtSize: (text: string, size: number) => number },
  size: number,
  maxWidth: number,
): string {
  if (font.widthOfTextAtSize(text, size) <= maxWidth) return text;
  let value = text;
  while (value.length > 0 && font.widthOfTextAtSize(`${value}…`, size) > maxWidth) {
    value = value.slice(0, -1);
  }
  return `${value}…`;
}

export async function buildAssignmentsPdf(
  rows: AssignmentRow[],
  generatedAt: Date = new Date(),
): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const pageWidth = 842;
  const pageHeight = 595;
  const margin = 30;
  let page = document.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const drawHeader = (withTitle: boolean) => {
    if (withTitle) {
      page.drawText("ESTIN — État récapitulatif des affectations PFE", {
        x: margin,
        y: y - 14,
        size: 14,
        font: bold,
        color: rgb(0.12, 0.25, 0.6),
      });
      y -= 22;
      page.drawText(
        `Généré le ${generatedAt.toLocaleDateString("fr-FR")} à ${generatedAt.toLocaleTimeString("fr-FR")} · ${rows.length} affectation(s)`,
        { x: margin, y, size: 9, font, color: rgb(0.4, 0.4, 0.4) },
      );
      y -= 18;
    }

    page.drawRectangle({
      x: margin,
      y: y - 14,
      width: pageWidth - margin * 2,
      height: 16,
      color: rgb(0.9, 0.93, 0.98),
    });
    let x = margin + 4;
    for (const column of COLUMNS) {
      page.drawText(column.label, {
        x,
        y: y - 10,
        size: 7.5,
        font: bold,
        color: rgb(0.15, 0.2, 0.35),
      });
      x += column.width;
    }
    y -= 16;
  };

  drawHeader(true);

  for (const row of rows) {
    if (y < margin + 20) {
      page = document.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
      drawHeader(false);
    }
    let x = margin + 4;
    for (const column of COLUMNS) {
      page.drawText(truncate(column.value(row), font, 7.5, column.width - 6), {
        x,
        y,
        size: 7.5,
        font,
        color: rgb(0.15, 0.15, 0.15),
      });
      x += column.width;
    }
    y -= 13;
    page.drawLine({
      start: { x: margin, y: y + 4 },
      end: { x: pageWidth - margin, y: y + 4 },
      thickness: 0.3,
      color: rgb(0.88, 0.88, 0.88),
    });
  }

  if (rows.length === 0) {
    page.drawText("Aucune affectation pour ces filtres.", {
      x: margin,
      y: y - 10,
      size: 10,
      font,
      color: rgb(0.4, 0.4, 0.4),
    });
  }

  return document.save();
}

export async function buildAssignmentsXlsx(
  rows: AssignmentRow[],
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "PFE ESTIN";
  workbook.created = new Date();
  const sheet = workbook.addWorksheet("Affectations", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { header: "Étudiant", key: "student", width: 26 },
    { header: "N° étudiant", key: "number", width: 14 },
    { header: "Département", key: "department", width: 22 },
    { header: "Promotion", key: "cohort", width: 24 },
    { header: "Groupe", key: "group", width: 10 },
    { header: "Sujet de PFE", key: "subject", width: 42 },
    { header: "Encadrant", key: "teacher", width: 24 },
    { header: "Date d'affectation", key: "date", width: 18 },
    { header: "Statut", key: "status", width: 12 },
  ];

  for (const row of rows) {
    sheet.addRow({
      student: `${row.studentLastName} ${row.studentFirstName}`,
      number: row.studentNumber,
      department: row.departmentName,
      cohort: row.cohortCode,
      group: row.groupName,
      subject: row.subjectTitle,
      teacher: `${row.teacherLastName} ${row.teacherFirstName}`,
      date: row.assignedAt,
      status: fr.assignmentStatuses[row.status],
    });
  }

  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E40AF" },
  };
  sheet.getRow(1).height = 20;
  sheet.eachRow((row, index) => {
    if (index === 1) return;
    row.getCell("date").numFmt = "dd/mm/yyyy";
    row.alignment = { vertical: "middle" };
  });
  sheet.autoFilter = { from: "A1", to: `I${Math.max(1, rows.length + 1)}` };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
