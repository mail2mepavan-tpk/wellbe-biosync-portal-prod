-- Total Transformation Production Hardening
-- This script:
-- 1. Sets up proper CASCADE foreign keys
-- 2. Removes all temporary anon policies
-- 3. Verifies final security configuration
-- Run this after testing is complete

-- ============================================
-- STEP 1: SET UP CASCADE FOREIGN KEYS
-- ============================================

-- Keep audit history but detach when a patient is removed
ALTER TABLE public.tt_audit_log
  ALTER COLUMN patient_id DROP NOT NULL;

ALTER TABLE public.tt_audit_log
  DROP CONSTRAINT IF EXISTS tt_audit_log_patient_id_fkey;
ALTER TABLE public.tt_audit_log
  ADD CONSTRAINT tt_audit_log_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.master_patients(id) ON DELETE SET NULL;

-- Cascade delete operational TT data
ALTER TABLE public.tt_intakes
  DROP CONSTRAINT IF EXISTS tt_intakes_patient_id_fkey;
ALTER TABLE public.tt_intakes
  ADD CONSTRAINT tt_intakes_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.master_patients(id) ON DELETE CASCADE;

ALTER TABLE public.tt_weekly_plans
  DROP CONSTRAINT IF EXISTS tt_weekly_plans_patient_id_fkey;
ALTER TABLE public.tt_weekly_plans
  ADD CONSTRAINT tt_weekly_plans_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.master_patients(id) ON DELETE CASCADE;

ALTER TABLE public.tt_weekly_followups
  DROP CONSTRAINT IF EXISTS tt_weekly_followups_patient_id_fkey;
ALTER TABLE public.tt_weekly_followups
  ADD CONSTRAINT tt_weekly_followups_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.master_patients(id) ON DELETE CASCADE;

-- Only if tt_followup_tokens table exists
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables 
               WHERE table_schema = 'public' 
               AND table_name = 'tt_followup_tokens') THEN
        ALTER TABLE public.tt_followup_tokens
          DROP CONSTRAINT IF EXISTS tt_followup_tokens_patient_id_fkey;
        ALTER TABLE public.tt_followup_tokens
          ADD CONSTRAINT tt_followup_tokens_patient_id_fkey
          FOREIGN KEY (patient_id) REFERENCES public.master_patients(id) ON DELETE CASCADE;
    END IF;
END $$;

-- ============================================
-- STEP 2: REMOVE ALL TEMPORARY ANON POLICIES
-- ============================================

-- Master patients
DROP POLICY IF EXISTS "TEMP: Anon can view master patients" ON master_patients;
DROP POLICY IF EXISTS "TEMP: Anon can update master patients" ON master_patients;
DROP POLICY IF EXISTS "TEMP: Anon can delete master patients" ON master_patients;

-- TT intakes
DROP POLICY IF EXISTS "TEMP: Anon can view TT intakes" ON tt_intakes;
DROP POLICY IF EXISTS "TEMP: Anon can delete TT intakes" ON tt_intakes;

-- TT plans
DROP POLICY IF EXISTS "TEMP: Anon can view TT plans" ON tt_weekly_plans;
DROP POLICY IF EXISTS "TEMP: Anon can delete TT plans" ON tt_weekly_plans;

-- TT followups
DROP POLICY IF EXISTS "TEMP: Anon can view TT followups" ON tt_weekly_followups;

-- TT audit log
DROP POLICY IF EXISTS "TEMP: Anon can view TT audit logs" ON tt_audit_log;
DROP POLICY IF EXISTS "TEMP: Anon can insert TT audit logs" ON tt_audit_log;
DROP POLICY IF EXISTS "TEMP: Anon can update TT audit logs" ON tt_audit_log;

-- ============================================
-- STEP 3: VERIFY REMAINING POLICIES
-- ============================================

-- Show all remaining policies for verification
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    CASE 
        WHEN qual IS NULL THEN 'No restriction'
        WHEN LENGTH(qual) > 50 THEN SUBSTRING(qual, 1, 47) || '...'
        ELSE qual
    END as qual_summary
FROM pg_policies 
WHERE tablename IN ('master_patients', 'tt_intakes', 'tt_weekly_plans', 'tt_weekly_followups', 'tt_audit_log')
  AND policyname NOT LIKE 'TEMP:%'
ORDER BY tablename, policyname;

-- ============================================
-- STEP 4: VERIFY FOREIGN KEY CONSTRAINTS
-- ============================================

SELECT
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
JOIN information_schema.referential_constraints AS rc
    ON rc.constraint_name = tc.constraint_name
    AND rc.constraint_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name IN ('tt_intakes', 'tt_weekly_plans', 'tt_weekly_followups', 'tt_audit_log')
    AND ccu.table_name = 'master_patients'
ORDER BY tc.table_name;