-- Vacatures worden pas publiek na expliciet publiceren op /admin/marketing: default wordt false.
-- Alleen de kolom-default; bestaande rijen (en hun publicatiestatus) blijven ongewijzigd.
ALTER TABLE "vacancy_postings" ALTER COLUMN "published" SET DEFAULT false;
