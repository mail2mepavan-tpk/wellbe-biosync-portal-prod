-- Check if patient exists with client ID BW-2025-00008
SELECT 
    id as patient_id,
    client_id,
    first_name || ' ' || last_name as name,
    email,
    phone
FROM master_patients
WHERE client_id = 'BW-2025-00008';

-- Check for TT intakes for this patient
SELECT 
    ti.id as intake_id,
    ti.patient_id,
    ti.status,
    ti.has_bloodwork_upload,
    ti.created_at
FROM tt_intakes ti
JOIN master_patients mp ON mp.id = ti.patient_id
WHERE mp.client_id = 'BW-2025-00008'
ORDER BY ti.created_at DESC
LIMIT 1;

-- Check for any documents
SELECT 
    COUNT(*) as total_docs,
    COUNT(CASE WHEN upload_type = 'blood_work' THEN 1 END) as blood_work_docs
FROM tt_documents td
JOIN master_patients mp ON mp.id = td.patient_id
WHERE mp.client_id = 'BW-2025-00008';