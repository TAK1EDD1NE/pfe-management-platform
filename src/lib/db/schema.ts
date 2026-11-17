import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["ADMIN", "TEACHER", "STUDENT"]);

export const subjectStatusEnum = pgEnum("subject_status", [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "CHANGES_REQUESTED",
  "APPROVED",
  "REFUSED",
  "CLOSED",
]);

export const applicationStatusEnum = pgEnum("application_status", [
  "PENDING",
  "ACCEPTED",
  "REFUSED",
  "WITHDRAWN",
]);

export const assignmentStatusEnum = pgEnum("assignment_status", [
  "ASSIGNED",
  "VALIDATED",
  "CANCELLED",
]);

export const documentKindEnum = pgEnum("document_kind", [
  "AUTHORIZATION",
  "THESIS",
  "PLAGIARISM",
  "DEFENSE_REPORT",
]);

export const defenseStatusEnum = pgEnum("defense_status", [
  "SCHEDULED",
  "HELD",
  "REPORT_SUBMITTED",
  "CANCELLED",
]);

export const juryRoleEnum = pgEnum("jury_role", ["PRESIDENT", "MEMBER"]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "SUBJECT_SUBMITTED",
  "SUBJECT_DECIDED",
  "APPLICATION_DECIDED",
  "DOCUMENT_MISSING",
  "DEFENSE_SCHEDULED",
  "REPORT_READY",
]);

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable(
  "users",
  {
    id: id(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: roleEnum("role").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("users_role_idx").on(t.role)],
);

export const formations = pgTable("formations", {
  id: id(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
});

export const specialities = pgTable(
  "specialities",
  {
    id: id(),
    formationId: uuid("formation_id")
      .notNull()
      .references(() => formations.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
  },
  (t) => [uniqueIndex("specialities_code_uq").on(t.code)],
);

export const groups = pgTable("groups", {
  id: id(),
  specialityId: uuid("speciality_id")
    .notNull()
    .references(() => specialities.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
});

export const studentProfiles = pgTable("student_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  studentNumber: text("student_number").notNull().unique(),
  formationId: uuid("formation_id")
    .notNull()
    .references(() => formations.id, { onDelete: "restrict" }),
  specialityId: uuid("speciality_id")
    .notNull()
    .references(() => specialities.id, { onDelete: "restrict" }),
  groupId: uuid("group_id")
    .notNull()
    .references(() => groups.id, { onDelete: "restrict" }),
  academicYear: text("academic_year").notNull(),
});

export const teacherProfiles = pgTable("teacher_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  department: text("department").notNull(),
  canSupervise: boolean("can_supervise").notNull().default(true),
  canBeJury: boolean("can_be_jury").notNull().default(true),
});

export const subjects = pgTable(
  "subjects",
  {
    id: id(),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => teacherProfiles.userId, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    problem: text("problem").notNull(),
    objectives: text("objectives").notNull(),
    technologies: text("technologies").notNull(),
    skills: text("skills").notNull(),
    conditions: text("conditions"),
    capacity: integer("capacity").notNull().default(1),
    status: subjectStatusEnum("status").notNull().default("DRAFT"),
    adminComment: text("admin_comment"),
    academicYear: text("academic_year").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("subjects_status_year_idx").on(t.status, t.academicYear),
    index("subjects_teacher_idx").on(t.teacherId),
  ],
);

export const applications = pgTable(
  "applications",
  {
    id: id(),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    motivation: text("motivation"),
    status: applicationStatusEnum("status").notNull().default("PENDING"),
    createdAt: createdAt(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decidedBy: uuid("decided_by").references(() => users.id, {
      onDelete: "set null",
    }),
    decisionNote: text("decision_note"),
  },
  (t) => [
    uniqueIndex("applications_subject_student_uq").on(t.subjectId, t.studentId),
    index("applications_student_idx").on(t.studentId),
  ],
);

export const assignments = pgTable(
  "assignments",
  {
    id: id(),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "restrict" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => teacherProfiles.userId, { onDelete: "restrict" }),
    status: assignmentStatusEnum("status").notNull().default("ASSIGNED"),
    assignedAt: timestamp("assigned_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    validatedAt: timestamp("validated_at", { withTimezone: true }),
    cancelReason: text("cancel_reason"),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("assignments_student_live_uq")
      .on(t.studentId)
      .where(sql`${t.status} <> 'CANCELLED'`),
    index("assignments_subject_idx").on(t.subjectId),
    index("assignments_teacher_idx").on(t.teacherId),
  ],
);

export const documents = pgTable(
  "documents",
  {
    id: id(),
    kind: documentKindEnum("kind").notNull(),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    studentId: uuid("student_id").references(() => users.id, {
      onDelete: "set null",
    }),
    uploadedBy: uuid("uploaded_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    storageKey: text("storage_key").notNull(),
    version: integer("version").notNull().default(1),
    supersedesId: uuid("supersedes_id").references(
      (): AnyPgColumn => documents.id,
      { onDelete: "set null" },
    ),
    isLive: boolean("is_live").notNull().default(true),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("documents_subject_kind_idx").on(t.subjectId, t.kind, t.isLive),
    index("documents_student_idx").on(t.studentId),
  ],
);

export const rooms = pgTable("rooms", {
  id: id(),
  name: text("name").notNull().unique(),
  capacity: integer("capacity").notNull().default(30),
  active: boolean("active").notNull().default(true),
});

export const defenses = pgTable(
  "defenses",
  {
    id: id(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .unique()
      .references(() => assignments.id, { onDelete: "restrict" }),
    date: text("date").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "restrict" }),
    status: defenseStatusEnum("status").notNull().default("SCHEDULED"),
    notes: text("notes"),
    createdAt: createdAt(),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (t) => [index("defenses_date_idx").on(t.date)],
);

export const juryMembers = pgTable(
  "jury_members",
  {
    id: id(),
    defenseId: uuid("defense_id")
      .notNull()
      .references(() => defenses.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => teacherProfiles.userId, { onDelete: "restrict" }),
    role: juryRoleEnum("role").notNull().default("MEMBER"),
  },
  (t) => [
    uniqueIndex("jury_members_defense_teacher_uq").on(t.defenseId, t.teacherId),
    uniqueIndex("jury_members_one_president_uq")
      .on(t.defenseId)
      .where(sql`${t.role} = 'PRESIDENT'`),
    index("jury_members_teacher_idx").on(t.teacherId),
  ],
);

export const defenseReports = pgTable("defense_reports", {
  id: id(),
  defenseId: uuid("defense_id")
    .notNull()
    .unique()
    .references(() => defenses.id, { onDelete: "cascade" }),
  documentId: uuid("document_id")
    .notNull()
    .references(() => documents.id, { onDelete: "restrict" }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  decision: text("decision").notNull(),
  grade: numeric("grade", { precision: 4, scale: 2 }).notNull(),
  observations: text("observations"),
  submittedAt: timestamp("submitted_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: notificationTypeEnum("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    actorId: uuid("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    summary: jsonb("summary")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: createdAt(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type Assignment = typeof assignments.$inferSelect;
export type DocumentRow = typeof documents.$inferSelect;
export type Defense = typeof defenses.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type Role = (typeof roleEnum.enumValues)[number];
export type SubjectStatus = (typeof subjectStatusEnum.enumValues)[number];
export type ApplicationStatus = (typeof applicationStatusEnum.enumValues)[number];
export type AssignmentStatus = (typeof assignmentStatusEnum.enumValues)[number];
export type DocumentKind = (typeof documentKindEnum.enumValues)[number];
export type DefenseStatus = (typeof defenseStatusEnum.enumValues)[number];
export type JuryRole = (typeof juryRoleEnum.enumValues)[number];
export type NotificationType = (typeof notificationTypeEnum.enumValues)[number];
