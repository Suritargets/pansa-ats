ALTER TYPE "user_role" ADD VALUE IF NOT EXISTS 'marketing';
CREATE TABLE IF NOT EXISTS "staff_access_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL REFERENCES "profiles"("id") ON DELETE CASCADE,
	"area" text NOT NULL,
	"level" text NOT NULL,
	"valid_from" timestamp with time zone,
	"valid_until" timestamp with time zone,
	"note" text,
	"created_by" uuid REFERENCES "profiles"("id"),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "staff_access_rules_profile_idx" ON "staff_access_rules" ("profile_id");
