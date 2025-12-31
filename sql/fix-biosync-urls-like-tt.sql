-- Fix BioSync URLs to match TT's pattern
-- This ensures all files have direct public URLs in the file_url column

-- First, check what we have
SELECT 
    COUNT(*) as total_files,
    COUNT(file_url) as has_file_url,
    COUNT(CASE WHEN file_url LIKE 'http%' THEN 1 END) as has_http_url,
    COUNT(metadata->>'public_url') as has_metadata_url
FROM biosync_uploaded_files;

-- Update file_url from metadata where available
UPDATE biosync_uploaded_files 
SET file_url = metadata->>'public_url'
WHERE (file_url IS NULL OR file_url = '' OR NOT file_url LIKE 'http%')
  AND metadata->>'public_url' IS NOT NULL 
  AND metadata->>'public_url' LIKE 'http%';

-- For files with bucket_path but no URL, construct it
UPDATE biosync_uploaded_files 
SET file_url = 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/biosync-files/' || bucket_path
WHERE (file_url IS NULL OR file_url = '' OR NOT file_url LIKE 'http%')
  AND bucket_path IS NOT NULL
  AND bucket_name = 'biosync-files';

-- Alternative bucket name
UPDATE biosync_uploaded_files 
SET file_url = 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/biosync-uploads/' || bucket_path
WHERE (file_url IS NULL OR file_url = '' OR NOT file_url LIKE 'http%')
  AND bucket_path IS NOT NULL
  AND bucket_name = 'biosync-uploads';

-- Ensure buckets are public (like TT)
UPDATE storage.buckets 
SET public = true 
WHERE id IN ('biosync-files', 'biosync-uploads');

-- Verify the fix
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

-- Check overall status
SELECT 
    COUNT(*) as total_files,
    COUNT(CASE WHEN file_url LIKE 'http%' THEN 1 END) as valid_urls,
    COUNT(CASE WHEN file_url IS NULL OR file_url = '' OR NOT file_url LIKE 'http%' THEN 1 END) as invalid_urls
FROM biosync_uploaded_files;