-- Fix patient forms deletion issues
-- Run this in Supabase SQL Editor

-- 1. Check if RLS is enabled on patient_forms table
SELECT 
    schemaname,
    tablename,
    rowsecurity 
FROM pg_tables 
WHERE tablename = 'patient_forms';

-- 2. Check existing RLS policies
SELECT 
    polname as policy_name,
    polcmd as command,
    polroles::regrole[] as roles,
    qual as using_expression,
    with_check as with_check_expression
FROM pg_policies 
WHERE tablename = 'patient_forms';

-- 3. If RLS is enabled but no delete policy exists, add one
-- This allows authenticated users to delete forms
CREATE POLICY "Allow authenticated users to delete forms" 
ON patient_forms 
FOR DELETE 
USING (true);

-- 4. Alternative: If you want to disable RLS entirely (less secure but simpler)
-- ALTER TABLE patient_forms DISABLE ROW LEVEL SECURITY;

-- 5. Grant delete permission to authenticated and anon roles
GRANT DELETE ON patient_forms TO authenticated;
GRANT DELETE ON patient_forms TO anon;

-- 6. Test query - count forms (should return a number)
SELECT COUNT(*) FROM patient_forms;

-- 7. If you run #3, verify the policy was created
SELECT * FROM pg_policies WHERE tablename = 'patient_forms' AND polcmd = 'd';