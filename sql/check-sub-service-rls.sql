-- Check if RLS is affecting sub_service updates
-- Run this in Supabase SQL Editor

-- 1. Check if RLS is enabled on the table
SELECT 
    schemaname, 
    tablename, 
    rowsecurity 
FROM pg_tables 
WHERE tablename = 'patient_check_ins';

-- 2. Check existing RLS policies
SELECT 
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'patient_check_ins';

-- 3. Test if we can update sub_service directly
-- First, find a recent check-in
SELECT id, patient_name, service_type, sub_service, notes
FROM patient_check_ins
WHERE business_date = CURRENT_DATE
LIMIT 5;

-- 4. Try a direct update (replace the ID with one from above)
-- UPDATE patient_check_ins 
-- SET sub_service = 'TEST-SERVICE'
-- WHERE id = 'YOUR-ID-HERE';

-- 5. Check column permissions
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'patient_check_ins'
AND column_name = 'sub_service';

-- 6. Disable RLS temporarily if needed (CAREFUL - this affects security)
-- ALTER TABLE patient_check_ins DISABLE ROW LEVEL SECURITY;