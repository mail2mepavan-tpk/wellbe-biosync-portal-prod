-- Create the main patients table first
CREATE TABLE IF NOT EXISTS public.patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text UNIQUE,
  legacy_id text,
  
  -- Basic info
  first_name text,
  last_name text,
  name text,
  email text UNIQUE,
  phone text,
  
  -- Address
  address_street text,
  address_city text,
  address_state text,
  address_zip text,
  
  -- Status
  patient_status text DEFAULT 'active',
  account_status text DEFAULT 'active',
  
  -- New fields
  nickname text,
  title text,
  birth_date date,
  company text,
  email_opt_in boolean DEFAULT false,
  sms_opt_in boolean DEFAULT false,
  memo text,
  cancellation_list boolean DEFAULT false,
  first_clinical_service_complete boolean DEFAULT false,
  first_clinical_service_date date,
  membership_status text DEFAULT 'none',
  membership_start_date date,
  membership_type text,
  phone_work text,
  phone_mobile text,
  resources jsonb DEFAULT '[]'::jsonb,
  notes text,
  
  -- Metadata
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patients_email ON public.patients(email);
CREATE INDEX IF NOT EXISTS idx_patients_client_id ON public.patients(client_id);
CREATE INDEX IF NOT EXISTS idx_patients_name ON public.patients(first_name, last_name);

-- Create related tables
CREATE TABLE IF NOT EXISTS public.patient_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('email','sms','phone','inapp')),
  direction text NOT NULL DEFAULT 'system' CHECK (direction IN ('inbound','outbound','system')),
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
  type text NOT NULL DEFAULT 'note' CHECK (type IN ('note','call','meeting','task','other')),
  summary text,
  details text,
  actor uuid,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  meta jsonb DEFAULT '{}'::jsonb
);

-- Create indexes on related tables
CREATE INDEX IF NOT EXISTS idx_patient_messages_patient_created ON public.patient_messages(patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_patient_files_patient_created ON public.patient_files(patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_patient_interactions_patient_time ON public.patient_interactions(patient_id, occurred_at DESC);

-- Enable RLS
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_interactions ENABLE ROW LEVEL SECURITY;

-- Create open policies (adjust these based on your auth needs)
CREATE POLICY patients_all ON public.patients FOR ALL USING (true);
CREATE POLICY messages_all ON public.patient_messages FOR ALL USING (true);
CREATE POLICY files_all ON public.patient_files FOR ALL USING (true);
CREATE POLICY interactions_all ON public.patient_interactions FOR ALL USING (true);