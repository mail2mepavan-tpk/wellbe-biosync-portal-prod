-- ==========================================
-- 01_ENABLE_RLS_IMMEDIATE.sql
-- Enable Row Level Security with temporary policies
-- This prevents data exposure while implementing proper policies
-- ==========================================

-- Safety check: This script is safe to run multiple times
BEGIN;

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- STEP 1: Enable RLS on ALL tables
-- ==========================================

-- Master Patient tables
ALTER TABLE IF EXISTS public.master_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.master_patient_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.master_patient_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.master_patient_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.master_patient_communications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.master_patient_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.master_patient_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.master_patient_tt_progress ENABLE ROW LEVEL SECURITY;

-- BioSync tables
ALTER TABLE IF EXISTS public.biosync_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.biosync_uploads ENABLE ROW LEVEL SECURITY;

-- Staff and authentication tables
ALTER TABLE IF EXISTS public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.staff_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.staff_permissions ENABLE ROW LEVEL SECURITY;

-- Audit and system tables
ALTER TABLE IF EXISTS public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Patient check-in tables
ALTER TABLE IF EXISTS public.patient_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.improvement_analytics ENABLE ROW LEVEL SECURITY;

-- Notes and communications
ALTER TABLE IF EXISTS public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.blocked_list ENABLE ROW LEVEL SECURITY;

-- Storage
ALTER TABLE IF EXISTS storage.objects ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- STEP 2: Create temporary restrictive policies
-- These block ALL anon access immediately
-- ==========================================

-- Drop any existing anon policies (safe to run multiple times)
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT schemaname, tablename, policyname 
        FROM pg_policies 
        WHERE policyname LIKE '%anon%' 
        OR policyname LIKE '%anonymous%'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
                      r.policyname, r.schemaname, r.tablename);
    END LOOP;
END $$;

-- Create temporary "authenticated only" policies for critical tables
-- These will be replaced by proper role-based policies in script 03

-- Master patients - temporary restrictive policy
DROP POLICY IF EXISTS temp_auth_only_select ON public.master_patients;
CREATE POLICY temp_auth_only_select ON public.master_patients
    FOR SELECT TO authenticated
    USING (true);

DROP POLICY IF EXISTS temp_auth_only_insert ON public.master_patients;
CREATE POLICY temp_auth_only_insert ON public.master_patients
    FOR INSERT TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS temp_auth_only_update ON public.master_patients;
CREATE POLICY temp_auth_only_update ON public.master_patients
    FOR UPDATE TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS temp_auth_only_delete ON public.master_patients;
CREATE POLICY temp_auth_only_delete ON public.master_patients
    FOR DELETE TO authenticated
    USING (false); -- No deletes temporarily

-- Apply same pattern to other critical tables
DO $$
DECLARE
    tbl TEXT;
    tables TEXT[] := ARRAY[
        'master_patient_notes',
        'master_patient_services',
        'master_patient_uploads',
        'master_patient_communications',
        'master_patient_tags',
        'master_patient_payments',
        'biosync_reports',
        'staff',
        'patient_checkins',
        'notes'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables
    LOOP
        -- Skip if table doesn't exist
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = tbl
        ) THEN
            CONTINUE;
        END IF;
        
        -- Drop existing temp policies
        EXECUTE format('DROP POLICY IF EXISTS temp_auth_only_select ON public.%I', tbl);
        EXECUTE format('DROP POLICY IF EXISTS temp_auth_only_insert ON public.%I', tbl);
        EXECUTE format('DROP POLICY IF EXISTS temp_auth_only_update ON public.%I', tbl);
        EXECUTE format('DROP POLICY IF EXISTS temp_auth_only_delete ON public.%I', tbl);
        
        -- Create restrictive policies
        EXECUTE format('CREATE POLICY temp_auth_only_select ON public.%I FOR SELECT TO authenticated USING (true)', tbl);
        EXECUTE format('CREATE POLICY temp_auth_only_insert ON public.%I FOR INSERT TO authenticated WITH CHECK (true)', tbl);
        EXECUTE format('CREATE POLICY temp_auth_only_update ON public.%I FOR UPDATE TO authenticated USING (true) WITH CHECK (true)', tbl);
        EXECUTE format('CREATE POLICY temp_auth_only_delete ON public.%I FOR DELETE TO authenticated USING (false)', tbl); -- No deletes
    END LOOP;
END $$;

-- ==========================================
-- STEP 3: Log this security change
-- ==========================================

INSERT INTO public.audit_log (
    actor,
    action,
    table_name,
    row_pk,
    after_data,
    at
) VALUES (
    'Security Migration',
    'ENABLE_RLS',
    'system',
    'all_tables',
    jsonb_build_object(
        'script', '01_ENABLE_RLS_IMMEDIATE.sql',
        'timestamp', now(),
        'description', 'Enabled RLS with temporary restrictive policies'
    ),
    now()
);

-- ==========================================
-- STEP 4: Verify RLS is enabled
-- ==========================================

DO $$
DECLARE
    r RECORD;
    missing_rls TEXT := '';
BEGIN
    FOR r IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname IN ('public', 'storage')
        AND tablename IN (
            'master_patients', 'master_patient_notes', 'master_patient_services',
            'master_patient_uploads', 'master_patient_communications', 'master_patient_tags',
            'master_patient_payments', 'biosync_reports', 'staff', 'patient_checkins',
            'notes', 'audit_log', 'objects'
        )
        AND NOT EXISTS (
            SELECT 1 FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = r.schemaname
            AND c.relname = r.tablename
            AND c.relrowsecurity = true
        )
    LOOP
        missing_rls := missing_rls || r.schemaname || '.' || r.tablename || ', ';
    END LOOP;
    
    IF missing_rls != '' THEN
        RAISE EXCEPTION 'RLS not enabled on: %', rtrim(missing_rls, ', ');
    END IF;
END $$;

COMMIT;

-- ==========================================
-- POST-DEPLOYMENT VERIFICATION
-- ==========================================
-- Run this query to verify RLS is enabled:
/*
SELECT 
    schemaname,
    tablename,
    CASE WHEN c.relrowsecurity THEN 'ENABLED' ELSE 'DISABLED' END as rls_status
FROM pg_tables t
JOIN pg_class c ON c.relname = t.tablename
JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = t.schemaname
WHERE schemaname IN ('public', 'storage')
AND tablename IN (
    'master_patients', 'master_patient_notes', 'master_patient_services',
    'master_patient_uploads', 'master_patient_communications', 'master_patient_tags',
    'master_patient_payments', 'biosync_reports', 'staff', 'patient_checkins',
    'notes', 'audit_log', 'objects'
)
ORDER BY schemaname, tablename;
*/

-- Check for any remaining anon policies:
/*
SELECT schemaname, tablename, policyname, roles, cmd, qual
FROM pg_policies
WHERE 'anon' = ANY(roles)
OR policyname LIKE '%anon%';
*/