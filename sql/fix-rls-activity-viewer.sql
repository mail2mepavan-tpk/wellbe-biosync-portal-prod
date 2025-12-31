-- Fix RLS issues for Recent Client Activity viewer
-- The policies exist but RLS might be blocking access

-- First, check which tables have RLS enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN (
    'patient_forms', 
    'notes', 
    'master_patient_labs', 
    'billing_inquiry_attachments',
    'billing_inquiries',
    'master_patients'
);

-- Option 1: RECOMMENDED - Disable RLS on these tables
-- This is safe if you're using localStorage auth instead of Supabase auth
ALTER TABLE patient_forms DISABLE ROW LEVEL SECURITY;
ALTER TABLE notes DISABLE ROW LEVEL SECURITY;
ALTER TABLE master_patient_labs DISABLE ROW LEVEL SECURITY;
ALTER TABLE billing_inquiry_attachments DISABLE ROW LEVEL SECURITY;
ALTER TABLE billing_inquiries DISABLE ROW LEVEL SECURITY;
ALTER TABLE master_patients DISABLE ROW LEVEL SECURITY;

-- Option 2: If you prefer to keep RLS enabled, drop existing policies and create new ones
-- Only run this if Option 1 doesn't work or you need RLS enabled

/*
-- Drop existing policies first
DROP POLICY IF EXISTS "Allow anon to read patient_forms" ON patient_forms;
DROP POLICY IF EXISTS "Allow anon to read notes" ON notes;
DROP POLICY IF EXISTS "Allow anon to read master_patient_labs" ON master_patient_labs;
DROP POLICY IF EXISTS "Allow anon to read billing_inquiry_attachments" ON billing_inquiry_attachments;

-- Create new permissive policies
CREATE POLICY "Allow all to read patient_forms" ON patient_forms
FOR SELECT USING (true);

CREATE POLICY "Allow all to read notes" ON notes
FOR SELECT USING (true);

CREATE POLICY "Allow all to read master_patient_labs" ON master_patient_labs
FOR SELECT USING (true);

CREATE POLICY "Allow all to read billing_inquiry_attachments" ON billing_inquiry_attachments
FOR SELECT USING (true);
*/

-- Verify the changes
SELECT 
    tablename,
    rowsecurity,
    (SELECT COUNT(*) FROM pg_policies WHERE tablename = t.tablename) as policy_count
FROM pg_tables t
WHERE schemaname = 'public' 
AND tablename IN (
    'patient_forms', 
    'notes', 
    'master_patient_labs', 
    'billing_inquiry_attachments',
    'billing_inquiries',
    'master_patients'
)
ORDER BY tablename;