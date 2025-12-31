-- Fix BioSync File URLs
-- This script fixes inconsistent URL storage in biosync_uploaded_files table

-- First, let's see what we're dealing with
SELECT 
    id,
    file_name,
    file_url,
    file_path,
    bucket_name,
    bucket_path,
    metadata->>'public_url' as metadata_url,
    CASE 
        WHEN file_url IS NOT NULL AND file_url LIKE 'http%' THEN 'file_url'
        WHEN metadata->>'public_url' IS NOT NULL AND metadata->>'public_url' LIKE 'http%' THEN 'metadata'
        WHEN file_path IS NOT NULL AND file_path LIKE 'http%' THEN 'file_path'
        ELSE 'none'
    END as url_source
FROM biosync_uploaded_files
WHERE report_id IN (
    SELECT id FROM biosync_reports 
    WHERE submission_id = 'biosync-1756832827473-bfonbbnxs'
);

-- Update file_url from metadata where needed
UPDATE biosync_uploaded_files 
SET file_url = metadata->>'public_url'
WHERE (file_url IS NULL OR file_url = '' OR NOT file_url LIKE 'http%')
  AND metadata->>'public_url' IS NOT NULL 
  AND metadata->>'public_url' LIKE 'http%';

-- Update file_url from file_path where it's a full URL
UPDATE biosync_uploaded_files 
SET file_url = file_path
WHERE (file_url IS NULL OR file_url = '' OR NOT file_url LIKE 'http%')
  AND file_path IS NOT NULL 
  AND file_path LIKE 'http%';

-- For records with bucket_path but no URL, construct the URL
UPDATE biosync_uploaded_files 
SET file_url = 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/' || 
               COALESCE(bucket_name, 'biosync-uploads') || '/' || bucket_path
WHERE (file_url IS NULL OR file_url = '' OR NOT file_url LIKE 'http%')
  AND bucket_path IS NOT NULL;

-- Verify the fix for Amanda's report
SELECT 
    id,
    file_name,
    file_url,
    CASE 
        WHEN file_url LIKE 'http%' THEN '✅ Valid URL'
        ELSE '❌ Invalid/Missing URL'
    END as status
FROM biosync_uploaded_files
WHERE report_id IN (
    SELECT id FROM biosync_reports 
    WHERE submission_id = 'biosync-1756832827473-bfonbbnxs'
);

-- Make sure the buckets are public
UPDATE storage.buckets 
SET public = true 
WHERE id IN ('biosync-uploads', 'biosync-files')
  AND public = false;