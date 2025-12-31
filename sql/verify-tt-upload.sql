-- Check the document that was just uploaded
SELECT 
    id,
    patient_id,
    file_name,
    upload_type,
    file_size,
    uploaded_by,
    uploaded_at,
    is_active
FROM tt_documents
WHERE patient_id = 'b9d8ffaf-17bf-4d18-8cb0-2eabf782149a'
ORDER BY uploaded_at DESC;

-- Count total documents for this patient
SELECT 
    COUNT(*) as total_documents,
    COUNT(CASE WHEN upload_type = 'blood_work' THEN 1 END) as blood_work_documents
FROM tt_documents
WHERE patient_id = 'b9d8ffaf-17bf-4d18-8cb0-2eabf782149a'
AND is_active = true;