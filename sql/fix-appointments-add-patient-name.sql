-- Fix appointments table by adding patient_name column and populating it
-- Run this in Supabase SQL Editor

-- 1. First check what columns exist in appointments
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'appointments' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Add patient_name column if it doesn't exist
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS patient_name VARCHAR(255);

-- 3. Now let's see what we have to work with
SELECT 
    a.id,
    a.patient_id,
    a.patient_name,
    a.balance_due,
    mp.patient_name as mp_patient_name,
    mp.first_name,
    mp.last_name,
    COALESCE(mp.patient_name, CONCAT(mp.first_name, ' ', mp.last_name)) as full_name
FROM appointments a
LEFT JOIN master_patients mp ON a.patient_id = mp.id
WHERE a.balance_due > 0
LIMIT 10;

-- 4. Update appointments with patient names from master_patients
UPDATE appointments a
SET patient_name = COALESCE(
    mp.patient_name,
    TRIM(CONCAT(COALESCE(mp.first_name, ''), ' ', COALESCE(mp.last_name, ''))),
    'Unknown Patient'
)
FROM master_patients mp
WHERE a.patient_id = mp.id
  AND a.balance_due > 0;

-- 5. For appointments without a patient_id, see if we can match by other fields
-- (This step is optional - only if needed)

-- 6. Check the results
SELECT 
    COUNT(*) as total_appointments_with_balance,
    COUNT(CASE WHEN patient_name IS NOT NULL AND patient_name != '' AND patient_name != 'Unknown Patient' THEN 1 END) as has_patient_name,
    COUNT(CASE WHEN patient_name IS NULL OR patient_name = '' OR patient_name = 'Unknown Patient' THEN 1 END) as missing_patient_name
FROM appointments
WHERE balance_due > 0;

-- 7. Show the updated appointments
SELECT 
    id,
    patient_id,
    patient_name,
    balance_due,
    location,
    updated_at
FROM appointments
WHERE balance_due > 0
ORDER BY updated_at DESC
LIMIT 10;