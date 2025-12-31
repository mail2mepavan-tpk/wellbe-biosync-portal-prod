-- Fix billing inquiries anon access
-- This script adds policies to allow anon users to access billing_inquiries and master_patients tables
-- This is needed because the Be Well app uses its own authentication, not Supabase auth

BEGIN;

-- ==========================================
-- Fix master_patients table access for anon
-- ==========================================

-- Drop existing restrictive policies if they exist
DROP POLICY IF EXISTS "temp_auth_only_select" ON public.master_patients;
DROP POLICY IF EXISTS "temp_auth_only_insert" ON public.master_patients;
DROP POLICY IF EXISTS "temp_auth_only_update" ON public.master_patients;
DROP POLICY IF EXISTS "temp_auth_only_delete" ON public.master_patients;

-- Add anon read access to master_patients
DROP POLICY IF EXISTS "Anon can view patients" ON public.master_patients;
CREATE POLICY "Anon can view patients" ON public.master_patients
    FOR SELECT
    TO anon
    USING (true);

-- Add anon insert access to master_patients (for creating new patients)
DROP POLICY IF EXISTS "Anon can create patients" ON public.master_patients;
CREATE POLICY "Anon can create patients" ON public.master_patients
    FOR INSERT
    TO anon
    WITH CHECK (true);

-- Add anon update access to master_patients
DROP POLICY IF EXISTS "Anon can update patients" ON public.master_patients;
CREATE POLICY "Anon can update patients" ON public.master_patients
    FOR UPDATE
    TO anon
    USING (true)
    WITH CHECK (true);

-- ==========================================
-- Fix billing_inquiries table access for anon
-- ==========================================

-- Add anon policies for billing_inquiries
DROP POLICY IF EXISTS "Anon can view billing inquiries" ON public.billing_inquiries;
CREATE POLICY "Anon can view billing inquiries" ON public.billing_inquiries
    FOR SELECT
    TO anon
    USING (true);

DROP POLICY IF EXISTS "Anon can create billing inquiries" ON public.billing_inquiries;
CREATE POLICY "Anon can create billing inquiries" ON public.billing_inquiries
    FOR INSERT
    TO anon
    WITH CHECK (true);

DROP POLICY IF EXISTS "Anon can update billing inquiries" ON public.billing_inquiries;
CREATE POLICY "Anon can update billing inquiries" ON public.billing_inquiries
    FOR UPDATE
    TO anon
    USING (true)
    WITH CHECK (true);

-- ==========================================
-- Fix billing_inquiry_attachments table if it exists
-- ==========================================

-- Check if table exists and add policies
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' 
               AND table_name = 'billing_inquiry_attachments') THEN
        
        -- Enable RLS if not already enabled
        ALTER TABLE billing_inquiry_attachments ENABLE ROW LEVEL SECURITY;
        
        -- Drop existing policies if any
        DROP POLICY IF EXISTS "Anon can view attachments" ON public.billing_inquiry_attachments;
        DROP POLICY IF EXISTS "Anon can create attachments" ON public.billing_inquiry_attachments;
        DROP POLICY IF EXISTS "Anon can delete attachments" ON public.billing_inquiry_attachments;
        
        -- Add anon policies
        CREATE POLICY "Anon can view attachments" ON public.billing_inquiry_attachments
            FOR SELECT TO anon USING (true);
            
        CREATE POLICY "Anon can create attachments" ON public.billing_inquiry_attachments
            FOR INSERT TO anon WITH CHECK (true);
            
        CREATE POLICY "Anon can delete attachments" ON public.billing_inquiry_attachments
            FOR DELETE TO anon USING (true);
            
        -- Grant permissions
        GRANT ALL ON billing_inquiry_attachments TO anon;
    END IF;
END $$;

-- ==========================================
-- Ensure proper grants are in place
-- ==========================================

-- Grant full access to anon for these tables
GRANT ALL ON master_patients TO anon;
GRANT ALL ON billing_inquiries TO anon;

-- If sequences exist, grant usage
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.sequences 
               WHERE sequence_schema = 'public' 
               AND sequence_name = 'master_patients_id_seq') THEN
        GRANT USAGE ON SEQUENCE master_patients_id_seq TO anon;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.sequences 
               WHERE sequence_schema = 'public' 
               AND sequence_name = 'billing_inquiries_id_seq') THEN
        GRANT USAGE ON SEQUENCE billing_inquiries_id_seq TO anon;
    END IF;
END $$;

COMMIT;

-- ==========================================
-- Verification queries
-- ==========================================
-- Run these after applying the script to verify access:

/*
-- Check RLS status
SELECT 
    schemaname,
    tablename,
    CASE WHEN c.relrowsecurity THEN 'ENABLED' ELSE 'DISABLED' END as rls_status
FROM pg_tables t
JOIN pg_class c ON c.relname = t.tablename
JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = t.schemaname
WHERE schemaname = 'public'
AND tablename IN ('master_patients', 'billing_inquiries', 'billing_inquiry_attachments')
ORDER BY tablename;

-- Check policies for anon role
SELECT 
    schemaname,
    tablename,
    policyname,
    roles,
    cmd
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('master_patients', 'billing_inquiries', 'billing_inquiry_attachments')
AND 'anon' = ANY(roles)
ORDER BY tablename, cmd;

-- Check grants
SELECT 
    grantee,
    table_schema,
    table_name,
    string_agg(privilege_type, ', ') as privileges
FROM information_schema.table_privileges
WHERE table_schema = 'public'
AND table_name IN ('master_patients', 'billing_inquiries', 'billing_inquiry_attachments')
AND grantee = 'anon'
GROUP BY grantee, table_schema, table_name
ORDER BY table_name;
*/