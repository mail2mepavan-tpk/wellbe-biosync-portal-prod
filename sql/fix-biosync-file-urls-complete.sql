-- BioSync File URL Fix Script
-- This fixes file_url fields to be full HTTP URLs for AI PDF reading

-- First, let's see what we're dealing with
SELECT 
    id,
    file_name,
    file_url,
    bucket_path,
    metadata->>'public_url' as metadata_url,
    report_id
FROM biosync_uploaded_files
WHERE report_id IN (
    SELECT id FROM biosync_reports 
    WHERE LOWER(form_data->>'first_name') = 'amanda' 
    AND LOWER(form_data->>'last_name') = 'blaine'
)
ORDER BY uploaded_at DESC;

-- Fix all file URLs that aren't proper HTTP URLs
UPDATE biosync_uploaded_files 
SET file_url = CASE
    -- If metadata has public_url, use it
    WHEN metadata->>'public_url' IS NOT NULL AND metadata->>'public_url' LIKE 'http%' 
    THEN metadata->>'public_url'
    
    -- If bucket_path exists, construct URL
    WHEN bucket_path IS NOT NULL 
    THEN 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/biosync-uploads/' || bucket_path
    
    -- If file_path exists and isn't a URL, construct it
    WHEN file_path IS NOT NULL AND NOT file_path LIKE 'http%'
    THEN 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/biosync-uploads/' || file_path
    
    -- Keep existing if already valid
    ELSE file_url
END
WHERE file_url IS NULL 
   OR file_url = '' 
   OR NOT file_url LIKE 'http%';

-- Verify the fix worked for Amanda's files
SELECT 
    id,
    file_name,
    file_url,
    bucket_path,
    report_id
FROM biosync_uploaded_files
WHERE report_id IN (
    SELECT id FROM biosync_reports 
    WHERE LOWER(form_data->>'first_name') = 'amanda' 
    AND LOWER(form_data->>'last_name') = 'blaine'
)
ORDER BY uploaded_at DESC;

-- Count how many files were fixed
SELECT 
    COUNT(*) as total_files,
    COUNT(CASE WHEN file_url LIKE 'http%' THEN 1 END) as files_with_urls,
    COUNT(CASE WHEN file_url IS NULL OR file_url = '' THEN 1 END) as files_without_urls
FROM biosync_uploaded_files;

-- Show a sample of fixed URLs
SELECT 
    file_name,
    file_url,
    uploaded_at
FROM biosync_uploaded_files
WHERE file_url LIKE 'http%'
ORDER BY uploaded_at DESC
LIMIT 10;