-- Debug TT Documents Upload Issue - FIXED VERSION
-- Check if any documents exist and their details

-- 1. Check if tt_documents table exists
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'tt_documents'
) as tt_documents_table_exists;

-- 2. If tt_documents exists, count documents
SELECT 
    COUNT(*) as total_documents,
    COUNT(CASE WHEN upload_type = 'blood_work' THEN 1 END) as blood_work_count,
    COUNT(CASE WHEN uploaded_by = 'patient' THEN 1 END) as patient_uploads,
    COUNT(CASE WHEN intake_id IS NOT NULL THEN 1 END) as linked_to_intake
FROM tt_documents
WHERE EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'tt_documents'
);

-- 3. Show all documents with patient info (if table exists)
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

-- 5. Check tt_audit_log structure first
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'tt_audit_log' 
ORDER BY ordinal_position;

-- 6. Check storage buckets
SELECT 
    id as bucket_name,
    public as is_public,
    created_at
FROM storage.buckets
WHERE id IN ('tt-documents', 'public')
ORDER BY id;

-- 7. Look for any files in storage that might be TT documents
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

-- 8. Check if tt_documents table needs to be created
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'tt_documents'
    ) THEN
        RAISE NOTICE 'tt_documents table does not exist! Run the fix-tt-documents-complete.sql script to create it.';
    ELSE
        RAISE NOTICE 'tt_documents table exists.';
    END IF;
END $$;