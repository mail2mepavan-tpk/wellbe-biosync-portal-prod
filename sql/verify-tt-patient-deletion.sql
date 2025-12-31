-- Verify Total Transformation Patient Deletion
-- Use this script to check if a patient has been completely removed from TT

-- Replace 'PATIENT_ID_HERE' with the actual patient ID to check

-- Check master_patients TT enrollment status
SELECT 
    id, 
    first_name, 
    last_name, 
    tt_enrollment_status,
    tt_program_id,
    tt_current_week,
    tt_start_date
FROM master_patients 
WHERE id = 'PATIENT_ID_HERE';

-- Check for any remaining intakes
SELECT COUNT(*) as intake_count 
FROM tt_intakes 
WHERE patient_id = 'PATIENT_ID_HERE';

-- Check for any remaining weekly plans
SELECT COUNT(*) as plan_count 
FROM tt_weekly_plans 
WHERE patient_id = 'PATIENT_ID_HERE';

-- Check for any remaining documents
SELECT COUNT(*) as document_count 
FROM tt_documents 
WHERE patient_id = 'PATIENT_ID_HERE';

-- Check for any remaining audit logs
SELECT COUNT(*) as audit_count 
FROM tt_audit_log 
WHERE patient_id = 'PATIENT_ID_HERE';

-- Check for any remaining AI queue items
SELECT COUNT(*) as ai_queue_count 
FROM tt_ai_queue 
WHERE patient_id = 'PATIENT_ID_HERE';

-- Summary view - should return all zeros if properly deleted
SELECT 
    'Summary' as check_type,
    (SELECT COUNT(*) FROM tt_intakes WHERE patient_id = 'PATIENT_ID_HERE') as intakes,
    (SELECT COUNT(*) FROM tt_weekly_plans WHERE patient_id = 'PATIENT_ID_HERE') as plans,
    (SELECT COUNT(*) FROM tt_documents WHERE patient_id = 'PATIENT_ID_HERE') as documents,
    (SELECT tt_enrollment_status FROM master_patients WHERE id = 'PATIENT_ID_HERE') as enrollment_status;