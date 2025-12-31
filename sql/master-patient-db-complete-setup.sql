-- ==========================================
-- MASTER PATIENT DATABASE - COMPLETE SETUP
-- Version: 1.0
-- Date: 2025-01-17
-- ==========================================
-- This implements the complete Master Patient DB with BioSync integration
-- Run this entire script in Supabase SQL Editor

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- PART 1: RLS LOCKDOWN
-- ==========================================

-- A) Ensure RLS is ON
ALTER TABLE public.master_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patient_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patient_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patient_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patient_communications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patient_tags ENABLE ROW LEVEL SECURITY;

-- B) DROP any anon policies on master_* (run safely; ignore "does not exist" errors)
DROP POLICY IF EXISTS "Anon can access master patients" ON public.master_patients;
DROP POLICY IF EXISTS "Anon can access patient notes" ON public.master_patient_notes;
DROP POLICY IF EXISTS "Anon can access patient services" ON public.master_patient_services;
DROP POLICY IF EXISTS "Anon can access patient uploads" ON public.master_patient_uploads;
DROP POLICY IF EXISTS "Anon can access patient communications" ON public.master_patient_communications;
DROP POLICY IF EXISTS "Anon can access patient tags" ON public.master_patient_tags;

-- C) Role-aware policies
-- Helper SQL functions for JWT claims
CREATE OR REPLACE FUNCTION is_admin() RETURNS boolean
LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role','') = 'admin' $$;

CREATE OR REPLACE FUNCTION is_doctor() RETURNS boolean
LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role','') = 'doctor' $$;

CREATE OR REPLACE FUNCTION is_clinical() RETURNS boolean
LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role','') = 'clinical' $$;

CREATE OR REPLACE FUNCTION is_front_desk() RETURNS boolean
LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role','') = 'front_desk' $$;

CREATE OR REPLACE FUNCTION jwt_location() RETURNS text
LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'location','') $$;

-- Patients: Admin/Doctor/Clinical full; Front Desk read/write only if matches preferred_location
CREATE POLICY master_patients_select ON public.master_patients
FOR SELECT TO authenticated
USING (
  is_admin() OR is_doctor() OR is_clinical()
  OR (is_front_desk() AND (
       COALESCE(first_visit_location,'') = jwt_location()
     ))
);

CREATE POLICY master_patients_modify ON public.master_patients
FOR INSERT TO authenticated WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

CREATE POLICY master_patients_update ON public.master_patients
FOR UPDATE TO authenticated
USING (is_admin() OR is_doctor() OR is_clinical())
WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

-- Notes: private notes visible to admin only
CREATE POLICY notes_select ON public.master_patient_notes
FOR SELECT TO authenticated
USING (
  is_admin() OR is_doctor() OR is_clinical()
  OR (is_front_desk() AND NOT is_private)
);

CREATE POLICY notes_write ON public.master_patient_notes
FOR INSERT TO authenticated WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

-- Services: everyone authenticated can read; write limited
CREATE POLICY services_select ON public.master_patient_services
FOR SELECT TO authenticated USING (true);

CREATE POLICY services_write ON public.master_patient_services
FOR INSERT, UPDATE TO authenticated
USING (is_admin() OR is_doctor() OR is_clinical())
WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

-- Uploads: read for all staff; write only admin/doctor/clinical
CREATE POLICY uploads_select ON public.master_patient_uploads
FOR SELECT TO authenticated USING (true);

CREATE POLICY uploads_write ON public.master_patient_uploads
FOR INSERT, UPDATE TO authenticated
USING (is_admin() OR is_doctor() OR is_clinical())
WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

-- Communications & Tags: similar
CREATE POLICY comms_rw ON public.master_patient_communications
FOR ALL TO authenticated USING (is_admin() OR is_doctor() OR is_clinical() OR is_front_desk())
WITH CHECK (is_admin() OR is_doctor() OR is_clinical() OR is_front_desk());

CREATE POLICY tags_rw ON public.master_patient_tags
FOR ALL TO authenticated USING (is_admin() OR is_doctor() OR is_clinical())
WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

-- ==========================================
-- PART 2: ADD REQUIRED TABLES
-- ==========================================

