-- Idempotent helpers
DO $ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'membership_status') THEN
    CREATE TYPE membership_status AS ENUM ('none','trial','active','paused','canceled');
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $;

DO $ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'msg_channel') THEN
    CREATE TYPE msg_channel AS ENUM ('email','sms','phone','inapp');
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $;

DO $ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'msg_direction') THEN
    CREATE TYPE msg_direction AS ENUM ('inbound','outbound','system');
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $;

DO $ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'interaction_type') THEN
    CREATE TYPE interaction_type AS ENUM ('note','call','meeting','task','other');
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $;

-- 3A) PATIENTS: add requested columns (nullable first; you can tighten later)
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS nickname text,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS birth_date date,
  ADD COLUMN IF NOT EXISTS company text,
  ADD COLUMN IF NOT EXISTS email_opt_in boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS sms_opt_in boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS memo text,
  ADD COLUMN IF NOT EXISTS cancellation_list boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS first_clinical_service_complete boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS first_clinical_service_date date,
  ADD COLUMN IF NOT EXISTS membership_status membership_status DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS membership_start_date date,
  ADD COLUMN IF NOT EXISTS membership_type text,
  ADD COLUMN IF NOT EXISTS phone_work text,
  ADD COLUMN IF NOT EXISTS phone_mobile text,
  ADD COLUMN IF NOT EXISTS resources jsonb DEFAULT '[]'::jsonb,   -- [{label,url}]
  ADD COLUMN IF NOT EXISTS notes text;

-- 3B) RELATED TABLES: messages, files, interactions (future-ready)
CREATE TABLE IF NOT EXISTS public.patient_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  channel msg_channel NOT NULL,
  direction msg_direction NOT NULL DEFAULT 'system',
  subject text,
  body text,
  meta jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_patient_messages_patient_created ON public.patient_messages(patient_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.patient_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  storage_path text,      -- e.g., Supabase Storage path
  url text,               -- signed/public URL if used
  content_type text,
  size_bytes bigint,
  uploaded_by uuid,       -- staff user id, if available
  created_at timestamptz NOT NULL DEFAULT now(),
  meta jsonb DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_patient_files_patient_created ON public.patient_files(patient_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.patient_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  type interaction_type NOT NULL DEFAULT 'note',
  summary text,
  details text,
  actor uuid,                 -- staff user id
  occurred_at timestamptz NOT NULL DEFAULT now(),
  meta jsonb DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_patient_interactions_patient_time ON public.patient_interactions(patient_id, occurred_at DESC);

-- 3C) BASIC RLS (adjust to your model):
ALTER TABLE public.patient_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_interactions ENABLE ROW LEVEL SECURITY;

DO $ BEGIN
  -- Staff-only read/write policies example; replace role checks to match your auth schema
  EXECUTE 'CREATE POLICY pm_staff_read ON public.patient_messages FOR SELECT USING (auth.role() = ''admin'' OR auth.role() = ''staff'')';
EXCEPTION WHEN duplicate_object THEN NULL; END $;
DO $ BEGIN
  EXECUTE 'CREATE POLICY pm_staff_write ON public.patient_messages FOR INSERT WITH CHECK (auth.role() = ''admin'' OR auth.role() = ''staff'')';
EXCEPTION WHEN duplicate_object THEN NULL; END $;

DO $ BEGIN
  EXECUTE 'CREATE POLICY pf_staff_read ON public.patient_files FOR SELECT USING (auth.role() = ''admin'' OR auth.role() = ''staff'')';
EXCEPTION WHEN duplicate_object THEN NULL; END $;
DO $ BEGIN
  EXECUTE 'CREATE POLICY pf_staff_write ON public.patient_files FOR INSERT WITH CHECK (auth.role() = ''admin'' OR auth.role() = ''staff'')';
EXCEPTION WHEN duplicate_object THEN NULL; END $;

DO $ BEGIN
  EXECUTE 'CREATE POLICY pi_staff_read ON public.patient_interactions FOR SELECT USING (auth.role() = ''admin'' OR auth.role() = ''staff'')';
EXCEPTION WHEN duplicate_object THEN NULL; END $;
DO $ BEGIN
  EXECUTE 'CREATE POLICY pi_staff_write ON public.patient_interactions FOR INSERT WITH CHECK (auth.role() = ''admin'' OR auth.role() = ''staff'')';
EXCEPTION WHEN duplicate_object THEN NULL; END $;

-- Done.
