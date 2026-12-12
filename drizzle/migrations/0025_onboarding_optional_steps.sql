-- Optionele onboarding-stappen: een rij = die stap is optioneel en telt niet mee voor de voortgang.
-- Eigen tabel (geen kolom op onboarding_step_templates), puur additief.
CREATE TABLE IF NOT EXISTS "onboarding_optional_steps" (
	"step_template_id" uuid PRIMARY KEY NOT NULL REFERENCES "onboarding_step_templates"("id") ON DELETE CASCADE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
