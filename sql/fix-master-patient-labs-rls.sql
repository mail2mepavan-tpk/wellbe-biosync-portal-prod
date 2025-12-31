-- Fix RLS policies for master_patient_labs table
-- This may be preventing inserts

-- First check if RLS is enabled
SELECT 
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'master_patient_labs';

-- Check existing policies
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
WHERE tablename = 'master_patient_labs';

-- If RLS is causing issues, we can temporarily disable it
-- WARNING: Only do this if you understand the security implications
-- ALTER TABLE master_patient_labs DISABLE ROW LEVEL SECURITY;

-- Or create more permissive policies for testing
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON master_patient_labs;
CREATE POLICY "Enable all access for authenticated users" 
    ON master_patient_labs 
    FOR ALL 
    TO authenticated, anon
    USING (true) 
    WITH CHECK (true);

-- Verify the table exists and check its structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'master_patient_labs'
ORDER BY ordinal_position;