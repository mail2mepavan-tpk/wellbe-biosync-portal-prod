-- Check documents for specific patient
-- Patient ID: BW-2025-00008, Submitted: 8/18/2025 7:56:58 PM

-- 1. Find the patient by their client ID
SELECT 
    id as patient_uuid,
    first_name,
    last_name,
    email,
    patient_id as client_id,
    tt_enrollment_status,
    created_at
FROM master_patients
WHERE patient_id = 'BW-2025-00008';

-- 2. Check if this patient has any intakes
SELECT 
    i.id as intake_id,
    i.patient_id,
    i.created_at,
    i.form_data->>'bloodwork_available' as bloodwork_available,
    i.form_data->>'has_bloodwork_upload' as has_bloodwork_upload,
    p.patient_id as client_id
FROM tt_intakes i
JOIN master_patients p ON i.patient_id = p.id
WHERE p.patient_id = 'BW-2025-00008'
ORDER BY i.created_at DESC;

-- 3. Check if this patient has any documents
SELECT 
    d.*,
    p.patient_id as client_id,
    p.first_name || ' ' || p.last_name as patient_name
FROM tt_documents d
JOIN master_patients p ON d.patient_id = p.id
WHERE p.patient_id = 'BW-2025-00008'
ORDER BY d.uploaded_at DESC;

-- 4. Check all documents uploaded around the submission time
SELECT 
    d.*,
    p.patient_id as client_id,
    p.first_name || ' ' || p.last_name as patient_name
FROM tt_documents d
JOIN master_patients p ON d.patient_id = p.id
WHERE d.uploaded_at BETWEEN '2025-08-18 19:00:00' AND '2025-08-18 20:30:00'
ORDER BY d.uploaded_at DESC;

-- 5. Check audit log for document uploads by this patient
SELECT *
FROM tt_audit_log
WHERE action LIKE '%document%' 
   OR action LIKE '%upload%'
   OR details::text LIKE '%BW-2025-00008%'
ORDER BY created_at DESC
LIMIT 20;

-- 6. Check storage for any files that might be related
SELECT 
    id,
    name,
    bucket_id,
    created_at,
    metadata
FROM storage.objects
WHERE created_at BETWEEN '2025-08-18 19:00:00' AND '2025-08-18 20:30:00'
  AND (name LIKE '%tt%' OR name LIKE '%blood%')
ORDER BY created_at DESC;