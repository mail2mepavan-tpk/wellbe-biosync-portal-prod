-- ==========================================
-- FIX BIOSYNC FILE URLs - IMMEDIATE ACTION
-- Based on TT System Success Analysis
-- Date: 2025-09-02
-- ==========================================

-- Step 1: Add file_url column if it doesn't exist
ALTER TABLE biosync_uploaded_files 
ADD COLUMN IF NOT EXISTS file_url TEXT;

-- Step 2: Add bucket_name column to track which bucket was used
ALTER TABLE biosync_uploaded_files
ADD COLUMN IF NOT EXISTS bucket_name TEXT DEFAULT 'biosync-files';

-- Step 3: Populate file_url from metadata where available
UPDATE biosync_uploaded_files 
SET file_url = metadata->>'public_url'
WHERE file_url IS NULL 
  AND metadata->>'public_url' IS NOT NULL
  AND (metadata->>'public_url')::text LIKE 'http%';

-- Step 4: Construct URLs for biosync-files bucket
UPDATE biosync_uploaded_files 
SET file_url = 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/biosync-files/' || file_path,
    bucket_name = 'biosync-files'
WHERE file_url IS NULL 
  AND file_path IS NOT NULL
  AND file_path NOT LIKE 'http%'
  AND NOT EXISTS (
    SELECT 1 FROM biosync_uploaded_files b2 
    WHERE b2.id = biosync_uploaded_files.id 
    AND b2.metadata->>'bucket' = 'biosync-uploads'
  );

-- Step 5: Construct URLs for biosync-uploads bucket (if any use this)
UPDATE biosync_uploaded_files 
SET file_url = 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/biosync-uploads/' || file_path,
    bucket_name = 'biosync-uploads'
WHERE file_url IS NULL 
  AND file_path IS NOT NULL
  AND file_path NOT LIKE 'http%'
  AND (
    metadata->>'bucket' = 'biosync-uploads' 
    OR file_path LIKE 'biosync-uploads/%'
  );

-- Step 6: Handle public bucket paths
UPDATE biosync_uploaded_files 
SET file_url = 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/' || file_path,
    bucket_name = 'public'
WHERE file_url IS NULL 
  AND file_path IS NOT NULL
  AND file_path NOT LIKE 'http%'
  AND file_path LIKE 'public/%';

-- Step 7: Clean up file paths that include bucket name
UPDATE biosync_uploaded_files
SET file_path = SUBSTRING(file_path FROM POSITION('/' IN file_path) + 1)
WHERE file_path LIKE 'biosync-files/%' 
   OR file_path LIKE 'biosync-uploads/%' 
   OR file_path LIKE 'public/%';

-- Step 8: Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_url 
ON biosync_uploaded_files(file_url);

-- Step 9: Verify the results
SELECT 
    COUNT(*) as total_files,
    COUNT(file_url) as files_with_url,
    COUNT(CASE WHEN file_url LIKE 'http%' THEN 1 END) as valid_urls,
    COUNT(CASE WHEN file_url IS NULL THEN 1 END) as missing_urls,
    COUNT(CASE WHEN file_type = 'bloodwork' THEN 1 END) as blood_work_files
FROM biosync_uploaded_files;

-- Step 10: Show sample of fixed URLs
SELECT 
    id,
    file_name,
    file_type,
    file_url,
    bucket_name,
    uploaded_at
FROM biosync_uploaded_files
WHERE file_url IS NOT NULL
ORDER BY uploaded_at DESC
LIMIT 10;

-- Step 11: Show any remaining files without URLs
SELECT 
    id,
    file_name,
    file_path,
    metadata
FROM biosync_uploaded_files
WHERE file_url IS NULL OR file_url NOT LIKE 'http%'
LIMIT 10;

-- Step 12: Add a check constraint to ensure future uploads have URLs
ALTER TABLE biosync_uploaded_files
ADD CONSTRAINT check_file_url_format 
CHECK (file_url IS NULL OR file_url LIKE 'http%');