-- Create custom types (skip if they already exist)
CREATE TYPE membership_status AS ENUM ('none','trial','active','paused','canceled');
CREATE TYPE msg_channel AS ENUM ('email','sms','phone','inapp');
CREATE TYPE msg_direction AS ENUM ('inbound','outbound','system');
CREATE TYPE interaction_type AS ENUM ('note','call','meeting','task','other');

-- Add new columns to patients table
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
  ADD COLUMN IF NOT EXISTS resources jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS notes text;

-- Create related tables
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

CREATE TABLE IF NOT EXISTS public.patient_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  storage_path text,
  url text,
  content_type text,
  size_bytes bigint,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  meta jsonb DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.patient_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  type interaction_type NOT NULL DEFAULT 'note',
  summary text,
  details text,
  actor uuid,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  meta jsonb DEFAULT '{}'::jsonb
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_patient_messages_patient_created ON public.patient_messages(patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_patient_files_patient_created ON public.patient_files(patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_patient_interactions_patient_time ON public.patient_interactions(patient_id, occurred_at DESC);

-- Enable RLS
ALTER TABLE public.patient_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_interactions ENABLE ROW LEVEL SECURITY;

-- Create policies (if they don't exist, they'll error but that's OK)
CREATE POLICY pm_staff_read ON public.patient_messages FOR SELECT USING (true);
CREATE POLICY pm_staff_write ON public.patient_messages FOR INSERT WITH CHECK (true);
CREATE POLICY pf_staff_read ON public.patient_files FOR SELECT USING (true);
CREATE POLICY pf_staff_write ON public.patient_files FOR INSERT WITH CHECK (true);
CREATE POLICY pi_staff_read ON public.patient_interactions FOR SELECT USING (true);
CREATE POLICY pi_staff_write ON public.patient_interactions FOR INSERT WITH CHECK (true);