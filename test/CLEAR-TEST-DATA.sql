-- CLEAR TEST DATA SCRIPT
-- This will remove all test check-ins and optionally test patients
-- Run this in Supabase SQL Editor for test database: wxetegbitybszkdscdmi.supabase.co

-- 1. Delete all check-ins from test database
DELETE FROM public.patient_check_ins;

-- 2. Reset the check-ins table sequence (optional)
-- This makes new IDs start fresh
-- ALTER SEQUENCE patient_check_ins_id_seq RESTART WITH 1;

-- 3. OPTIONAL: Delete test patients (uncomment if you want to clear patients too)
-- DELETE FROM public.master_patients;

-- 4. OPTIONAL: Keep only the mock test patients (uncomment to use)
-- DELETE FROM public.master_patients 
-- WHERE patient_id NOT IN ('BW-TEST-001', 'BW-TEST-002', 'BW-TEST-003', 'BW-TEST-004', 'BW-TEST-005');

-- 5. Verify the cleanup
SELECT 
    'Check-ins remaining:' as info,
    COUNT(*) as count
FROM public.patient_check_ins

UNION ALL

SELECT 
    'Patients remaining:' as info,
    COUNT(*) as count
FROM public.master_patients;

-- Success message
SELECT 'Test data cleared successfully!' as status;