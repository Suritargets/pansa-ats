CREATE TABLE IF NOT EXISTS "candidate_photos" (
	"candidate_id" uuid PRIMARY KEY NOT NULL REFERENCES "candidates"("id") ON DELETE CASCADE,
	"storage_path" text NOT NULL,
	"updated_by" uuid REFERENCES "profiles"("id"),
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
