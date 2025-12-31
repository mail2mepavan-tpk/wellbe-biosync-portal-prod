-- Enums
DO $ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='appointment_status') THEN
    CREATE TYPE appointment_status AS ENUM (
      'scheduled','confirmed','checked_in','completed','canceled','no_show','rescheduled','pending_payment'
    );
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $;

DO $ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='payment_status') THEN
    CREATE TYPE payment_status AS ENUM ('pending','authorized','paid','refunded','voided','failed');
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL; END $;

-- Core appointments table
CREATE TABLE IF NOT EXISTS public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  start_time timestamptz NOT NULL,
  end_time   timestamptz NOT NULL,
  location text,                -- e.g., 'birmingham', 'uwm'
  service_key text,             -- e.g., 'chiropractic','massage'
  service_name text,            -- display name
  provider text,                -- clinician/therapist name or id
  notes text,
  status appointment_status NOT NULL DEFAULT 'scheduled',
  external_ref text,            -- id from Square/Calendly/etc. (optional)
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_appt_patient_time ON public.appointments(patient_id, start_time DESC);
CREATE INDEX IF NOT EXISTS idx_appt_time ON public.appointments(start_time);

-- Optional detail row per service (multi-service appts)
CREATE TABLE IF NOT EXISTS public.appointment_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  key text,              -- internal key
  name text,             -- display name
  duration_min int,
  price_cents int,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_apptsvc_appt ON public.appointment_services(appointment_id);

-- Payment placeholder for future flows
CREATE TABLE IF NOT EXISTS public.appointment_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  amount_cents int NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  status payment_status NOT NULL DEFAULT 'pending',
  method text,            -- 'square','stripe','cash','card_on_file', etc.
  external_ref text,      -- processor id
  created_at timestamptz NOT NULL DEFAULT now(),
  meta jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_apptpay_appt ON public.appointment_payments(appointment_id);

-- Simple helper view (next 5 appts per patient)
CREATE OR REPLACE VIEW public.patient_next_appointments AS
  SELECT a.*
  FROM public.appointments a
  WHERE a.start_time >= now()
  ORDER BY a.start_time ASC;

-- RLS (example: staff/admin only; adjust to your auth)
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_payments ENABLE ROW LEVEL SECURITY;

DO $ BEGIN
  EXECUTE 'CREATE POLICY appt_staff_read ON public.appointments FOR SELECT USING (auth.role() IN ('"'admin'"','"'staff'"'))';
EXCEPTION WHEN duplicate_object THEN NULL; END $;
DO $ BEGIN
  EXECUTE 'CREATE POLICY appt_staff_write ON public.appointments FOR INSERT WITH CHECK (auth.role() IN ('"'admin'"','"'staff'"'))';
EXCEPTION WHEN duplicate_object THEN NULL; END $;
DO $ BEGIN
  EXECUTE 'CREATE POLICY appt_staff_update ON public.appointments FOR UPDATE USING (auth.role() IN ('"'admin'"','"'staff'"'))';
EXCEPTION WHEN duplicate_object THEN NULL; END $;

DO $ BEGIN
  EXECUTE 'CREATE POLICY apptsvc_staff_rw ON public.appointment_services FOR ALL USING (auth.role() IN ('"'admin'"','"'staff'"')) WITH CHECK (auth.role() IN ('"'admin'"','"'staff'"'))';
EXCEPTION WHEN duplicate_object THEN NULL; END $;

DO $ BEGIN
  EXECUTE 'CREATE POLICY apptpay_staff_rw ON public.appointment_payments FOR ALL USING (auth.role() IN ('"'admin'"','"'staff'"')) WITH CHECK (auth.role() IN ('"'admin'"','"'staff'"'))';
EXCEPTION WHEN duplicate_object THEN NULL; END $;
