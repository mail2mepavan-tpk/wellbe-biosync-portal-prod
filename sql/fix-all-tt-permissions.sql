-- Comprehensive fix for all TT and master patient permissions
-- Run this entire script in Supabase SQL Editor

-- ============================================
-- MASTER PATIENTS TABLE
-- ============================================

-- First check if policies exist and drop them
DROP POLICY IF EXISTS "TEMP: Anon can view master patients" ON master_patients;
DROP POLICY IF EXISTS "TEMP: Anon can delete master patients" ON master_patients;
DROP POLICY IF EXISTS "TEMP: Anon can update master patients" ON master_patients;

-- Enable RLS if not already enabled
ALTER TABLE master_patients ENABLE ROW LEVEL SECURITY;

-- Allow anon to view master patients
CREATE POLICY "TEMP: Anon can view master patients" ON master_patients
    FOR SELECT
    TO anon
    USING (true);

-- Allow anon to delete master patients
CREATE POLICY "TEMP: Anon can delete master patients" ON master_patients
    FOR DELETE
    TO anon
    USING (true);

-- Allow anon to update master patients
CREATE POLICY "TEMP: Anon can update master patients" ON master_patients
    FOR UPDATE
    TO anon
    USING (true)
    WITH CHECK (true);

-- ============================================
-- TT INTAKES TABLE
-- ============================================

-- Ensure all TEMP policies exist
DROP POLICY IF EXISTS "TEMP: Anon can view TT intakes" ON tt_intakes;
DROP POLICY IF EXISTS "TEMP: Anon can delete TT intakes" ON tt_intakes;

CREATE POLICY "TEMP: Anon can view TT intakes" ON tt_intakes
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "TEMP: Anon can delete TT intakes" ON tt_intakes
    FOR DELETE
    TO anon
    USING (true);

-- ============================================
-- TT WEEKLY PLANS TABLE
-- ============================================

DROP POLICY IF EXISTS "TEMP: Anon can view TT plans" ON tt_weekly_plans;
DROP POLICY IF EXISTS "TEMP: Anon can delete TT plans" ON tt_weekly_plans;

CREATE POLICY "TEMP: Anon can view TT plans" ON tt_weekly_plans
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "TEMP: Anon can delete TT plans" ON tt_weekly_plans
    FOR DELETE
    TO anon
    USING (true);

-- ============================================
-- TT AUDIT LOG TABLE
-- ============================================

DROP POLICY IF EXISTS "TEMP: Anon can view TT audit logs" ON tt_audit_log;
DROP POLICY IF EXISTS "TEMP: Anon can insert TT audit logs" ON tt_audit_log;

CREATE POLICY "TEMP: Anon can view TT audit logs" ON tt_audit_log
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "TEMP: Anon can insert TT audit logs" ON tt_audit_log
    FOR INSERT
    TO anon
    WITH CHECK (true);

-- ============================================
-- VERIFY POLICIES
-- ============================================

-- This query will show all policies on these tables
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename IN ('master_patients', 'tt_intakes', 'tt_weekly_plans', 'tt_audit_log')
ORDER BY tablename, policyname;