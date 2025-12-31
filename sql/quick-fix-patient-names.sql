-- Quick fix to update patient names in appointments table
-- Run this in Supabase SQL Editor to fix "Unknown Patient" issue

-- 1. First, let's see what we're working with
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

-- 2. Update appointments with patient names from master_patients
UPDATE appointments a
SET patient_name = COALESCE(
    mp.patient_name,
    TRIM(CONCAT(COALESCE(mp.first_name, ''), ' ', COALESCE(mp.last_name, ''))),
    a.patient_name
)
FROM master_patients mp
WHERE a.patient_id = mp.id
  AND a.balance_due > 0
  AND (a.patient_name IS NULL OR a.patient_name = '' OR a.patient_name = 'Unknown Patient');

-- 3. Check the results
SELECT 
    COUNT(*) as total_appointments_with_balance,
    COUNT(CASE WHEN patient_name IS NOT NULL AND patient_name != '' AND patient_name != 'Unknown Patient' THEN 1 END) as has_patient_name,
    COUNT(CASE WHEN patient_name IS NULL OR patient_name = '' OR patient_name = 'Unknown Patient' THEN 1 END) as missing_patient_name
FROM appointments
WHERE balance_due > 0;

-- 4. Show the updated appointments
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