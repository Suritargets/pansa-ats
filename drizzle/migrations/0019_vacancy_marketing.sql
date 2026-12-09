ALTER TABLE "vacancy_postings" ADD COLUMN IF NOT EXISTS "publish_from" text;
ALTER TABLE "vacancy_postings" ADD COLUMN IF NOT EXISTS "slug" text;
ALTER TABLE "vacancy_postings" ADD COLUMN IF NOT EXISTS "seo_title" text;
ALTER TABLE "vacancy_postings" ADD COLUMN IF NOT EXISTS "seo_description" text;
ALTER TABLE "vacancy_postings" ADD COLUMN IF NOT EXISTS "keywords" text;
ALTER TABLE "vacancy_postings" ADD COLUMN IF NOT EXISTS "employment_type" text DEFAULT 'FULL_TIME' NOT NULL;
ALTER TABLE "vacancy_postings" ADD COLUMN IF NOT EXISTS "noindex" boolean DEFAULT false NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "vacancy_postings_slug_idx" ON "vacancy_postings" ("slug");
