-- Medische keuring per sollicitatie: uitslag, keuringsdatum en "geldig tot" (HR vult dat zelf in).
-- Eigen tabel, puur additief.
CREATE TABLE IF NOT EXISTS "medical_examinations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL REFERENCES "applications"("id") ON DELETE CASCADE,
	"result" text NOT NULL,
	"examined_on" date NOT NULL,
	"valid_until" date,
	"is_emergency" boolean DEFAULT false NOT NULL,
	"provider_name" text,
	"notes" text,
	"recorded_by" uuid REFERENCES "profiles"("id"),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_medical_examinations_application" ON "medical_examinations" ("application_id");
