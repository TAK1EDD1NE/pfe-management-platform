import "dotenv/config";
import { sql } from "drizzle-orm";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { closeDb, getDb } from "../src/lib/db";
import { getStorage } from "../src/lib/storage";
import {
  applications,
  assignments,
  auditLogs,
  defenseReports,
  defenses,
  documents,
  juryMembers,
  notifications,
  subjects as subjectsTable,
} from "../src/lib/db/schema";
import { YEAR, seedSubjects } from "../src/lib/db/seed-data";
import { ADMIN_RECIPIENT } from "../src/lib/notifications";

// Données de démonstration du module PFE uniquement (fictives, loi 18-07).
// Les étudiants, enseignants, salles et promotions sont ceux du référentiel du socle ESTIN
// (P2, jeu de données `platform/core-data/data`), lus via /api/v1/core-data/… : on ne stocke
// ici que leurs identifiants (`etu-0083`, `ens-0010`, `sal-d002`…).

/** Étudiants du référentiel P2 utilisés par le jeu de démonstration. */
export const DEMO_STUDENTS = {
  idir: "etu-0001",
  karim: "etu-0083",
  sofiane: "etu-0084",
  imane: "etu-0086",
  nassim: "etu-0088",
  lina: "etu-0089",
  rayan: "etu-0090",
  thiziri: "etu-0091",
} as const;

export const DEMO_TEACHERS = {
  lounis: "ens-0010",
  saidi: "ens-0009",
  boukhalfa: "ens-0018",
} as const;

const applicationPlan: Array<{
  studentId: string;
  title: string;
  status: "PENDING" | "ACCEPTED" | "REFUSED";
  motivation: string;
  note?: string;
  decided?: boolean;
  validated?: boolean;
}> = [
  {
    studentId: DEMO_STUDENTS.sofiane,
    title: "Prédiction du trafic urbain par apprentissage automatique",
    status: "PENDING",
    motivation:
      "Je m'intéresse aux séries temporelles et j'ai déjà travaillé sur des données de capteurs.",
  },
  {
    studentId: DEMO_STUDENTS.imane,
    title: "Détection de fraude bancaire en temps réel",
    status: "PENDING",
    motivation: "Je souhaite approfondir la détection d'anomalies.",
  },
  {
    studentId: DEMO_STUDENTS.nassim,
    title: "Système de recommandation de parcours universitaires",
    status: "PENDING",
    motivation: "Le sujet touche à l'orientation, un problème que je connais bien.",
  },
  {
    studentId: DEMO_STUDENTS.lina,
    title: "Prédiction du trafic urbain par apprentissage automatique",
    status: "REFUSED",
    motivation: "Je souhaite découvrir le machine learning.",
    note: "Profil déjà orienté vers un autre sujet.",
    decided: true,
  },
  {
    studentId: DEMO_STUDENTS.rayan,
    title: "Assistant vocal pour personnes malvoyantes",
    status: "PENDING",
    motivation: "Intérêt pour l'accessibilité et le développement mobile.",
  },
  {
    studentId: DEMO_STUDENTS.thiziri,
    title: "Plateforme de télémédecine pour les zones rurales",
    status: "REFUSED",
    motivation: "Je veux travailler sur une application utile.",
    note: "Capacité atteinte pour ce sujet.",
    decided: true,
  },
  {
    studentId: DEMO_STUDENTS.karim,
    title: "Plateforme de télémédecine pour les zones rurales",
    status: "ACCEPTED",
    motivation: "Expérience en développement web et intérêt pour la santé numérique.",
    decided: true,
    validated: true,
  },
  {
    studentId: DEMO_STUDENTS.idir,
    title: "Détection de fraude bancaire en temps réel",
    status: "ACCEPTED",
    motivation: "J'ai suivi le module de streaming et je maîtrise Kafka.",
    decided: true,
  },
];