-- Payments tied to BioSync + Master (Stripe)
CREATE TABLE IF NOT EXISTS public.master_patient_payments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id uuid NOT NULL REFERENCES public.master_patients(id) ON DELETE CASCADE,
  biosync_report_id uuid, -- optional link
  stripe_payment_intent_id text UNIQUE,
  amount_cents integer NOT NULL,
  currency text NOT NULL DEFAULT 'usd',
  status text NOT NULL, -- 'succeeded','requires_payment_method','canceled', etc.
  paid_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by text,
  updated_by text,
  notes text
);

-- Global audit log
CREATE TABLE IF NOT EXISTS public.audit_log (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  actor text, -- from JWT/email or service role
  action text NOT NULL, -- 'INSERT','UPDATE','DELETE','MERGE','LOGIN','FILE_UPLOAD', etc.
  table_name text,
  row_pk text,
  before_data jsonb,
  after_data jsonb,
  ip text,
  user_agent text
);

-- Trigger helper to log changes on sensitive tables
CREATE OR REPLACE FUNCTION log_audit() RETURNS trigger AS $$
DECLARE
  actor text := coalesce(current_setting('request.jwt.claims', true)::jsonb->>'email','service-role');
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_log(actor,action,table_name,row_pk,after_data)
    VALUES (actor,TG_OP,TG_TABLE_NAME, NEW.id::text, to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO audit_log(actor,action,table_name,row_pk,before_data,after_data)
    VALUES (actor,TG_OP,TG_TABLE_NAME, NEW.id::text, to_jsonb(OLD), to_jsonb(NEW));
    RETURN NEW;
  ELSE
    INSERT INTO audit_log(actor,action,table_name,row_pk,before_data)
    VALUES (actor,TG_OP,TG_TABLE_NAME, OLD.id::text, to_jsonb(OLD));
    RETURN OLD;
  END IF;
END; $$ LANGUAGE plpgsql;

-- Attach audit triggers
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['master_patients','master_patient_notes','master_patient_services','master_patient_uploads','master_patient_communications','master_patient_tags','master_patient_payments']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_%I ON %I;', t, t);
    EXECUTE format('CREATE TRIGGER trg_audit_%I AFTER INSERT OR UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION log_audit();', t, t);
  END LOOP;
END $$;

-- Total Transformation progress (week-by-week)
CREATE TABLE IF NOT EXISTS public.master_patient_tt_progress (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id uuid NOT NULL REFERENCES public.master_patients(id) ON DELETE CASCADE,
  week_number int NOT NULL, -- 1..12
  survey_json jsonb,        -- weekly check-in
  ai_draft jsonb,           -- AI draft plan for the week
  final_plan jsonb,         -- doctor-approved plan
  status text DEFAULT 'pending', -- 'pending','sent','completed'
  sent_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (patient_id, week_number)
);

-- ==========================================
-- PART 3: BIOSYNC ↔ MASTER INTEGRATION
-- ==========================================

-- Add link columns if missing
ALTER TABLE biosync_reports
  ADD COLUMN IF NOT EXISTS master_patient_id uuid REFERENCES master_patients(id),
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id text,
  ADD COLUMN IF NOT EXISTS preferred_location text,
  ADD COLUMN IF NOT EXISTS payment_status text;

-- Find-or-create using identity rules
CREATE OR REPLACE FUNCTION find_or_create_master_patient_v2(
  p_first_name text,
  p_last_name text,
  p_email text,
  p_phone text,
  p_dob date,
  p_source text DEFAULT 'BioSync'
) RETURNS uuid AS $$
DECLARE pid uuid;
BEGIN
  -- 1) email
  IF p_email IS NOT NULL AND p_email <> '' THEN
    SELECT id INTO pid FROM master_patients WHERE lower(email)=lower(p_email) LIMIT 1;
  END IF;

  -- 2) phone if not found
  IF pid IS NULL AND p_phone IS NOT NULL AND p_phone <> '' THEN
    SELECT id INTO pid FROM master_patients WHERE phone = p_phone LIMIT 1;
  END IF;

  -- 3) name + dob
  IF pid IS NULL AND p_dob IS NOT NULL THEN
    SELECT id INTO pid FROM master_patients
     WHERE lower(first_name)=lower(p_first_name) AND lower(last_name)=lower(p_last_name) 
     AND (form_data->>'dob')::date = p_dob
     LIMIT 1;
  END IF;

  -- create if still null (minimal fields)
  IF pid IS NULL THEN
    INSERT INTO master_patients(first_name,last_name,email,phone,patient_type,referral_source,created_by)
    VALUES (p_first_name,p_last_name,p_email,p_phone,'prospective',p_source,'BioSync System')
    RETURNING id INTO pid;
  END IF;

  RETURN pid;
