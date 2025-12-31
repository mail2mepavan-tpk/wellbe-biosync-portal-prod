-- Immediate Fix for BioSync Upload Display Issue
-- Run this in Supabase SQL Editor to fix the upload display problem

-- 1. First, let's check what columns exist in the table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'biosync_uploaded_files'
ORDER BY ordinal_position;

-- 2. Add upload_date column if it doesn't exist
-- The frontend code expects this column but it might be missing
ALTER TABLE biosync_uploaded_files 
ADD COLUMN IF NOT EXISTS upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 3. Populate upload_date from created_at for existing records
UPDATE biosync_uploaded_files 
SET upload_date = created_at 
WHERE upload_date IS NULL AND created_at IS NOT NULL;

-- 4. Ensure the table has proper permissions for anonymous access
-- This is crucial for Netlify functions to work
DROP POLICY IF EXISTS "Enable insert for all users" ON biosync_uploaded_files;
CREATE POLICY "Enable insert for all users" ON biosync_uploaded_files
    FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Enable read access for all users" ON biosync_uploaded_files;
CREATE POLICY "Enable read access for all users" ON biosync_uploaded_files
    FOR SELECT TO anon, authenticated USING (true);

-- 5. Grant permissions to anon role (required for Netlify functions)
GRANT ALL ON biosync_uploaded_files TO anon;
GRANT ALL ON biosync_uploaded_files TO authenticated;

-- 6. Create or update the file_url column to store public URLs
ALTER TABLE biosync_uploaded_files 
ADD COLUMN IF NOT EXISTS file_url TEXT;

-- 7. Update file_url from metadata if available
UPDATE biosync_uploaded_files 
SET file_url = metadata->>'public_url' 
WHERE file_url IS NULL 
  AND metadata->>'public_url' IS NOT NULL;

-- 8. Verify the fix by checking recent uploads
SELECT 
    id,
    report_id,
    file_name,
    file_type,
    upload_date,
    created_at,
    file_url,
    metadata->>'public_url' as metadata_url,
    uploaded_by
FROM biosync_uploaded_files
ORDER BY COALESCE(upload_date, created_at) DESC
LIMIT 10;

-- 9. Check if there are any uploads without proper URLs
SELECT COUNT(*) as files_without_urls
FROM biosync_uploaded_files
WHERE file_url IS NULL 
  AND (metadata->>'public_url') IS NULL;

-- If everything looks good, you should see:
-- ✓ Table has upload_date column
-- ✓ Recent uploads have upload_date values
-- ✓ Policies allow anonymous access
-- ✓ Files have accessible URLs