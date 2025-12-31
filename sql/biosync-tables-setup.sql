-- BioSync Tables Setup Script
-- Run this in Supabase SQL Editor to create all necessary tables
-- Last Updated: August 7, 2025

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- BIOSYNC REPORTS TABLE (Form Submissions)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.biosync_reports (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    patient_name TEXT,
    patient_email TEXT,
    patient_phone TEXT,
    form_data JSONB NOT NULL,
    submission_source TEXT DEFAULT 'website',
    report_html TEXT,
    report_status TEXT DEFAULT 'pending',
    report_generated_at TIMESTAMPTZ,
    report_error TEXT,
    viewed_at TIMESTAMPTZ,
    viewed_by TEXT,
    archived BOOLEAN DEFAULT false,
    location TEXT,
    program_type TEXT
);

-- Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_biosync_reports_email ON public.biosync_reports(patient_email);
CREATE INDEX IF NOT EXISTS idx_biosync_reports_status ON public.biosync_reports(report_status);
CREATE INDEX IF NOT EXISTS idx_biosync_reports_created ON public.biosync_reports(created_at DESC);

-- ==========================================
-- BIOSYNC PATIENTS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.biosync_patients (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT UNIQUE NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    date_of_birth DATE,
    gender TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    status TEXT DEFAULT 'active',
    referred_by TEXT,
    motivation_level INTEGER CHECK (motivation_level >= 1 AND motivation_level <= 10),
    preferred_format TEXT,
    primary_goals TEXT[],
    medical_conditions TEXT[],
    medications TEXT[],
    allergies TEXT[],
    consent_date TIMESTAMPTZ,
    privacy_accepted BOOLEAN DEFAULT false,
    marketing_consent BOOLEAN DEFAULT false
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_biosync_patients_email ON public.biosync_patients(email);
CREATE INDEX IF NOT EXISTS idx_biosync_patients_phone ON public.biosync_patients(phone);
CREATE INDEX IF NOT EXISTS idx_biosync_patients_patient_id ON public.biosync_patients(patient_id);

-- ==========================================
-- BIOSYNC BLOOD WORK TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.biosync_blood_work (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    test_date DATE NOT NULL,
    lab_name TEXT,
    ordering_provider TEXT,
    results JSONB NOT NULL,
    file_url TEXT,
    file_name TEXT,
    ai_analysis TEXT,
    provider_notes TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    uploaded_by TEXT,
    reviewed_at TIMESTAMPTZ,
    reviewed_by TEXT
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_biosync_blood_work_patient_id ON public.biosync_blood_work(patient_id);
CREATE INDEX IF NOT EXISTS idx_biosync_blood_work_test_date ON public.biosync_blood_work(test_date DESC);

-- ==========================================
-- BIOSYNC TREATMENT PLANS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.biosync_treatment_plans (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    plan_name TEXT NOT NULL,
    plan_type TEXT,
    start_date DATE,
    end_date DATE,
    plan_details JSONB NOT NULL,
    previous_plan_id UUID,
    update_reason TEXT,
    key_changes TEXT[],
    status TEXT DEFAULT 'draft',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by TEXT
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_biosync_treatment_plans_patient_id ON public.biosync_treatment_plans(patient_id);
CREATE INDEX IF NOT EXISTS idx_biosync_treatment_plans_status ON public.biosync_treatment_plans(status);

-- ==========================================
-- BIOSYNC ACTIVITY LOG TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.biosync_activity_log (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT,
    action TEXT NOT NULL,
    details JSONB,
    performed_by TEXT,
    performed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_biosync_activity_log_patient_id ON public.biosync_activity_log(patient_id);
CREATE INDEX IF NOT EXISTS idx_biosync_activity_log_performed_at ON public.biosync_activity_log(performed_at DESC);

-- ==========================================
-- ROW LEVEL SECURITY
-- ==========================================
-- Enable RLS on all tables
ALTER TABLE public.biosync_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_blood_work ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_treatment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_activity_log ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- BASIC RLS POLICIES
-- ==========================================
-- Allow all authenticated users to view BioSync data
CREATE POLICY "Allow authenticated users to view biosync_reports" ON public.biosync_reports
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated users to insert biosync_reports" ON public.biosync_reports
    FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update biosync_reports" ON public.biosync_reports
    FOR UPDATE TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated users to delete biosync_reports" ON public.biosync_reports
    FOR DELETE TO authenticated
    USING (true);

-- Similar policies for other tables
CREATE POLICY "Allow authenticated users to view biosync_patients" ON public.biosync_patients
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated users to insert biosync_patients" ON public.biosync_patients
    FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update biosync_patients" ON public.biosync_patients
    FOR UPDATE TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated users to view biosync_blood_work" ON public.biosync_blood_work
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated users to insert biosync_blood_work" ON public.biosync_blood_work
    FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update biosync_blood_work" ON public.biosync_blood_work
    FOR UPDATE TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated users to view biosync_treatment_plans" ON public.biosync_treatment_plans
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated users to insert biosync_treatment_plans" ON public.biosync_treatment_plans
    FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update biosync_treatment_plans" ON public.biosync_treatment_plans
    FOR UPDATE TO authenticated
    USING (true);

CREATE POLICY "Allow authenticated users to insert biosync_activity_log" ON public.biosync_activity_log
    FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "Allow authenticated users to view biosync_activity_log" ON public.biosync_activity_log
    FOR SELECT TO authenticated
    USING (true);

-- ==========================================
-- ALLOW ANON ACCESS FOR NETLIFY FUNCTIONS
-- ==========================================
-- Since Netlify functions use service key, we also need anon policies
CREATE POLICY "Allow anon to view biosync_reports" ON public.biosync_reports
    FOR SELECT TO anon
    USING (true);

CREATE POLICY "Allow anon to insert biosync_reports" ON public.biosync_reports
    FOR INSERT TO anon
    WITH CHECK (true);

CREATE POLICY "Allow anon to update biosync_reports" ON public.biosync_reports
    FOR UPDATE TO anon
    USING (true);

CREATE POLICY "Allow anon to delete biosync_reports" ON public.biosync_reports
    FOR DELETE TO anon
    USING (true);

-- Similar for other tables
CREATE POLICY "Allow anon to view biosync_patients" ON public.biosync_patients
    FOR SELECT TO anon
    USING (true);

CREATE POLICY "Allow anon to insert biosync_patients" ON public.biosync_patients
    FOR INSERT TO anon
    WITH CHECK (true);

CREATE POLICY "Allow anon to update biosync_patients" ON public.biosync_patients
    FOR UPDATE TO anon
    USING (true);

CREATE POLICY "Allow anon to view biosync_blood_work" ON public.biosync_blood_work
    FOR SELECT TO anon
    USING (true);

CREATE POLICY "Allow anon to insert biosync_blood_work" ON public.biosync_blood_work
    FOR INSERT TO anon
    WITH CHECK (true);

CREATE POLICY "Allow anon to view biosync_treatment_plans" ON public.biosync_treatment_plans
    FOR SELECT TO anon
    USING (true);

CREATE POLICY "Allow anon to insert biosync_treatment_plans" ON public.biosync_treatment_plans
    FOR INSERT TO anon
    WITH CHECK (true);

CREATE POLICY "Allow anon to insert biosync_activity_log" ON public.biosync_activity_log
    FOR INSERT TO anon
    WITH CHECK (true);

CREATE POLICY "Allow anon to view biosync_activity_log" ON public.biosync_activity_log
    FOR SELECT TO anon
    USING (true);

-- ==========================================
-- TEST DATA - Comment out if not needed
-- ==========================================
-- You can uncomment this to create a test entry
/*
INSERT INTO public.biosync_reports (
    patient_name,
    patient_email,
    patient_phone,
    form_data,
    report_status,
    location
) VALUES (
    'Test Patient',
    'test@example.com',
    '555-0123',
    '{"test": true}'::jsonb,
    'generated',
    'Birmingham'
);
*/

-- ==========================================
-- VERIFICATION QUERIES
-- ==========================================
-- Run these to verify tables were created:
/*
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'biosync_%'
ORDER BY table_name;

-- Check row counts:
SELECT 
    'biosync_reports' as table_name, COUNT(*) as row_count FROM biosync_reports
UNION ALL
SELECT 
    'biosync_patients' as table_name, COUNT(*) as row_count FROM biosync_patients
UNION ALL
SELECT 
    'biosync_blood_work' as table_name, COUNT(*) as row_count FROM biosync_blood_work
UNION ALL
SELECT 
    'biosync_treatment_plans' as table_name, COUNT(*) as row_count FROM biosync_treatment_plans
UNION ALL
SELECT 
    'biosync_activity_log' as table_name, COUNT(*) as row_count FROM biosync_activity_log;
*/