async function main() {
  const db = await getDb();

  await db.execute(sql`
    truncate table
      ${defenseReports}, ${juryMembers}, ${defenses}, ${documents},
      ${assignments}, ${applications}, ${subjectsTable}, ${notifications},
      ${auditLogs}
    restart identity cascade
  `);

  const subjectRows = await db
    .insert(subjectsTable)
    .values(
      seedSubjects.map((subject) => ({
        teacherId: subject.teacherId,
        title: subject.title,
        description: subject.description,
        problem: subject.problem,
        objectives: subject.objectives,
        technologies: subject.technologies,
        skills: subject.skills,
        conditions: subject.conditions ?? null,
        capacity: subject.capacity,
        status: subject.status,
        adminComment: subject.adminComment ?? null,
        academicYear: YEAR,
        submittedAt:
          subject.status === "DRAFT" ? null : new Date(subject.createdAt),
        publishedAt:
          subject.status === "APPROVED" ? new Date(subject.createdAt) : null,
        closedAt:
          subject.status === "CLOSED" ? new Date(subject.createdAt) : null,
        createdAt: new Date(subject.createdAt),
        updatedAt: new Date(subject.createdAt),
      })),
    )
    .returning();
  const subjectByTitle = new Map(subjectRows.map((row) => [row.title, row]));

  const pick = (title: string) => subjectByTitle.get(title)!;
  const assignmentByStudent = new Map<
    string,
    { id: string; subjectId: string; studentId: string; teacherId: string }
  >();

  for (const plan of applicationPlan) {
    const subject = pick(plan.title);
    const [application] = await db
      .insert(applications)
      .values({
        subjectId: subject.id,
        studentId: plan.studentId,
        motivation: plan.motivation,
        status: plan.status,
        decidedAt: plan.decided ? new Date(subject.createdAt) : null,
        decidedBy: plan.decided ? subject.teacherId : null,
        decisionNote: plan.note ?? null,
      })
      .returning();

    if (plan.status === "ACCEPTED") {
      const inserted = await db
        .insert(assignments)
        .values({
          subjectId: subject.id,
          studentId: plan.studentId,
          teacherId: subject.teacherId,
          status: plan.validated ? "VALIDATED" : "ASSIGNED",
          assignedAt: new Date(subject.createdAt),
          validatedAt: plan.validated ? new Date(subject.createdAt) : null,
        })
        .returning({ id: assignments.id });
      assignmentByStudent.set(plan.studentId, {
        id: inserted[0].id,
        subjectId: subject.id,
        studentId: plan.studentId,
        teacherId: subject.teacherId,
      });
    }

    await db.insert(auditLogs).values({
      actorId: subject.teacherId,
      action: `APPLICATION_${plan.status}`,
      entityType: "application",
      entityId: application.id,
      summary: { student: plan.studentId, subject: subject.title },
    });
  }

  async function buildSamplePdf(title: string, lines: string[]): Promise<Uint8Array> {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([595, 842]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    page.drawText("ESTIN — Projet de fin d'études 2026-2027", {
      x: 50,
      y: 790,
      size: 9,
      font,
      color: rgb(0.4, 0.4, 0.4),
    });
    page.drawText(title, {
      x: 50,
      y: 752,
      size: 17,
      font: bold,
      color: rgb(0.12, 0.25, 0.6),
    });
    let y = 715;
    for (const line of lines) {
      page.drawText(line, { x: 50, y, size: 11, font });
      y -= 18;
    }
    return pdf.save();
  }

  async function addSampleDocument(input: {
    assignment: { id: string; subjectId: string; studentId: string; teacherId: string };
    kind: "AUTHORIZATION" | "THESIS" | "PLAGIARISM";
    uploadedBy: string;
    title: string;
  }) {
    const bytes = await buildSamplePdf(input.title, [
      "Document de démonstration généré pour la plateforme PFE ESTIN.",
      `Type : ${input.kind}`,
      "Ce fichier ne contient aucune donnée réelle.",
    ]);
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const key = `documents/${input.assignment.subjectId}/${input.kind.toLowerCase()}-v1-${stamp}.pdf`;
    await getStorage().put(key, bytes, "application/pdf");
    await db.insert(documents).values({
      kind: input.kind,
      subjectId: input.assignment.subjectId,
      studentId: input.assignment.studentId,
      uploadedBy: input.uploadedBy,
      filename: `${input.kind.toLowerCase()}-demo.pdf`,
      mimeType: "application/pdf",
      sizeBytes: bytes.byteLength,
      storageKey: key,
      version: 1,
      isLive: true,
    });
  }

  const completeDossier = assignmentByStudent.get(DEMO_STUDENTS.karim);
  if (completeDossier) {
    await addSampleDocument({
      assignment: completeDossier,
      kind: "AUTHORIZATION",
      uploadedBy: completeDossier.teacherId,
      title: "Autorisation de soutenance",
    });
    await addSampleDocument({
      assignment: completeDossier,
      kind: "THESIS",
      uploadedBy: completeDossier.studentId,
      title: "Mémoire final — plateforme de télémédecine",
    });
    await addSampleDocument({
      assignment: completeDossier,
      kind: "PLAGIARISM",
      uploadedBy: completeDossier.studentId,
      title: "Rapport de plagiat",
    });
  }

  const partialDossier = assignmentByStudent.get(DEMO_STUDENTS.idir);
  if (partialDossier) {
    await addSampleDocument({
      assignment: partialDossier,
      kind: "AUTHORIZATION",
      uploadedBy: partialDossier.teacherId,
      title: "Autorisation de soutenance",
    });
  }

  await db.insert(notifications).values([
    {
      userId: ADMIN_RECIPIENT,
      type: "SUBJECT_SUBMITTED",
      title: "Nouveaux sujets à valider",
      body: "Deux enseignants ont soumis de nouveaux sujets de PFE.",
      link: "/admin/sujets?status=SUBMITTED",
    },
    {
      userId: DEMO_TEACHERS.lounis,
      type: "APPLICATION_DECIDED",
      title: "Nouvelles candidatures",
      body: "Deux étudiants ont candidaté à votre sujet sur le trafic urbain.",
      link: "/enseignant/candidatures",
    },
  ]);

  const counts = {
    subjects: subjectRows.length,
    applications: applicationPlan.length,
    assignments: applicationPlan.filter((plan) => plan.status === "ACCEPTED").length,
    students: Object.keys(DEMO_STUDENTS).length,
    teachers: Object.keys(DEMO_TEACHERS).length,
  };
  console.log("Base de démonstration initialisée :", counts);
  console.log(
    "Comptes (realm estin, mot de passe estin-dev) : adm-0001@estin.dz · ens-0010@estin.dz · etu-0083@estin.dz",
  );
  console.log(
    "Référentiel : démarrer l'API P2 (mock de données : `node platform/core-data/mock/server.mjs`, port 4011) puis renseigner CORE_DATA_URL dans .env.local.",
  );

  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
