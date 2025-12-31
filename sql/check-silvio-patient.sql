-- Check if Silvio exists in master_patients and test the lookup functions

-- 1. Search for Silvio in master_patients
SELECT 
    id,
    first_name,
    last_name,
    email,
    phone,
    client_id,
    preferred_location,
    patient_type
FROM master_patients 
WHERE first_name ILIKE '%silvio%' 
   OR last_name ILIKE '%silvio%'
   OR email ILIKE '%silvio%'
LIMIT 10;

-- 2. Test the get_master_patient_id function with common phone formats
-- (Replace with actual phone number from above results)
SELECT 
    'Phone lookup test' as test_type,
    get_master_patient_id('248-722-2005', 'phone') as result
UNION ALL
SELECT 
    'Phone no dashes' as test_type,
    get_master_patient_id('2487222005', 'phone') as result
UNION ALL
SELECT 
    'Email lookup test' as test_type,
    get_master_patient_id('silvio@bewelllifestylecenters.com', 'email') as result;

-- 3. Check if the lookup_patient function exists
SELECT EXISTS (
    SELECT 1 
    FROM information_schema.routines 
    WHERE routine_name = 'lookup_patient' 
    AND routine_schema = 'public'
) as lookup_patient_exists;

-- 4. If Silvio exists, test the lookup_patient function
-- (Uncomment and adjust email/phone based on results from query 1)
-- SELECT * FROM lookup_patient('silvio@bewelllifestylecenters.com');
-- SELECT * FROM lookup_patient('248-722-2005');

-- 5. Check today's check-ins to see what was captured
SELECT 
    id,
    patient_name,
    phone,
    master_patient_id,
    date_in,
    time_in,
    location
FROM patient_checkins
WHERE date_in = CURRENT_DATE
ORDER BY time_in DESC;