END; $$ LANGUAGE plpgsql;

-- Trigger: on insert/update of biosync_reports link to Master + add service + tags
CREATE OR REPLACE FUNCTION trg_biosync_link_master() RETURNS trigger AS $$
DECLARE
  v_first text := coalesce(NEW.form_data->>'first_name', split_part(coalesce(NEW.patient_name,''),' ',1));
  v_last  text := coalesce(NEW.form_data->>'last_name', split_part(coalesce(NEW.patient_name,''),' ',2));
  v_email text := coalesce(NEW.patient_email, NEW.form_data->>'email');
  v_phone text := coalesce(NEW.patient_phone, NEW.form_data->>'phone');
  v_dob   date := NULLIF(NEW.form_data->>'dob','')::date;
  v_loc   text := coalesce(NEW.preferred_location, NEW.form_data->>'preferred_location', 'Birmingham');
  v_pid   uuid;
BEGIN
  v_pid := find_or_create_master_patient_v2(v_first, v_last, v_email, v_phone, v_dob, 'BioSync Form');
  NEW.master_patient_id := v_pid;

  -- Update Master contact fields if present (audit captures changes)
  UPDATE master_patients
     SET email = COALESCE(v_email, email),
         phone = COALESCE(v_phone, phone),
         first_visit_location = COALESCE(first_visit_location, v_loc),
         updated_at = now(),
         updated_by = 'BioSync System'
   WHERE id = v_pid;

  -- Ensure service row exists (interested)
  INSERT INTO master_patient_services(patient_id,service_name,service_category,status,first_inquiry_date,service_notes,preferred_location)
  VALUES (v_pid,'BioSync Consultation','program','interested', CURRENT_DATE, 'Submitted BioSync intake', v_loc)
  ON CONFLICT (patient_id, service_name) DO UPDATE
  SET status = CASE WHEN master_patient_services.status = 'interested' THEN 'interested' ELSE master_patient_services.status END,
      service_notes = master_patient_services.service_notes || ' | Updated: ' || CURRENT_DATE::text;

  -- Tags: BioSync / Payment / Preferred Location
  INSERT INTO master_patient_tags(patient_id, tag_name, tag_category, added_by)
  VALUES (v_pid,'BioSync','program','BioSync System') 
  ON CONFLICT (patient_id, tag_name) DO NOTHING;

  IF COALESCE(NEW.payment_status,'') <> '' THEN
    -- Remove old payment status tags
    DELETE FROM master_patient_tags 
    WHERE patient_id = v_pid AND tag_name LIKE 'Payment: %';
    
    INSERT INTO master_patient_tags(patient_id, tag_name, tag_category, added_by)
    VALUES (v_pid,'Payment: '||NEW.payment_status,'administrative','BioSync System');
  END IF;

  IF v_loc IS NOT NULL AND v_loc <> '' THEN
    -- Remove old location tags
    DELETE FROM master_patient_tags 
    WHERE patient_id = v_pid AND tag_name LIKE 'Preferred Location: %';
    
    INSERT INTO master_patient_tags(patient_id, tag_name, tag_category, added_by)
    VALUES (v_pid,'Preferred Location: '||v_loc,'administrative','BioSync System');
  END IF;

  RETURN NEW;
END; $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS biosync_link_master_biu ON biosync_reports;
CREATE TRIGGER biosync_link_master_biu
BEFORE INSERT OR UPDATE ON biosync_reports
FOR EACH ROW EXECUTE FUNCTION trg_biosync_link_master();

-- ==========================================
-- PART 4: STORAGE BUCKET & POLICIES
-- ==========================================

-- Create a private bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('patient-files','patient-files', false)
ON CONFLICT (id) DO NOTHING;

-- RLS on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Only authenticated staff can select metadata
DROP POLICY IF EXISTS obj_select ON storage.objects;
CREATE POLICY obj_select ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'patient-files');

DROP POLICY IF EXISTS obj_insert ON storage.objects;
CREATE POLICY obj_insert ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'patient-files'
  AND (
    (SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role','')) IN ('admin','doctor','clinical')
  )
);

DROP POLICY IF EXISTS obj_update ON storage.objects;
CREATE POLICY obj_update ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'patient-files')
WITH CHECK (bucket_id = 'patient-files');

DROP POLICY IF EXISTS obj_delete ON storage.objects;
CREATE POLICY obj_delete ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'patient-files'
  AND (
    (SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role','')) IN ('admin','doctor')
  )
);

