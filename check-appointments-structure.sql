-- Check appointments table structure and sample data
-- Run each section separately to diagnose the issue

-- 1. Check what columns exist in appointments table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'appointments' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Get sample appointments with balance_due > 0
-- (without using patient_name since it might not exist)
SELECT *
FROM appointments
WHERE balance_due > 0
LIMIT 5;

-- 3. Check if we can join with master_patients
SELECT 
    a.id,
    a.patient_id,
    a.balance_due,
    mp.id as mp_id,
    mp.patient_name as mp_patient_name,
    mp.first_name,
    mp.last_name
FROM appointments a
LEFT JOIN master_patients mp ON a.patient_id = mp.id
WHERE a.balance_due > 0
LIMIT 5;

-- 4. Check master_patients structure
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'master_patients' 
AND table_schema = 'public'
AND column_name IN ('id', 'patient_name', 'first_name', 'last_name', 'phone', 'email')
ORDER BY ordinal_position;