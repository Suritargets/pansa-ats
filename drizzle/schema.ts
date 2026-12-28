/**
 * schema.ts
 * WAT:    Volledig datamodel voor het ATS van Pansa Group of Companies (Drizzle ORM / Neon Postgres).
 * WAAROM: `companies` = Pansa's eigen bedrijven (werkgever, bv. HPS/PMS). `clients` = externe
 *         klanten waar kandidaten geplaatst worden (bv. mijnbouwbedrijven als RGM) — dit was
 *         voorheen (verkeerd) samengevoegd met `companies`. `suppliers` = leveranciers/relaties
 *         (medisch, uitzendbureaus, verzekering, training, overheid).
 * LET OP: `profiles` is de user-tabel zelf (email + password_hash) — geen losse auth-provider.
 *         Drie portalen: staff (role in super_admin/hr_staff/recruiter), client (role=client,
 *         profiles.clientId), candidate (role=candidate, profiles.candidateId).
 */

import { relations } from 'drizzle-orm'
import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'

// --- Enums ---

export const companyKindEnum = pgEnum('company_kind', ['parent', 'subsidiary'])

export const userRoleEnum = pgEnum('user_role', [
  'super_admin',
  'hr_staff',
  'recruiter',
  'marketing',
  'client',
  'candidate',
])

export const applicationSourceEnum = pgEnum('application_source', [
  'online_form',
  'digitized_paper',
])

export const applicationStatusEnum = pgEnum('application_status', [
  'new',
  'in_review',
  'shortlisted',
  'interview',
  'offer',
  'onboarding',
  'active',
  'rejected',
  'withdrawn',
])

export const documentKindEnum = pgEnum('document_kind', [
  'cv',
  'handwritten_scan',
  'id_document',
  'certificate',
  'police_clearance',
  // Onderdelen van de Index Personeelsdossier (PGC-HR-F-0508-04) en het client pre-employment pakket:
  'drivers_license',
  'diploma',
  'photo_family_docs', // pasfoto, uittreksel, kopie familieboek
  'medical_certificate',
  'sor_declaration',
  'medical_insurance',
  'signed_contract',
  'other',
])

export const onboardingStepStatusEnum = pgEnum('onboarding_step_status', [
  'pending',
  'in_progress',
  'done',
  'skipped',
])

export const trainingProgressStatusEnum = pgEnum('training_progress_status', [
  'not_started',
  'in_progress',
  'completed',
  'failed',
])

export const payrollExportStatusEnum = pgEnum('payroll_export_status', [
  'pending',
  'exported',
  'failed',
])

export const clientStatusEnum = pgEnum('client_status', ['prospect', 'active', 'inactive'])

export const supplierKindEnum = pgEnum('supplier_kind', [
  'medical',
  'staffing',
  'insurance',
  'training',
  'government',
  'other',
])

export const jobBrancheEnum = pgEnum('job_branche', [
  'mining_operations',
  'technical_maintenance',
  'trades',
  'hospitality_camp',
  'administration_support',
  'security_safety',
  'logistics_warehouse',
])

export const jobLevelEnum = pgEnum('job_level', [
  'helper',
  'operator',
  'skilled',
  'supervisor',
  'administrative',
])

export const interviewTypeEnum = pgEnum('interview_type', [
  'general', // Vragenlijst sollicitatiegesprek — 15 vragen, scored
  'work_experience', // Vragenlijst job interview work experience — 12 open categorieën
  'client', // interview + test bij de klant
  'medical', // medische keuring
  'second_terms', // tweede gesprek — arbeidsvoorwaarden
])

export const contractStageEnum = pgEnum('contract_stage', [
  'probation_2m',
  'term_4m',
  'extension_6m',
  'extension_12m',
  'permanent',
])

export const contractStatusEnum = pgEnum('contract_status', ['draft', 'active', 'ended', 'terminated'])

export const vacancyRequestStatusEnum = pgEnum('vacancy_request_status', [
  'submitted',
  'reviewing',
  'approved',
  'fulfilled',
  'rejected',
])

export const maritalStatusEnum = pgEnum('marital_status', [
  'gehuwd',
  'ongehuwd',
  'concubinaat',
  'gescheiden',
])

export const genderEnum = pgEnum('gender', ['man', 'vrouw'])

// --- Candidate jsonb sub-shapes (opleiding, training, werkervaring — herhalende groepen) ---

export interface EducationEntry {
  level: string // opleidingsniveau
  fieldOfStudy?: string // studierichting
  completed: boolean // afgerond (diploma) vs niet afgerond (rapport)
  notes?: string
}

export interface PriorTrainingEntry {
  kind?: string // soort training
  title: string // titel van de training
  period?: string
  completed: boolean
}

export interface WorkHistoryEntry {
  period?: string
  company: string
  role?: string // functie/skills
  salary?: string // genoten salaris
  reasonForLeaving?: string
}

// Local Community of Interest (CV-sjabloon PGC-HR-F-0503-05, blok "District Brokopondo"): RGM houdt
// per contractor bij of die uit/verbonden met het district Brokopondo of het Klein Saramacca-gebied is.
// Elke vraag: ja/nee + bij "ja" welk gebied (zie COI_AREAS in src/constants/coi.ts).
export interface CommunityOfInterest {
  bornInArea?: boolean
  bornArea?: string
  spouseFromArea?: boolean
  spouseArea?: string
  parentsFromArea?: boolean
  parentsArea?: string
  resident?: boolean
  residentArea?: string // een gebied uit de lijst, of vrije tekst bij "Other"
}

