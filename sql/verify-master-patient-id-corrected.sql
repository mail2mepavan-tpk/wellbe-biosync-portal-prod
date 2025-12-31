-- Corrected queries for verifying master_patient_id implementation
-- This handles the actual column names in patient_checkins table

-- 1. Check if patient_id_mappings table exists
SELECT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'patient_id_mappings'
) AS mapping_table_exists;

-- 2. Check if master_patient_id columns exist in all tables
SELECT 
    table_name,
    EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = t.table_name 
        AND column_name = 'master_patient_id'
    ) AS has_master_patient_id
FROM (
    VALUES 
        ('appointments'),
        ('patient_checkins'),  -- Note: using underscore version
        ('biosync_reports'),
        ('billing_inquiries')
) AS t(table_name);

-- 3. Count records with master_patient_id populated
-- For appointments
SELECT 
    'appointments' as table_name,
    COUNT(*) as total_records,
    COUNT(master_patient_id) as with_master_id,
    ROUND(100.0 * COUNT(master_patient_id) / NULLIF(COUNT(*), 0), 2) as percentage_populated
FROM appointments;

-- For patient_checkins (check actual column structure first)
-- This will show the actual columns in the table
SELECT 
    column_name,
    data_type
FROM information_schema.columns
WHERE table_schema = 'public' 
AND table_name = 'patient_checkins'
ORDER BY ordinal_position;

-- 4. Sample recent check-ins (using actual columns)
-- Since we don't know the exact column names, let's see all columns
SELECT *
FROM patient_checkins
WHERE date_in = CURRENT_DATE
LIMIT 5;

-- 5. If the table has different column names, here's a generic query
-- that shows the structure and recent data
SELECT 
    'patient_checkins' as table_info,
    to_jsonb(patient_checkins.*) as record_data
FROM patient_checkins
ORDER BY date_in DESC, time_in DESC
LIMIT 3;

-- 6. Test the helper function
-- This should work regardless of the patient_checkins table structure
SELECT 
    'Helper Function Test' as test,
    get_master_patient_id('sjc543@gmail.com', 'email') as email_test,
    get_master_patient_id('2487222005', 'phone') as phone_test;

-- 7. Check if any new check-ins today have master_patient_id
-- Generic query that will work with any column structure
SELECT 
    COUNT(*) FILTER (WHERE master_patient_id IS NOT NULL) as checkins_with_master_id,
    COUNT(*) as total_checkins_today
FROM patient_checkins
WHERE date_in = CURRENT_DATE;