-- Check current RLS policies on biosync_reports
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
WHERE tablename = 'biosync_reports'
ORDER BY policyname;

-- Check if RLS is enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables
WHERE tablename = 'biosync_reports';

-- Check column default values (especially for 'archived')
SELECT 
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'biosync_reports'
ORDER BY ordinal_position;

-- Create policy to allow public read of non-archived reports (if missing)
-- Uncomment and run if needed:
/*
CREATE POLICY "allow_public_read_reports" ON biosync_reports
FOR SELECT
TO anon, authenticated
USING (archived = false);
*/

-- Check for recent reports
SELECT 
    id,
    submission_id,
    patient_name,
    patient_email,
    created_at,
    archived,
    report_status,
    location
FROM biosync_reports
ORDER BY created_at DESC
LIMIT 10;