// --- Companies: Pansa Group + subsidiaries (werkgever) ---

export const companies = pgTable('companies', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  kind: companyKindEnum('kind').notNull().default('subsidiary'),
  parentId: uuid('parent_id'),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// --- Clients: externe klanten waar kandidaten geplaatst worden (bv. RGM) ---

export const clients = pgTable(
  'clients',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    industry: text('industry'),
    contactName: text('contact_name'),
    contactEmail: text('contact_email'),
    contactPhone: text('contact_phone'),
    address: text('address'),
    status: clientStatusEnum('status').notNull().default('active'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_clients_name').on(table.name)]
)

// --- Suppliers: leveranciers/relaties (medisch, uitzendbureau, verzekering, training, overheid) ---

export const suppliers = pgTable(
  'suppliers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    kind: supplierKindEnum('kind').notNull().default('other'),
    contactName: text('contact_name'),
    contactEmail: text('contact_email'),
    contactPhone: text('contact_phone'),
    address: text('address'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_suppliers_kind').on(table.kind)]
)

// --- Job categories: de echte functielijst van het registratieformulier ---

export const jobCategories = pgTable('job_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
  branche: jobBrancheEnum('branche').notNull().default('mining_operations'),
  level: jobLevelEnum('level').notNull().default('operator'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// --- Profiles: staff + client + candidate users (is de user-tabel voor auth) ---

export const profiles = pgTable('profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  fullName: text('full_name').notNull(),
  role: userRoleEnum('role').notNull().default('hr_staff'),
  companyId: uuid('company_id').references(() => companies.id), // interne staff — thuisbedrijf
  clientId: uuid('client_id').references(() => clients.id), // voor role='client'
  candidateId: uuid('candidate_id').references(() => candidates.id), // voor role='candidate'
  active: boolean('active').notNull().default(true),
  // Sessies intrekken: staat ook in het JWT (`sv`); wijkt hij af, dan is de sessie ongeldig.
  sessionVersion: integer('session_version').notNull().default(1),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  passwordChangedAt: timestamp('password_changed_at', { withTimezone: true }),
  // Tweestapsverificatie (TOTP): geheim versleuteld (lib/totp-crypto.ts); totpEnabledAt = null betekent uit (of setup niet bevestigd).
  totpSecretEnc: text('totp_secret_enc'),
  totpEnabledAt: timestamp('totp_enabled_at', { withTimezone: true }),
  totpLastStep: bigint('totp_last_step', { mode: 'number' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// --- Herstelcodes voor tweestapsverificatie: alleen de HMAC-hash, elke code werkt één keer ---

export const recoveryCodes = pgTable(
  'recovery_codes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    codeHash: text('code_hash').notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_recovery_codes_profile').on(table.profileId)]
)

// --- Uitnodigings- en reset-tokens: alleen de sha256-hash wordt bewaard, het token zelf nooit ---

export const authTokenPurposeEnum = pgEnum('auth_token_purpose', ['invite', 'password_reset'])

export const authTokens = pgTable(
  'auth_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    purpose: authTokenPurposeEnum('purpose').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdBy: uuid('created_by').references(() => profiles.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_auth_tokens_profile').on(table.profileId, table.purpose)]
)

// --- Inlogpogingen: voor lockout per e-mail en per IP (ook voor onbekende e-mailadressen) ---

export const loginAttempts = pgTable(
  'login_attempts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: text('email').notNull(), // genormaliseerd (lowercase/trim); ook als het account niet bestaat
    ip: text('ip'),
    success: boolean('success').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_login_attempts_email').on(table.email, table.createdAt),
    index('idx_login_attempts_ip').on(table.ip, table.createdAt),
  ]
)

// --- Mail-outbox ---

export const mailStatusEnum = pgEnum('mail_status', ['pending', 'sending', 'sent', 'failed', 'skipped'])

/**
 * Elke uitgaande systeemmail komt eerst hier terecht en wordt daarna verzonden (direct via after(), met een
 * cron als vangnet). `sensitive` = bevat een eenmalige link: de inhoud wordt na verzenden/overslaan leeggemaakt.
 */
export const mailOutbox = pgTable(
  'mail_outbox',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    template: text('template').notNull(), // sleutel uit src/constants/mail-templates.ts
    toEmail: text('to_email').notNull(),
    subject: text('subject').notNull(),
    bodyText: text('body_text').notNull().default(''),
    bodyHtml: text('body_html').notNull().default(''),
    sensitive: boolean('sensitive').notNull().default(false),
    status: mailStatusEnum('status').notNull().default('pending'),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    lockedAt: timestamp('locked_at', { withTimezone: true }), // gezet zolang status = sending (herstel na time-out)
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdBy: uuid('created_by').references(() => profiles.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_mail_outbox_status').on(table.status, table.nextAttemptAt),
    index('idx_mail_outbox_created').on(table.createdAt),
  ]
)

// --- Candidates ---

export const candidates = pgTable(
  'candidates',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    // Registratie-nr van het papieren registratieformulier. `registration_seq` is een automatisch
    // volgnummer (identity) en dient als weergave-fallback ('REG-00042') als er geen papieren
    // nummer is ingevoerd — zie registrationLabel() in src/lib/registration.ts.
    registrationNumber: text('registration_number').unique(),
    registrationSeq: integer('registration_seq').generatedAlwaysAsIdentity(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    email: text('email'),
    phone: text('phone'),
    dateOfBirth: text('date_of_birth'), // ISO date string (yyyy-mm-dd)
    birthPlace: text('birth_place'),
    address: text('address'),
    residence: text('residence'), // woonplaats
    district: text('district'),
    originVillage: text('origin_village'), // afkomstig van het dorp (naam)
    traditionalAuthority: text('traditional_authority'), // traditioneel gezag van het dorp
    idNumber: text('id_number'),
    nationality: text('nationality'),
    maritalStatus: maritalStatusEnum('marital_status'),
    gender: genderEnum('gender'),
    religion: text('religion'),
    ethnicGroup: text('ethnic_group'), // bevolkingsgroep
    hasJusticeRecord: boolean('has_justice_record'),
    justiceRecordReason: text('justice_record_reason'),
    hasDriversLicense: boolean('has_drivers_license'),
    driversLicenseCategory: text('drivers_license_category'),
    policeClearanceDate: text('police_clearance_date'), // datum bewijs van goed gedrag (ISO)
    communityOfInterest: jsonb('community_of_interest').$type<CommunityOfInterest>(), // null = nog niet gevraagd
    education: jsonb('education').$type<EducationEntry[]>().notNull().default([]),
    // kandidaat's eigen opleidingsgeschiedenis — niet te verwarren met `trainings`/
    // `candidate_training_progress`, dat is Pansa-training NA aanname.
    priorTrainings: jsonb('prior_trainings').$type<PriorTrainingEntry[]>().notNull().default([]),
    workHistory: jsonb('work_history').$type<WorkHistoryEntry[]>().notNull().default([]),
    workedSimilarCompanyBefore: boolean('worked_similar_company_before'),
    workedSimilarCompanyDetails: text('worked_similar_company_details'),
    lastJobDescription: text('last_job_description'),
    lastSupervisorName: text('last_supervisor_name'),
    lastSupervisorContact: text('last_supervisor_contact'),
    availabilityDate: text('availability_date'), // ISO date string
    generalPractitioner: text('general_practitioner'), // huisarts (Basisgegevens nieuwe medewerker)
    bankAccountNumber: text('bank_account_number'), // girorekeningnummer
    bankName: text('bank_name'),
    // Van het CV-sjabloon (references/cv-template.md) — belangenverstrengelings-check
    // (sinds PGC-HR-F-0503-05: "familielid werkzaam bij RGM"; kolomnaam is historisch generiek).
    relatedToStaffMember: boolean('related_to_staff_member'),
    relatedToStaffMemberDetails: text('related_to_staff_member_details'), // relatie + naam
    personalCompetencies: text('personal_competencies'),
    languageSkills: text('language_skills'),
    skills: text('skills').array().notNull().default([]),
    certifications: text('certifications').array().notNull().default([]),
    yearsExperience: numeric('years_experience'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_candidates_name').on(table.lastName, table.firstName),
    index('idx_candidates_email').on(table.email),
  ]
)

// --- Emergency contacts: van "Basisgegevens nieuwe medewerker" (tot 3 per candidate) ---

export const emergencyContacts = pgTable(
  'emergency_contacts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    candidateId: uuid('candidate_id')
      .notNull()
      .references(() => candidates.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    relationship: text('relationship'),
    phone: text('phone'),
    address: text('address'),
    priority: integer('priority').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_emergency_contacts_candidate').on(table.candidateId)]
)

// --- Applications ---

export const applications = pgTable(
  'applications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    candidateId: uuid('candidate_id')
      .notNull()
      .references(() => candidates.id, { onDelete: 'cascade' }),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id), // werkgever (Pansa-bedrijf)
    clientId: uuid('client_id').references(() => clients.id), // geplaatst bij welke klant
    jobCategoryId: uuid('job_category_id').references(() => jobCategories.id),
    positionApplied: text('position_applied').notNull(), // vrije tekst fallback
    source: applicationSourceEnum('source').notNull().default('online_form'),
    status: applicationStatusEnum('status').notNull().default('new'),
    coverNote: text('cover_note'),
    digitizedBy: uuid('digitized_by').references(() => profiles.id),
    digitizedAt: timestamp('digitized_at', { withTimezone: true }),
    assignedRecruiter: uuid('assigned_recruiter').references(() => profiles.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_applications_status').on(table.status),
    index('idx_applications_company').on(table.companyId),
    index('idx_applications_candidate').on(table.candidateId),
    index('idx_applications_client').on(table.clientId),
  ]
)

// --- Status history: audit trail ---

export const applicationStatusHistory = pgTable('application_status_history', {
  id: uuid('id').defaultRandom().primaryKey(),
  applicationId: uuid('application_id')
    .notNull()
    .references(() => applications.id, { onDelete: 'cascade' }),
  fromStatus: applicationStatusEnum('from_status'),
  toStatus: applicationStatusEnum('to_status').notNull(),
  changedBy: uuid('changed_by').references(() => profiles.id),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// --- Documents: CV, scans, certificaten, ID ---

export const applicationDocuments = pgTable('application_documents', {
  id: uuid('id').defaultRandom().primaryKey(),
  applicationId: uuid('application_id')
    .notNull()
    .references(() => applications.id, { onDelete: 'cascade' }),
  kind: documentKindEnum('kind').notNull().default('other'),
  storagePath: text('storage_path').notNull(), // pad in de private Vercel Blob store
  fileName: text('file_name').notNull(),
  uploadedBy: uuid('uploaded_by').references(() => profiles.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// --- Interviews: scorecard voor zowel het algemene als het werkervaring-gesprek ---

export const interviews = pgTable(
  'interviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    type: interviewTypeEnum('type').notNull(),
    conductedBy: uuid('conducted_by').references(() => profiles.id),
    conductedAt: timestamp('conducted_at', { withTimezone: true }),
    // [{ category: string, question?: string, answer: string, score?: number }]
    questions: jsonb('questions'),
    totalScore: numeric('total_score'),
    averageScore: numeric('average_score'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_interviews_application').on(table.applicationId)]
)

// --- Interview questions: beheerbare vragenbank (bron voor InterviewForm en, later,
// een sollicitatie-chatwidget op de publieke website) ---

export const interviewQuestions = pgTable(
  'interview_questions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    type: interviewTypeEnum('type').notNull().default('general'),
    category: text('category'), // bv. "Technische vakkennis" (werkervaring-gesprek groepeert per categorie)
    text: text('text').notNull(),
    scored: boolean('scored').notNull().default(true), // algemeen gesprek = gescoord, werkervaring = open
    stepOrder: integer('step_order').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_interview_questions_type').on(table.type)]
)

// --- Reference checks: Vragenlijst antecedentenonderzoek (PGC-HR-F-0507-04) ---
// Een sollicitatie kan meerdere referenties hebben (HR belt de opgegeven referent).

export const referenceChecks = pgTable(
  'reference_checks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    refereeName: text('referee_name'),
    refereePosition: text('referee_position'), // functie van de gebelde referent
    refereeCompany: text('referee_company'),
    refereeAddress: text('referee_address'),
    refereePhone: text('referee_phone'),
    employmentDuration: text('employment_duration'), // hoelang in dienst
    reasonForLeaving: text('reason_for_leaving'),
    department: text('department'),
    positionsHeld: text('positions_held'),
    oneWord: text('one_word'), // beschrijving in één woord
    oneWordReason: text('one_word_reason'),
    workAttitude: text('work_attitude'),
    wouldRehire: boolean('would_rehire'), // null = niet beantwoord
    notes: text('notes'),
    checkedBy: uuid('checked_by').references(() => profiles.id),
    checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_reference_checks_application').on(table.applicationId)]
)

// --- Employment contracts: proeftijd -> termijn -> verlengingen ---

export const employmentContracts = pgTable(
  'employment_contracts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    stage: contractStageEnum('stage').notNull(),
    status: contractStatusEnum('status').notNull().default('draft'),
    startDate: text('start_date'), // ISO date string
    endDate: text('end_date'),
    hourlyWage: numeric('hourly_wage'),
    badgeNumber: text('badge_number'),
    badgeExpiryDate: text('badge_expiry_date'), // RGM-badge vervaldatum — maandelijks badge-overzicht
    department: text('department'), // AO art. 1 "afdeling" / Basisgegevens "department"
    jobLevel: text('job_level'), // AO art. 1 "level"
    projectLocation: text('project_location'), // Basisgegevens "project / locatie"
    bankAccount: text('bank_account'),
    bankName: text('bank_name'),
    probationWeek4Notes: text('probation_week4_notes'),
    probationWeek8Notes: text('probation_week8_notes'),
    createdBy: uuid('created_by').references(() => profiles.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_contracts_application').on(table.applicationId)]
)

// =====================================================================
// Client portal, onboarding, training, payroll export
// =====================================================================

// --- Dienstverlening: overeenkomsten met klanten (raamovereenkomst, detachering, SLA...) met looptijd en opzegtermijn ---

export const agreementKindEnum = pgEnum('agreement_kind', [
  'framework',
  'secondment',
  'recruitment',
  'payroll',
  'sla',
  'nda',
  'other',
])

export const agreementStatusEnum = pgEnum('agreement_status', ['draft', 'active', 'cancelled'])

export const serviceAgreements = pgTable(
  'service_agreements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    clientId: uuid('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    kind: agreementKindEnum('kind').notNull().default('framework'),
    status: agreementStatusEnum('status').notNull().default('draft'),
    startDate: text('start_date'), // ISO date string
    endDate: text('end_date'), // leeg = doorlopend; bij automatisch verlengen schuift dit per periode op
    termMonths: integer('term_months').notNull().default(12), // lengte van één periode
    autoRenew: boolean('auto_renew').notNull().default(false),
    noticeDays: integer('notice_days').notNull().default(30), // zoveel dagen voor einde herinneren/opzeggen
    value: numeric('value'),
    currency: text('currency').notNull().default('USD'),
    notes: text('notes'),
    createdBy: uuid('created_by').references(() => profiles.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_service_agreements_client').on(table.clientId), index('idx_service_agreements_end').on(table.endDate)]
)

export const clientCandidateShares = pgTable(
  'client_candidate_shares',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    clientId: uuid('client_id')
      .notNull()
      .references(() => clients.id),
    sharedBy: uuid('shared_by').references(() => profiles.id),
    sharedAt: timestamp('shared_at', { withTimezone: true }).notNull().defaultNow(),
    clientFeedback: text('client_feedback'),
  },
  (table) => [unique().on(table.applicationId, table.clientId)]
)

export interface JobScopeEntry {
  category: string // bv. "Technische vakkennis", "Veiligheid", "Gereedschappen" — zie interview_questions
  requirement: string
}

export const clientVacancyRequests = pgTable('client_vacancy_requests', {
  id: uuid('id').defaultRandom().primaryKey(),
  clientId: uuid('client_id')
    .notNull()
    .references(() => clients.id),
  jobCategoryId: uuid('job_category_id').references(() => jobCategories.id),
  quantity: integer('quantity').notNull().default(1),
  referenceNumber: text('reference_number'), // Req# / RFP-ID# van de klantaanvraag (RGM Labor request monitoring)
  notes: text('notes'),
  // Gestructureerde functie-eisen — dezelfde categorieën als het werkervaring-interview,
  // zodat HR de kandidaat er later precies op kan doorvragen. Optioneel, vrij aan te vullen.
  jobScope: jsonb('job_scope').$type<JobScopeEntry[]>().notNull().default([]),
  status: vacancyRequestStatusEnum('status').notNull().default('submitted'),
  requestedBy: uuid('requested_by').references(() => profiles.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const onboardingStepTemplates = pgTable('onboarding_step_templates', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id), // null = alle bedrijven
  stepOrder: integer('step_order').notNull(),
  title: text('title').notNull(),
  description: text('description'),
})

/** Assessment (QC/EN) per sollicitatie: Welding, Machining, Mechanical of Technician. */
export const assessments = pgTable(
  'assessments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    discipline: text('discipline').notNull(), // welding | machining | mechanical | technician
    result: text('result').notNull(), // passed | failed | pending
    assessedOn: date('assessed_on').notNull(),
    assessorName: text('assessor_name').notNull(), // QC-/EN-medewerker (geen eigen app-rol)
    notes: text('notes'),
    recordedBy: uuid('recorded_by').references(() => profiles.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_assessments_application').on(table.applicationId)]
)

/**
 * Medische keuring per sollicitatie (RGM → HCCO, PMS/HPS → Health Control). `validUntil` vult HR
 * zelf in op basis van het certificaat (bij spoed maar één maand geldig) — de app berekent geen
 * vervaldatum zelf, omdat de procesdocumenten geen vaste geldigheidsduur per functie noemen.
 */
export const medicalExaminations = pgTable(
  'medical_examinations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    result: text('result').notNull(), // fit | unfit | pending
    examinedOn: date('examined_on').notNull(),
    validUntil: date('valid_until'),
    isEmergency: boolean('is_emergency').notNull().default(false), // spoed: certificaat één maand geldig
    providerName: text('provider_name'),
    notes: text('notes'),
    recordedBy: uuid('recorded_by').references(() => profiles.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_medical_examinations_application').on(table.applicationId)]
)

/** Stappen die optioneel zijn: ze tellen niet mee voor de voortgang. Eigen tabel zodat de gedeelde stappentabel ongewijzigd blijft. */
export const onboardingOptionalSteps = pgTable('onboarding_optional_steps', {
  stepTemplateId: uuid('step_template_id')
    .primaryKey()
    .references(() => onboardingStepTemplates.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const onboardingProgress = pgTable(
  'onboarding_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    stepTemplateId: uuid('step_template_id')
      .notNull()
      .references(() => onboardingStepTemplates.id),
    status: onboardingStepStatusEnum('status').notNull().default('pending'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    completedBy: uuid('completed_by').references(() => profiles.id),
    notes: text('notes'),
  },
  (table) => [unique().on(table.applicationId, table.stepTemplateId)]
)

export const trainings = pgTable('trainings', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  standard: text('standard'), // bv. ASME, AWS, API
  durationHours: numeric('duration_hours'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const candidateTrainingProgress = pgTable(
  'candidate_training_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    applicationId: uuid('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    trainingId: uuid('training_id')
      .notNull()
      .references(() => trainings.id),
    status: trainingProgressStatusEnum('status').notNull().default('not_started'),
    score: numeric('score'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    notes: text('notes'),
  },
  (table) => [unique().on(table.applicationId, table.trainingId)]
)

export const payrollExportBatches = pgTable('payroll_export_batches', {
  id: uuid('id').defaultRandom().primaryKey(),
  requestedBy: uuid('requested_by').references(() => profiles.id),
  status: payrollExportStatusEnum('status').notNull().default('pending'),
  fileFormat: text('file_format').notNull().default('csv'),
  storagePath: text('storage_path'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
})

export const payrollExportItems = pgTable('payroll_export_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  batchId: uuid('batch_id')
    .notNull()
    .references(() => payrollExportBatches.id, { onDelete: 'cascade' }),
  applicationId: uuid('application_id')
    .notNull()
    .references(() => applications.id),
  externalEmployeeId: text('external_employee_id'),
  exportPayload: jsonb('export_payload'),
})

// --- Audit log: wie deed wat, wanneer — voor compliance en troubleshooting ---

export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorId: uuid('actor_id').references(() => profiles.id),
    actorEmail: text('actor_email'), // ook gezet bij niet-ingelogde acties (bv. publieke sollicitatie)
    action: text('action').notNull(), // bv. "application.status_changed", "profile.created"
    entityType: text('entity_type'), // bv. "application", "profile", "client"
    entityId: text('entity_id'),
    metadata: jsonb('metadata'), // vrije context, bv. { fromStatus, toStatus }
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_audit_log_entity').on(table.entityType, table.entityId),
    index('idx_audit_log_created').on(table.createdAt),
  ]
)

// --- Integraties: publieke API-sleutels + uitgaande webhooks ---

export const apiKeyScopeEnum = pgEnum('api_key_scope', ['applications:read', 'applications:write'])

export const apiKeys = pgTable('api_keys', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  keyPrefix: text('key_prefix').notNull(), // eerste tekens, om de sleutel herkenbaar te tonen zonder de hash te tonen
  keyHash: text('key_hash').notNull().unique(), // sha256 — géén bcrypt, moet indexeerbaar zijn voor lookup
  scopes: jsonb('scopes').$type<string[]>().notNull().default([]),
  active: boolean('active').notNull().default(true),
  createdBy: uuid('created_by').references(() => profiles.id),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const webhookEventEnum = pgEnum('webhook_event', [
  'application.created',
  'application.status_changed',
  'vacancy_request.created',
])

export const webhookEndpoints = pgTable('webhook_endpoints', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  url: text('url').notNull(),
  secret: text('secret').notNull(), // voor HMAC-SHA256 ondertekening van de payload (X-Pansa-Signature)
  events: jsonb('events').$type<string[]>().notNull().default([]),
  active: boolean('active').notNull().default(true),
  createdBy: uuid('created_by').references(() => profiles.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// --- Chat-widget kennisbank (eenvoudige keyword-RAG, geen vector-embeddings) ---

export const chatKbEntries = pgTable('chat_kb_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  topic: text('topic').notNull(), // bv. "Sollicitatieprocedure", "Openingstijden"
  content: text('content').notNull(), // het antwoord/de context die de AI mag gebruiken
  active: boolean('active').notNull().default(true),
  /** Voor welke assistent: 'public' (website-chat), 'hr' (HR-assistent voor staff) of 'both'. */
  audience: text('audience').notNull().default('public'),
  createdBy: uuid('created_by').references(() => profiles.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// --- AI-training: instructies/model per assistent, voorbeeldantwoorden, gespreks-log met feedback ---

export const aiAssistantSettings = pgTable('ai_assistant_settings', {
  assistant: text('assistant').primaryKey(), // 'public' | 'hr'
  instructions: text('instructions').notNull().default(''), // extra instructies bovenop de standaardprompt
  model: text('model'), // null = standaardmodel
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const aiExamples = pgTable('ai_examples', {
  id: uuid('id').defaultRandom().primaryKey(),
  assistant: text('assistant').notNull(), // 'public' | 'hr'
  question: text('question').notNull(),
  answer: text('answer').notNull(), // het modelantwoord waar de AI zich op moet baseren
  active: boolean('active').notNull().default(true),
  createdBy: uuid('created_by').references(() => profiles.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const aiChatLog = pgTable('ai_chat_log', {
  id: uuid('id').defaultRandom().primaryKey(),
  assistant: text('assistant').notNull(), // 'public' | 'hr'
  model: text('model').notNull(),
  question: text('question').notNull(),
  answer: text('answer'), // wordt gevuld zodra de stream klaar is
  rating: integer('rating'), // 1 = goed, -1 = fout
  note: text('note'), // toelichting / gewenst antwoord bij feedback
  source: text('source').notNull().default('test'), // 'test' | 'live'
  createdBy: uuid('created_by').references(() => profiles.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Globale AI-instellingen (één rij, id 'global'): OCR-model, temperatuur en maandbudget. */
export const aiGlobalSettings = pgTable('ai_global_settings', {
  id: text('id').primaryKey().default('global'),
  ocrModel: text('ocr_model'), // null = standaardmodel
  temperature: numeric('temperature'), // null = standaard van het model
  monthlyBudgetUsd: numeric('monthly_budget_usd'), // null = geen limiet
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Verbruik per AI-aanroep. Alleen aantallen en kosten — nooit de vragen of antwoorden zelf. */
export const aiUsage = pgTable(
  'ai_usage',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    feature: text('feature').notNull(), // 'public' | 'hr' | 'ocr' | 'test'
    model: text('model').notNull(),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    costUsd: numeric('cost_usd'), // null = onbekend (gateway gaf geen kosten terug)
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('ai_usage_created_at_idx').on(t.createdAt)],
)

// --- Relations (voor db.query.* joins) ---

export const companiesRelations = relations(companies, ({ many }) => ({
  applications: many(applications),
}))

export const clientsRelations = relations(clients, ({ many }) => ({
  applications: many(applications),
  shares: many(clientCandidateShares),
  vacancyRequests: many(clientVacancyRequests),
}))

export const suppliersRelations = relations(suppliers, () => ({}))

export const jobCategoriesRelations = relations(jobCategories, ({ many }) => ({
  applications: many(applications),
  vacancyRequests: many(clientVacancyRequests),
}))

export const candidatesRelations = relations(candidates, ({ many }) => ({
  applications: many(applications),
  emergencyContacts: many(emergencyContacts),
}))

export const emergencyContactsRelations = relations(emergencyContacts, ({ one }) => ({
  candidate: one(candidates, {
    fields: [emergencyContacts.candidateId],
    references: [candidates.id],
  }),
}))

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  candidate: one(candidates, {
    fields: [applications.candidateId],
    references: [candidates.id],
  }),
  company: one(companies, {
    fields: [applications.companyId],
    references: [companies.id],
  }),
  client: one(clients, {
    fields: [applications.clientId],
    references: [clients.id],
  }),
  jobCategory: one(jobCategories, {
    fields: [applications.jobCategoryId],
    references: [jobCategories.id],
  }),
  documents: many(applicationDocuments),
  statusHistory: many(applicationStatusHistory),
  interviews: many(interviews),
  referenceChecks: many(referenceChecks),
  contracts: many(employmentContracts),
}))

export const applicationDocumentsRelations = relations(applicationDocuments, ({ one }) => ({
  application: one(applications, {
    fields: [applicationDocuments.applicationId],
    references: [applications.id],
  }),
}))

export const interviewsRelations = relations(interviews, ({ one }) => ({
  application: one(applications, {
    fields: [interviews.applicationId],
    references: [applications.id],
  }),
}))

export const referenceChecksRelations = relations(referenceChecks, ({ one }) => ({
  application: one(applications, {
    fields: [referenceChecks.applicationId],
    references: [applications.id],
  }),
}))

export const employmentContractsRelations = relations(employmentContracts, ({ one }) => ({
  application: one(applications, {
    fields: [employmentContracts.applicationId],
    references: [applications.id],
  }),
}))

export const clientCandidateSharesRelations = relations(clientCandidateShares, ({ one }) => ({
  application: one(applications, {
    fields: [clientCandidateShares.applicationId],
    references: [applications.id],
  }),
  client: one(clients, {
    fields: [clientCandidateShares.clientId],
    references: [clients.id],
  }),
}))

export const clientVacancyRequestsRelations = relations(clientVacancyRequests, ({ one }) => ({
  client: one(clients, {
    fields: [clientVacancyRequests.clientId],
    references: [clients.id],
  }),
  jobCategory: one(jobCategories, {
    fields: [clientVacancyRequests.jobCategoryId],
    references: [jobCategories.id],
  }),
}))

// --- Enum value types ---

export type CompanyKind = (typeof companyKindEnum.enumValues)[number]
export type UserRole = (typeof userRoleEnum.enumValues)[number]
export type ApplicationSource = (typeof applicationSourceEnum.enumValues)[number]
export type ApplicationStatus = (typeof applicationStatusEnum.enumValues)[number]
export type DocumentKind = (typeof documentKindEnum.enumValues)[number]
export type OnboardingStepStatus = (typeof onboardingStepStatusEnum.enumValues)[number]
export type TrainingProgressStatus = (typeof trainingProgressStatusEnum.enumValues)[number]
export type PayrollExportStatus = (typeof payrollExportStatusEnum.enumValues)[number]
export type ClientStatus = (typeof clientStatusEnum.enumValues)[number]
export type SupplierKind = (typeof supplierKindEnum.enumValues)[number]
export type JobBranche = (typeof jobBrancheEnum.enumValues)[number]
export type JobLevel = (typeof jobLevelEnum.enumValues)[number]
export type InterviewType = (typeof interviewTypeEnum.enumValues)[number]
export type ContractStage = (typeof contractStageEnum.enumValues)[number]
export type ContractStatus = (typeof contractStatusEnum.enumValues)[number]
export type VacancyRequestStatus = (typeof vacancyRequestStatusEnum.enumValues)[number]
export type MaritalStatus = (typeof maritalStatusEnum.enumValues)[number]
export type Gender = (typeof genderEnum.enumValues)[number]

// --- Types ---

export type Company = typeof companies.$inferSelect
export type NewCompany = typeof companies.$inferInsert

export type Client = typeof clients.$inferSelect
export type ServiceAgreement = typeof serviceAgreements.$inferSelect
export type AgreementKind = (typeof agreementKindEnum.enumValues)[number]
export type AgreementStatus = (typeof agreementStatusEnum.enumValues)[number]
export type NewClient = typeof clients.$inferInsert

export type Supplier = typeof suppliers.$inferSelect
export type NewSupplier = typeof suppliers.$inferInsert

export type JobCategory = typeof jobCategories.$inferSelect
export type NewJobCategory = typeof jobCategories.$inferInsert

export type Profile = typeof profiles.$inferSelect
export type NewProfile = typeof profiles.$inferInsert

export type Candidate = typeof candidates.$inferSelect
export type NewCandidate = typeof candidates.$inferInsert

export type EmergencyContact = typeof emergencyContacts.$inferSelect
export type NewEmergencyContact = typeof emergencyContacts.$inferInsert

export type Application = typeof applications.$inferSelect
export type NewApplication = typeof applications.$inferInsert

export type ApplicationDocument = typeof applicationDocuments.$inferSelect
export type NewApplicationDocument = typeof applicationDocuments.$inferInsert

export type ApplicationStatusHistoryRow = typeof applicationStatusHistory.$inferSelect

export type Interview = typeof interviews.$inferSelect
export type NewInterview = typeof interviews.$inferInsert

export type InterviewQuestion = typeof interviewQuestions.$inferSelect
export type NewInterviewQuestion = typeof interviewQuestions.$inferInsert

export type ReferenceCheck = typeof referenceChecks.$inferSelect
export type NewReferenceCheck = typeof referenceChecks.$inferInsert

export type EmploymentContract = typeof employmentContracts.$inferSelect
export type NewEmploymentContract = typeof employmentContracts.$inferInsert

export type MedicalExamination = typeof medicalExaminations.$inferSelect

export type ClientCandidateShareRow = typeof clientCandidateShares.$inferSelect

export type ClientVacancyRequest = typeof clientVacancyRequests.$inferSelect
export type NewClientVacancyRequest = typeof clientVacancyRequests.$inferInsert

export type OnboardingStepTemplate = typeof onboardingStepTemplates.$inferSelect
export type NewOnboardingStepTemplate = typeof onboardingStepTemplates.$inferInsert

export type OnboardingProgressRow = typeof onboardingProgress.$inferSelect

export type Training = typeof trainings.$inferSelect
export type NewTraining = typeof trainings.$inferInsert

export type CandidateTrainingProgressRow = typeof candidateTrainingProgress.$inferSelect

export type PayrollExportBatch = typeof payrollExportBatches.$inferSelect
export type PayrollExportItem = typeof payrollExportItems.$inferSelect

export type AuditLogRow = typeof auditLog.$inferSelect
export type NewAuditLogRow = typeof auditLog.$inferInsert

export type ApiKey = typeof apiKeys.$inferSelect
export type NewApiKey = typeof apiKeys.$inferInsert
export type ApiKeyScope = (typeof apiKeyScopeEnum.enumValues)[number]

export type WebhookEndpoint = typeof webhookEndpoints.$inferSelect
export type NewWebhookEndpoint = typeof webhookEndpoints.$inferInsert
export type WebhookEvent = (typeof webhookEventEnum.enumValues)[number]

export type ChatKbEntry = typeof chatKbEntries.$inferSelect
export type NewChatKbEntry = typeof chatKbEntries.$inferInsert
export type AiAssistantSetting = typeof aiAssistantSettings.$inferSelect
export type AiExample = typeof aiExamples.$inferSelect
export type AiChatLogRow = typeof aiChatLog.$inferSelect
export type AiGlobalSettings = typeof aiGlobalSettings.$inferSelect

export type AuthToken = typeof authTokens.$inferSelect
export type AuthTokenPurpose = (typeof authTokenPurposeEnum.enumValues)[number]
export type LoginAttempt = typeof loginAttempts.$inferSelect

export type MailOutboxRow = typeof mailOutbox.$inferSelect
export type MailStatus = (typeof mailStatusEnum.enumValues)[number]

/**
 * Publicatiegegevens per vacature-aanvraag (aparte tabel: zo blijft de aanvraag zelf ongewijzigd).
 * Geen rij = oude gedrag (open aanvraag staat gewoon op de site met standaardtekst en branchefoto).
 */
export const vacancyPostings = pgTable('vacancy_postings', {
  requestId: uuid('request_id')
    .primaryKey()
    .references(() => clientVacancyRequests.id, { onDelete: 'cascade' }),
  title: text('title'), // null = functienaam uit de functiecategorie
  location: text('location'),
  description: text('description'),
  requirementsText: text('requirements_text'),
  offer: text('offer'),
  closingDate: text('closing_date'), // yyyy-mm-dd — laatste dag op de website
  publishFrom: text('publish_from'), // yyyy-mm-dd — eerste dag op de website (leeg = direct)
  slug: text('slug').unique(), // leesbare URL: /vacatures/<slug>
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  keywords: text('keywords'),
  employmentType: text('employment_type').notNull().default('FULL_TIME'), // schema.org: FULL_TIME | PART_TIME | CONTRACTOR | TEMPORARY
  noindex: boolean('noindex').notNull().default(false),
  imagePath: text('image_path'), // pad in de private blob store
  published: boolean('published').notNull().default(false),
  updatedBy: uuid('updated_by').references(() => profiles.id),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Taalinstellingen van de klantzone per client (aparte tabel; geen rij = Nederlands + Engels, standaard Nederlands). */
export const clientPortalSettings = pgTable('client_portal_settings', {
  clientId: uuid('client_id')
    .primaryKey()
    .references(() => clients.id, { onDelete: 'cascade' }),
  languages: text('languages').array().notNull().default(['nl', 'en']),
  defaultLanguage: text('default_language').notNull().default('nl'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Pasfoto per kandidaat (aparte tabel, bestand in de private blob store). Alleen zichtbaar voor PHOTO_ROLES in de admin. */
export const candidatePhotos = pgTable('candidate_photos', {
  candidateId: uuid('candidate_id')
    .primaryKey()
    .references(() => candidates.id, { onDelete: 'cascade' }),
  storagePath: text('storage_path').notNull(),
  updatedBy: uuid('updated_by').references(() => profiles.id),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/**
 * Toegangsregels per medewerker (staff): per onderdeel geen/lezen/bewerken, optioneel met een periode (van/tot).
 * Geldt een regel op dit moment, dan wint die van het rol-standaard (zie lib/access.ts). Super admins zijn niet te beperken.
 */
export const staffAccessRules = pgTable('staff_access_rules', {
  id: uuid('id').defaultRandom().primaryKey(),
  profileId: uuid('profile_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  area: text('area').notNull(),
  level: text('level').notNull(), // 'none' | 'read' | 'edit'
  validFrom: timestamp('valid_from', { withTimezone: true }),
  validUntil: timestamp('valid_until', { withTimezone: true }),
  note: text('note'),
  createdBy: uuid('created_by').references(() => profiles.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// --- Eigen vragen op de publieke formulieren (beheerbaar via Instellingen → Formulieren) ---

/** form: 'apply' (sollicitatie) | 'staffing' (personeelsaanvraag). fieldType: text | textarea | select | yesno | number | date. */
export const formQuestions = pgTable('form_questions', {
  id: uuid('id').defaultRandom().primaryKey(),
  form: text('form').notNull(),
  label: text('label').notNull(),
  helpText: text('help_text'),
  fieldType: text('field_type').notNull().default('text'),
  options: jsonb('options').$type<string[]>().notNull().default([]),
  required: boolean('required').notNull().default(false),
  active: boolean('active').notNull().default(true),
  stepOrder: integer('step_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Antwoord op een eigen vraag. `label` is een kopie, zodat het antwoord leesbaar blijft als de vraag wijzigt of verdwijnt. */
export const formAnswers = pgTable(
  'form_answers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    entityType: text('entity_type').notNull(), // 'application' | 'vacancy_request'
    entityId: uuid('entity_id').notNull(),
    questionId: uuid('question_id').references(() => formQuestions.id, { onDelete: 'set null' }),
    label: text('label').notNull(),
    value: text('value').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_form_answers_entity').on(table.entityType, table.entityId)]
)

/** Aangepaste rijen van de tabellen op de Werkwijze-pagina. Geen rijen voor een onderdeel = standaardtekst uit lib/werkwijze-defaults.ts. */
export const werkwijzeRows = pgTable(
  'werkwijze_rows',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    section: text('section').notNull(),
    position: integer('position').notNull().default(0),
    cells: jsonb('cells').$type<string[]>().notNull().default([]),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_werkwijze_rows_section').on(table.section, table.position)]
)
