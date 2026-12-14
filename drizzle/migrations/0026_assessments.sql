-- Assessment (QC/EN) per sollicitatie: Welding, Machining, Mechanical, Technician.
-- Eigen tabel, puur additief.
CREATE TABLE IF NOT EXISTS "assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL REFERENCES "applications"("id") ON DELETE CASCADE,
	"discipline" text NOT NULL,
	"result" text NOT NULL,
	"assessed_on" date NOT NULL,
	"assessor_name" text NOT NULL,
	"notes" text,
	"recorded_by" uuid REFERENCES "profiles"("id"),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_assessments_application" ON "assessments" ("application_id");
