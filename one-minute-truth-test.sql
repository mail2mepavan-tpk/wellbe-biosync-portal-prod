-- ONE-MINUTE TRUTH TEST (run in Supabase SQL editor)

-- 1) Insert test record with clear Service 1 + Service 2 (business_date is generated)
INSERT INTO patient_check_ins (patient_name, phone, service_type, sub_service, location, status, source)
VALUES ('ZZZ TEST USER', '2485550000', 'Chiropractic', 'Massage', 'Birmingham', 'waiting', 'api-test');

-- 2) Verify the test record was inserted correctly
SELECT 
    patient_name,
    phone,
    service_type as "Service 1",
    sub_service as "Service 2",
    location,
    status,
    business_date,
    source,
    created_at
FROM patient_check_ins 
WHERE patient_name = 'ZZZ TEST USER' 
    AND business_date = CURRENT_DATE;

-- 3) Check all today's records to compare
SELECT 
    patient_name,
    phone,
    service_type as "Service 1",
    sub_service as "Service 2",
    location,
    source,
    CASE 
        WHEN sub_service IS NOT NULL AND sub_service != '' THEN '✅ Has Service 2'
        ELSE '❌ Missing Service 2'
    END as service2_status
FROM patient_check_ins 
WHERE business_date = CURRENT_DATE
    AND location = 'Birmingham'
ORDER BY created_at DESC;

-- 4) Clean up test record when done testing
-- DELETE FROM patient_check_ins WHERE patient_name = 'ZZZ TEST USER';