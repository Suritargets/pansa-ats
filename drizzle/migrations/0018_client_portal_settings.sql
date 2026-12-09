CREATE TABLE IF NOT EXISTS "client_portal_settings" (
	"client_id" uuid PRIMARY KEY NOT NULL REFERENCES "clients"("id") ON DELETE CASCADE,
	"languages" text[] DEFAULT '{nl,en}' NOT NULL,
	"default_language" text DEFAULT 'nl' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