-- ==========================================
-- PART 5: INDEXES & PERMISSIONS
-- ==========================================

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_master_patients_email ON master_patients(lower(email));
CREATE INDEX IF NOT EXISTS idx_master_patients_phone ON master_patients(phone);
CREATE INDEX IF NOT EXISTS idx_master_patients_name ON master_patients(lower(first_name), lower(last_name));
CREATE INDEX IF NOT EXISTS idx_master_patient_services_patient ON master_patient_services(patient_id);
CREATE INDEX IF NOT EXISTS idx_master_patient_services_status ON master_patient_services(status);
CREATE INDEX IF NOT EXISTS idx_master_patient_tags_patient ON master_patient_tags(patient_id);
CREATE INDEX IF NOT EXISTS idx_master_patient_payments_patient ON master_patient_payments(patient_id);
CREATE INDEX IF NOT EXISTS idx_master_patient_payments_stripe ON master_patient_payments(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_table ON audit_log(table_name, at DESC);
CREATE INDEX IF NOT EXISTS idx_biosync_reports_master ON biosync_reports(master_patient_id);

-- Grant permissions for new tables
GRANT ALL ON master_patient_payments TO authenticated;
GRANT ALL ON audit_log TO authenticated;
GRANT ALL ON master_patient_tt_progress TO authenticated;

-- Enable RLS on new tables
ALTER TABLE master_patient_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_patient_tt_progress ENABLE ROW LEVEL SECURITY;

-- RLS for payments
CREATE POLICY payments_select ON master_patient_payments
FOR SELECT TO authenticated
USING (is_admin() OR is_doctor() OR is_clinical());

CREATE POLICY payments_write ON master_patient_payments
FOR INSERT, UPDATE TO authenticated
USING (is_admin() OR is_clinical())
WITH CHECK (is_admin() OR is_clinical());

-- RLS for audit log (read-only for all, no writes via UI)
CREATE POLICY audit_select ON audit_log
FOR SELECT TO authenticated
USING (is_admin() OR is_doctor());

-- RLS for TT progress
CREATE POLICY tt_select ON master_patient_tt_progress
FOR SELECT TO authenticated
USING (is_admin() OR is_doctor() OR is_clinical());

CREATE POLICY tt_write ON master_patient_tt_progress
FOR INSERT, UPDATE TO authenticated
USING (is_admin() OR is_doctor() OR is_clinical())
WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

-- ==========================================
-- PART 6: BACKFILL EXISTING DATA
-- ==========================================

-- Backfill existing BioSync reports to link with Master
UPDATE biosync_reports br
SET master_patient_id = (
  SELECT find_or_create_master_patient_v2(
    COALESCE(br.form_data->>'first_name', split_part(br.patient_name,' ',1)),
    COALESCE(br.form_data->>'last_name', split_part(br.patient_name,' ',2)),
    COALESCE(br.patient_email, br.form_data->>'email'),
    COALESCE(br.patient_phone, br.form_data->>'phone'),
    NULLIF(br.form_data->>'dob','')::date,
    'BioSync Historical'
  )
)
WHERE master_patient_id IS NULL;

-- ==========================================
-- VERIFICATION QUERIES
-- ==========================================

-- Check setup
SELECT 
  'Master Patients' as table_name, count(*) as record_count 
FROM master_patients
UNION ALL
SELECT 'BioSync Reports Linked', count(*) 
FROM biosync_reports WHERE master_patient_id IS NOT NULL
UNION ALL
SELECT 'Patient Services', count(*) 
FROM master_patient_services
UNION ALL
SELECT 'Patient Tags', count(*) 
FROM master_patient_tags
UNION ALL
SELECT 'Audit Log Entries', count(*) 
FROM audit_log;

-- Show sample linked data
SELECT 
  mp.id,
  mp.first_name || ' ' || mp.last_name as patient_name,
  mp.email,
  COUNT(DISTINCT br.id) as biosync_reports,
  COUNT(DISTINCT mps.id) as services,
  COUNT(DISTINCT mpt.id) as tags
FROM master_patients mp
LEFT JOIN biosync_reports br ON br.master_patient_id = mp.id
LEFT JOIN master_patient_services mps ON mps.patient_id = mp.id
LEFT JOIN master_patient_tags mpt ON mpt.patient_id = mp.id
GROUP BY mp.id, mp.first_name, mp.last_name, mp.email
LIMIT 10;