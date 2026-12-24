-- Intégration du socle ESTIN : les personnes, départements, promotions, groupes et salles
-- ne sont plus stockés localement (API P2 /api/v1/core-data) ; seuls les identifiants restent.
-- Les données de démonstration sont fictives et rechargées par `npm run db:seed`.
DROP TABLE "defense_reports", "jury_members", "defenses", "documents", "assignments", "applications", "subjects", "notifications", "audit_logs", "rate_limits", "student_profiles", "teacher_profiles", "groups", "specialities", "formations", "rooms", "users" CASCADE;--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"teacher_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"problem" text NOT NULL,
	"objectives" text NOT NULL,
	"technologies" text NOT NULL,
	"skills" text NOT NULL,
	"conditions" text,
	"capacity" integer DEFAULT 1 NOT NULL,
	"status" "subject_status" DEFAULT 'DRAFT' NOT NULL,
	"admin_comment" text,
	"academic_year" text NOT NULL,
	"submitted_at" timestamp with time zone,
	"published_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_id" uuid NOT NULL,
	"student_id" text NOT NULL,
	"motivation" text,
	"status" "application_status" DEFAULT 'PENDING' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	"decided_by" text,
	"decision_note" text
);--> statement-breakpoint
CREATE TABLE "assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_id" uuid NOT NULL,
	"student_id" text NOT NULL,
	"teacher_id" text NOT NULL,
	"status" "assignment_status" DEFAULT 'ASSIGNED' NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"validated_at" timestamp with time zone,
	"cancel_reason" text,
	"cancelled_at" timestamp with time zone
);--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "document_kind" NOT NULL,
	"subject_id" uuid NOT NULL,
	"student_id" text,
	"uploaded_by" text NOT NULL,
	"filename" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"storage_key" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"supersedes_id" uuid,
	"is_live" boolean DEFAULT true NOT NULL,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "defenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assignment_id" uuid NOT NULL,
	"date" text NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"room_id" text NOT NULL,
	"status" "defense_status" DEFAULT 'SCHEDULED' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text,
	CONSTRAINT "defenses_assignment_id_unique" UNIQUE("assignment_id")
);--> statement-breakpoint
CREATE TABLE "jury_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"defense_id" uuid NOT NULL,
	"teacher_id" text NOT NULL,
	"role" "jury_role" DEFAULT 'MEMBER' NOT NULL
);--> statement-breakpoint
CREATE TABLE "defense_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"defense_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"decision" text NOT NULL,
	"grade" numeric(4, 2) NOT NULL,
	"observations" text,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "defense_reports_defense_id_unique" UNIQUE("defense_id")
);--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"type" "notification_type" NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"link" text,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" text,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text,
	"summary" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "defense_reports" ADD CONSTRAINT "defense_reports_defense_id_defenses_id_fk" FOREIGN KEY ("defense_id") REFERENCES "public"."defenses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "defense_reports" ADD CONSTRAINT "defense_reports_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "defenses" ADD CONSTRAINT "defenses_assignment_id_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."assignments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_supersedes_id_documents_id_fk" FOREIGN KEY ("supersedes_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jury_members" ADD CONSTRAINT "jury_members_defense_id_defenses_id_fk" FOREIGN KEY ("defense_id") REFERENCES "public"."defenses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "applications_subject_student_uq" ON "applications" USING btree ("subject_id","student_id");--> statement-breakpoint
CREATE INDEX "applications_student_idx" ON "applications" USING btree ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "assignments_student_live_uq" ON "assignments" USING btree ("student_id") WHERE "assignments"."status" <> 'CANCELLED';--> statement-breakpoint
CREATE INDEX "assignments_subject_idx" ON "assignments" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "assignments_teacher_idx" ON "assignments" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "audit_logs_created_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "defenses_date_idx" ON "defenses" USING btree ("date");--> statement-breakpoint
CREATE INDEX "documents_subject_kind_idx" ON "documents" USING btree ("subject_id","kind","is_live");--> statement-breakpoint
CREATE INDEX "documents_student_idx" ON "documents" USING btree ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "jury_members_defense_teacher_uq" ON "jury_members" USING btree ("defense_id","teacher_id");--> statement-breakpoint
CREATE UNIQUE INDEX "jury_members_one_president_uq" ON "jury_members" USING btree ("defense_id") WHERE "jury_members"."role" = 'PRESIDENT';--> statement-breakpoint
CREATE INDEX "jury_members_teacher_idx" ON "jury_members" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "notifications_user_idx" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "subjects_status_year_idx" ON "subjects" USING btree ("status","academic_year");--> statement-breakpoint
CREATE INDEX "subjects_teacher_idx" ON "subjects" USING btree ("teacher_id");
