import "dotenv/config";
import { sql } from "drizzle-orm";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { closeDb, getDb } from "../src/lib/db";
import { getStorage } from "../src/lib/storage";
import {
  applications,
  assignments,
  auditLogs,
  defenses,
  defenseReports,
  documents,
  formations as formationsTable,
  groups as groupsTable,
  juryMembers,
  notifications,
  rooms as roomsTable,
  specialities as specialitiesTable,
  studentProfiles,
  subjects as subjectsTable,
  teacherProfiles,
  users,
} from "../src/lib/db/schema";
import {
  YEAR,
  formations,
  groups,
  rooms,
  seedSubjects,
  specialities,
  students,
  teachers,
} from "../src/lib/db/seed-data";
import { hashPassword } from "../src/lib/auth/password";

const ADMIN_PASSWORD = "Admin123!";
const TEACHER_PASSWORD = "Prof123!";
const STUDENT_PASSWORD = "Etudiant123!";

async function main() {
  const db = await getDb();

  await db.execute(sql`
    truncate table
      ${defenseReports}, ${juryMembers}, ${defenses}, ${documents},
      ${assignments}, ${applications}, ${subjectsTable}, ${notifications},
      ${auditLogs}, ${studentProfiles}, ${teacherProfiles}, ${users},
      ${groupsTable}, ${specialitiesTable}, ${formationsTable}, ${roomsTable}
    restart identity cascade
  `);

  const formationRows = await db
    .insert(formationsTable)
    .values(formations)
    .returning();
  const formationByCode = new Map(
    formationRows.map((row) => [row.code, row.id]),
  );

  const specialityRows = await db
    .insert(specialitiesTable)
    .values(
      specialities.map((entry) => ({
        formationId: formationByCode.get(entry.formation)!,
        code: entry.code,
        name: entry.name,
      })),
    )
    .returning();
  const specialityByCode = new Map(
    specialityRows.map((row) => [row.code, row.id]),
  );

  const groupRows = await db
    .insert(groupsTable)
    .values(
      groups.map((entry) => ({
        specialityId: specialityByCode.get(entry.speciality)!,
        name: entry.name,
      })),
    )
    .returning();
  const groupByName = new Map(groupRows.map((row) => [row.name, row.id]));

  await db.insert(roomsTable).values(rooms);

  const adminPassword = await hashPassword(ADMIN_PASSWORD);
  const teacherPassword = await hashPassword(TEACHER_PASSWORD);
  const studentPassword = await hashPassword(STUDENT_PASSWORD);

  const [admin] = await db
    .insert(users)
    .values({
      email: "admin@estin.dz",
      passwordHash: adminPassword,
      role: "ADMIN",
      firstName: "Amina",
      lastName: "Cherif",
    })
    .returning();

  const teacherRows = await db
    .insert(users)
    .values(
      teachers.map((teacher) => ({
        email: teacher.email,
        passwordHash: teacherPassword,
        role: "TEACHER" as const,
        firstName: teacher.firstName,
        lastName: teacher.lastName,
      })),
    )
    .returning();
  const teacherByEmail = new Map(teacherRows.map((row) => [row.email, row]));

  await db.insert(teacherProfiles).values(
    teachers.map((teacher) => ({
      userId: teacherByEmail.get(teacher.email)!.id,
      department: teacher.department,
    })),
  );

  const studentRows = await db
    .insert(users)
    .values(
      students.map((student) => ({
        email: student.email,
        passwordHash: studentPassword,
        role: "STUDENT" as const,
        firstName: student.firstName,
        lastName: student.lastName,
      })),
    )
    .returning();
  const studentByEmail = new Map(studentRows.map((row) => [row.email, row]));

  await db.insert(studentProfiles).values(
    students.map((student) => {
      const speciality = specialities.find((entry) => entry.code === student.speciality)!;
      return {
        userId: studentByEmail.get(student.email)!.id,
        studentNumber: student.studentNumber,
        formationId: formationByCode.get(speciality.formation)!,
        specialityId: specialityByCode.get(speciality.code)!,
        groupId: groupByName.get(student.group)!,
        academicYear: YEAR,
      };
    }),
  );

  const subjectRows = await db
    .insert(subjectsTable)
    .values(
      seedSubjects.map((subject) => {
        const teacher = teacherByEmail.get(subject.teacherEmail)!;
        return {
          teacherId: teacher.id,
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
        };
      }),
    )
    .returning();
  const subjectByTitle = new Map(subjectRows.map((row) => [row.title, row]));

  const pick = (title: string) => subjectByTitle.get(title)!;

  const applicationPlan: Array<{
    email: string;
    title: string;
    status: "PENDING" | "ACCEPTED" | "REFUSED";
    motivation: string;
    note?: string;
    decided?: boolean;
  }> = [
    {
      email: "amine.mansouri@estin.dz",
      title: "Prédiction du trafic urbain par apprentissage automatique",
      status: "PENDING",
      motivation:
        "Je m'intéresse aux séries temporelles et j'ai déjà travaillé sur des données de capteurs.",
    },
    {
      email: "sara.bourenane@estin.dz",
      title: "Prédiction du trafic urbain par apprentissage automatique",
      status: "PENDING",
      motivation: "Projet lié à ma ville et à mes compétences en Python.",
    },
    {
      email: "mohamed.zerrouki@estin.dz",
      title: "Plateforme de télémédecine pour les zones rurales",
      status: "ACCEPTED",
      motivation: "Expérience en développement web et intérêt pour la santé numérique.",
      decided: true,
    },
    {
      email: "yasmine.khelifi@estin.dz",
      title: "Détection de fraude bancaire en temps réel",
      status: "PENDING",
      motivation: "Je souhaite approfondir la détection d'anomalies.",
    },
    {
      email: "ilyes.bensalem@estin.dz",
      title: "Détection de fraude bancaire en temps réel",
      status: "ACCEPTED",
      motivation: "J'ai suivi le module de streaming et je maîtrise Kafka.",
      decided: true,
    },
    {
      email: "nour.aitahmed@estin.dz",
      title: "Système de recommandation de parcours universitaires",
      status: "PENDING",
      motivation: "Le sujet touche à l'orientation, un problème que je connais bien.",
    },
    {
      email: "anis.belhadj@estin.dz",
      title: "Prédiction du trafic urbain par apprentissage automatique",
      status: "REFUSED",
      motivation: "Je souhaite découvrir le machine learning.",
      note: "Profil déjà orienté vers un autre sujet.",
      decided: true,
    },
    {
      email: "meriem.chaoui@estin.dz",
      title: "Assistant vocal pour personnes malvoyantes",
      status: "PENDING",
      motivation: "Intérêt pour l'accessibilité et le développement mobile.",
    },
    {
      email: "walid.djebbar@estin.dz",
      title: "Plateforme de télémédecine pour les zones rurales",
      status: "REFUSED",
      motivation: "Je veux travailler sur une application utile.",
      note: "Capacité atteinte pour ce sujet.",
      decided: true,
    },
  ];

  const assignmentByEmail = new Map<
    string,
    { id: string; subjectId: string; studentId: string; teacherId: string }
  >();

  for (const plan of applicationPlan) {
    const subject = pick(plan.title);
    const student = studentByEmail.get(plan.email)!;
    const [application] = await db
      .insert(applications)
      .values({
        subjectId: subject.id,
        studentId: student.id,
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
          studentId: student.id,
          teacherId: subject.teacherId,
          status:
            plan.email === "mohamed.zerrouki@estin.dz" ? "VALIDATED" : "ASSIGNED",
          assignedAt: new Date(subject.createdAt),
          validatedAt:
            plan.email === "mohamed.zerrouki@estin.dz"
              ? new Date(subject.createdAt)
              : null,
        })
        .returning({ id: assignments.id });
      assignmentByEmail.set(plan.email, {
        id: inserted[0].id,
        subjectId: subject.id,
        studentId: student.id,
        teacherId: subject.teacherId,
      });
    }

    await db.insert(auditLogs).values({
      actorId: subject.teacherId,
      action: `APPLICATION_${plan.status}`,
      entityType: "application",
      entityId: application.id,
      summary: { student: plan.email, subject: subject.title },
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

  const completeDossier = assignmentByEmail.get("mohamed.zerrouki@estin.dz");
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

  const partialDossier = assignmentByEmail.get("ilyes.bensalem@estin.dz");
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
      userId: admin.id,
      type: "SUBJECT_SUBMITTED",
      title: "Nouveaux sujets à valider",
      body: "Deux enseignants ont soumis de nouveaux sujets de PFE.",
      link: "/admin/sujets?status=SUBMITTED",
    },
    {
      userId: teacherByEmail.get("k.benali@estin.dz")!.id,
      type: "APPLICATION_DECIDED",
      title: "Nouvelles candidatures",
      body: "Deux étudiants ont candidaté à votre sujet sur le trafic urbain.",
      link: "/enseignant/candidatures",
    },
  ]);

  const counts = {
    formations: formationRows.length,
    specialities: specialityRows.length,
    groups: groupRows.length,
    rooms: rooms.length,
    users: 1 + teacherRows.length + studentRows.length,
    subjects: subjectRows.length,
    applications: applicationPlan.length,
    assignments: applicationPlan.filter((plan) => plan.status === "ACCEPTED").length,
  };
  console.log("Base de démonstration initialisée :", counts);
  console.log(
    `Comptes : admin@estin.dz / ${ADMIN_PASSWORD} · k.benali@estin.dz / ${TEACHER_PASSWORD} · amine.mansouri@estin.dz / ${STUDENT_PASSWORD}`,
  );

  await closeDb();
}

main().catch(async (error) => {
  console.error(error);
  await closeDb();
  process.exit(1);
});
