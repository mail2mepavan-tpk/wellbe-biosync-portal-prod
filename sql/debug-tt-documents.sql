-- Debug TT Documents Upload Issue
-- Check if any documents exist and their details

-- 1. Check if tt_documents table exists
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'tt_documents'
) as tt_documents_table_exists;

-- 2. Count documents
SELECT 
    COUNT(*) as total_documents,
    COUNT(CASE WHEN upload_type = 'blood_work' THEN 1 END) as blood_work_count,
    COUNT(CASE WHEN uploaded_by = 'patient' THEN 1 END) as patient_uploads,
    COUNT(CASE WHEN intake_id IS NOT NULL THEN 1 END) as linked_to_intake
FROM tt_documents;

-- 3. Show all documents with patient info
SELECT 
    d.*,
    p.first_name || ' ' || p.last_name as patient_name,
    p.client_id,
    p.email
FROM tt_documents d
JOIN master_patients p ON d.patient_id = p.id
ORDER BY d.uploaded_at DESC;

-- 4. Check recent intakes to see if they had bloodwork_available = 'yes'
SELECT 
    i.id as intake_id,
    i.patient_id,
    p.first_name || ' ' || p.last_name as patient_name,
    p.client_id,
    i.form_data->>'bloodwork_available' as bloodwork_available,
    i.form_data->>'has_bloodwork_upload' as has_bloodwork_upload,
    i.created_at
FROM tt_intakes i
JOIN master_patients p ON i.patient_id = p.id
WHERE i.created_at > now() - interval '7 days'
ORDER BY i.created_at DESC;

-- 5. Check if there are any failed uploads in audit log
SELECT * 
FROM tt_audit_log 
WHERE action LIKE '%upload%' 
   OR action LIKE '%document%'
   OR details::text LIKE '%blood%'
ORDER BY created_at DESC
LIMIT 20;

-- 6. Check storage bucket exists
SELECT EXISTS (
    SELECT FROM storage.buckets 
    WHERE id = 'tt-documents'
) as tt_documents_bucket_exists;

-- 7. Check public bucket (where files are actually being stored)
SELECT EXISTS (
    SELECT FROM storage.buckets 
    WHERE id = 'public'
) as public_bucket_exists;

-- 8. Look for any files in storage that might be TT documents
SELECT 
    id,
    name,
    bucket_id,
    created_at,
    metadata
FROM storage.objects
WHERE bucket_id = 'public' 
  AND name LIKE '%tt-documents%'
ORDER BY created_at DESC
LIMIT 10;