-- Fix TT Intakes visibility and versioning issues
-- Run this to ensure intakes are properly linked and visible

-- 1. First, check if there are any intakes
SELECT COUNT(*) as total_intakes FROM tt_intakes;

-- 2. Check specific patients
SELECT 
    mp.id,
    mp.first_name,
    mp.last_name,
    mp.tt_enrollment_status,
    COUNT(ti.id) as intake_count
FROM master_patients mp
LEFT JOIN tt_intakes ti ON ti.patient_id = mp.id
WHERE mp.tt_enrollment_status IS NOT NULL
GROUP BY mp.id, mp.first_name, mp.last_name, mp.tt_enrollment_status;

-- 3. Fix versioning for existing intakes (if they don't have version info)
UPDATE tt_intakes 
SET 
    version_number = COALESCE(version_number, 1),
    is_current_version = COALESCE(is_current_version, true)
WHERE version_number IS NULL OR is_current_version IS NULL;

-- 4. Check RLS policies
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
WHERE tablename = 'tt_intakes';

-- 5. If no RLS policies exist, create them
-- Enable RLS
ALTER TABLE tt_intakes ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Enable read access for all users" ON tt_intakes;
DROP POLICY IF EXISTS "Enable insert for all users" ON tt_intakes;
DROP POLICY IF EXISTS "Enable update for all users" ON tt_intakes;

-- Create new policies
CREATE POLICY "Enable read access for all users" ON tt_intakes
    FOR SELECT USING (true);

CREATE POLICY "Enable insert for all users" ON tt_intakes
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update for all users" ON tt_intakes
    FOR UPDATE USING (true);

-- 6. Grant permissions
GRANT ALL ON tt_intakes TO anon;
GRANT ALL ON tt_intakes TO authenticated;
GRANT ALL ON tt_intakes TO service_role;

-- 7. Check the foreign key constraint name
SELECT
    tc.constraint_name, 
    tc.table_schema, 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_schema AS foreign_table_schema,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND tc.table_name = 'tt_intakes';

-- 8. Create a simple view to test if data is accessible
CREATE OR REPLACE VIEW tt_patient_intakes AS
SELECT 
    mp.id as patient_id,
    mp.first_name,
    mp.last_name,
    mp.tt_enrollment_status,
    ti.id as intake_id,
    ti.form_data,
    ti.version_number,
    ti.is_current_version,
    ti.created_at as intake_created_at
FROM master_patients mp
LEFT JOIN tt_intakes ti ON ti.patient_id = mp.id
WHERE mp.tt_enrollment_status IS NOT NULL;

-- Grant access to the view
GRANT SELECT ON tt_patient_intakes TO anon;
GRANT SELECT ON tt_patient_intakes TO authenticated;

-- 9. Test the view
SELECT * FROM tt_patient_intakes;