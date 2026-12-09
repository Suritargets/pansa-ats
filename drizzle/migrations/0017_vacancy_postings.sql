CREATE TABLE IF NOT EXISTS "vacancy_postings" (
	"request_id" uuid PRIMARY KEY NOT NULL REFERENCES "client_vacancy_requests"("id") ON DELETE CASCADE,
	"title" text,
	"location" text,
	"description" text,
	"requirements_text" text,
	"offer" text,
	"closing_date" text,
	"image_path" text,
	"published" boolean DEFAULT true NOT NULL,
	"updated_by" uuid REFERENCES "profiles"("id"),
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
