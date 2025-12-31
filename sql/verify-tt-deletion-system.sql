-- ==========================================
-- VERIFY TOTAL TRANSFORMATION DELETION SYSTEM
-- ==========================================
-- Run these queries to verify the deletion system is working properly

-- 1. Check if deletion constraint columns exist
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'master_patients'
AND column_name IN ('has_tt_data', 'has_biosync_data', 'can_delete')
ORDER BY column_name;

-- 2. Check Silvio Cozzetto's current status
SELECT 
    id,
    patient_id,
    first_name,
    last_name,
    email,
    tt_enrollment_status,
    tt_program_id,
    tt_current_week,
    has_tt_data,
    has_biosync_data,
    can_delete
FROM master_patients
WHERE email = 'cozzetto@infinitymgtsys.com';

-- 3. Check what TT data exists for Silvio
WITH silvio AS (
    SELECT id FROM master_patients WHERE email = 'cozzetto@infinitymgtsys.com'
)
SELECT 
    'tt_intakes' as table_name, COUNT(*) as record_count
FROM tt_intakes 
WHERE patient_id = (SELECT id FROM silvio)
UNION ALL
SELECT 
    'tt_weekly_followups', COUNT(*)
FROM tt_weekly_followups 
WHERE patient_id = (SELECT id FROM silvio)
UNION ALL
SELECT 
    'tt_weekly_plans', COUNT(*)
FROM tt_weekly_plans 
WHERE patient_id = (SELECT id FROM silvio)
UNION ALL
SELECT 
    'tt_program_metrics', COUNT(*)
FROM tt_program_metrics 
WHERE patient_id = (SELECT id FROM silvio)
UNION ALL
SELECT 
    'tt_practitioner_notes', COUNT(*)
FROM tt_practitioner_notes 
WHERE patient_id = (SELECT id FROM silvio)
UNION ALL
SELECT 
    'tt_documents', COUNT(*)
FROM tt_documents 
WHERE patient_id = (SELECT id FROM silvio)
UNION ALL
SELECT 
    'tt_checkins', COUNT(*)
FROM tt_checkins 
WHERE patient_id = (SELECT id FROM silvio)
UNION ALL
SELECT 
    'tt_forms_sent', COUNT(*)
FROM tt_forms_sent 
WHERE patient_id = (SELECT id FROM silvio);

-- 4. Check all TT enrolled patients
SELECT 
    mp.patient_id,
    mp.first_name || ' ' || mp.last_name as patient_name,
    mp.email,
    mp.tt_enrollment_status,
    mp.tt_program_id,
    mp.has_tt_data,
    mp.has_biosync_data,
    mp.can_delete,
    CASE 
        WHEN mp.has_tt_data THEN 'Has TT data - delete from TT first'
        WHEN mp.has_biosync_data THEN 'Has BioSync data - delete from BioSync first'
        WHEN mp.can_delete THEN 'Can be deleted'
        ELSE 'Unknown status'
    END as deletion_status
FROM master_patients mp
WHERE mp.tt_enrollment_status IS NOT NULL
   OR mp.has_tt_data = TRUE
ORDER BY mp.can_delete DESC, mp.last_name, mp.first_name;

-- 5. Test the cleanup function (DRY RUN - shows what would be deleted)
-- Replace the UUID with Silvio's actual ID from query #2
-- SELECT cleanup_tt_patient_data('SILVIO-UUID-HERE');

-- 6. Check if triggers exist
SELECT 
    trigger_name,
    event_manipulation,
    event_object_table
FROM information_schema.triggers
WHERE trigger_name LIKE '%tt%'
ORDER BY event_object_table, trigger_name;

-- 7. Check function exists
SELECT 
    routine_name,
    routine_type
FROM information_schema.routines
WHERE routine_name IN ('cleanup_tt_patient_data', 'check_can_delete_patient', 'update_tt_data_flag')
ORDER BY routine_name;

-- 8. Summary view of deletion readiness
SELECT 
    COUNT(*) as total_patients,
    COUNT(CASE WHEN has_tt_data THEN 1 END) as patients_with_tt,
    COUNT(CASE WHEN has_biosync_data THEN 1 END) as patients_with_biosync,
    COUNT(CASE WHEN can_delete THEN 1 END) as deletable_patients,
    COUNT(CASE WHEN NOT can_delete THEN 1 END) as non_deletable_patients
FROM master_patients;