-- Fix appointments table to ensure patient names are properly stored
-- Run this in Supabase SQL Editor

-- 1. First check what columns exist in appointments table
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'appointments'
    AND table_schema = 'public'
    AND column_name IN ('patient_id', 'patient_name', 'first_name', 'last_name', 'phone', 'email', 'patient_phone', 'patient_email')
ORDER BY ordinal_position;

-- 2. Add patient_name column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'patient_name'
    ) THEN
        ALTER TABLE appointments ADD COLUMN patient_name VARCHAR(255);
        RAISE NOTICE 'Added patient_name column';
    END IF;
END $$;

-- 3. Update appointments with patient names from master_patients
UPDATE appointments a
SET patient_name = mp.patient_name
FROM master_patients mp
WHERE a.patient_id = mp.id
    AND (a.patient_name IS NULL OR a.patient_name = '')
    AND a.balance_due > 0;

-- Check how many were updated
SELECT 
    COUNT(*) as total_appointments_with_balance,
    COUNT(CASE WHEN patient_name IS NOT NULL AND patient_name != '' THEN 1 END) as has_patient_name,
    COUNT(CASE WHEN patient_name IS NULL OR patient_name = '' THEN 1 END) as missing_patient_name
FROM appointments
WHERE balance_due > 0;

-- 4. For appointments still missing names, try to build from first_name + last_name in master_patients
UPDATE appointments a
SET patient_name = TRIM(COALESCE(mp.first_name, '') || ' ' || COALESCE(mp.last_name, ''))
FROM master_patients mp
WHERE a.patient_id = mp.id
    AND (a.patient_name IS NULL OR a.patient_name = '')
    AND a.balance_due > 0
    AND (mp.first_name IS NOT NULL OR mp.last_name IS NOT NULL);

-- 5. Show sample of appointments with balances to verify
SELECT 
    a.id,
    a.patient_id,
    a.patient_name,
    a.balance_due,
    a.location,
    mp.patient_name as master_patient_name,
    mp.first_name,
    mp.last_name,
    mp.phone,
    mp.email
FROM appointments a
LEFT JOIN master_patients mp ON a.patient_id = mp.id
WHERE a.balance_due > 0
LIMIT 10;

-- 6. Create or replace a view that always shows current patient information
CREATE OR REPLACE VIEW appointments_with_patient_info AS
SELECT 
    a.*,
    COALESCE(
        a.patient_name, 
        mp.patient_name, 
        TRIM(COALESCE(mp.first_name, '') || ' ' || COALESCE(mp.last_name, ''))
    ) as display_patient_name,
    mp.phone as master_patient_phone,
    mp.email as master_patient_email,
    mp.preferred_location as master_patient_location
FROM appointments a
LEFT JOIN master_patients mp ON a.patient_id = mp.id;

-- Grant access to the view
GRANT SELECT ON appointments_with_patient_info TO anon;
GRANT SELECT ON appointments_with_patient_info TO authenticated;

-- Test the view
SELECT 
    id,
    patient_id,
    display_patient_name,
    balance_due,
    location,
    master_patient_phone,
    master_patient_email
FROM appointments_with_patient_info
WHERE balance_due > 0
LIMIT 5;