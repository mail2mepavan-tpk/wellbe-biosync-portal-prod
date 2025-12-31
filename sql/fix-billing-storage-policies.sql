-- Fix billing attachments by creating permissive policies
-- This doesn't require table ownership

-- First, check what policies exist
SELECT 
    policyname,
    cmd,
    roles
FROM pg_policies 
WHERE schemaname = 'storage' 
AND tablename = 'objects';

-- Drop any existing policies that might be blocking
DROP POLICY IF EXISTS "Give users access to own folder" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow public downloads" ON storage.objects;
DROP POLICY IF EXISTS "billing_attachments_allow_all" ON storage.objects;

-- Create new permissive policies for billing-attachments bucket
-- Policy 1: Allow anyone to insert files
CREATE POLICY "Allow all billing attachment uploads"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'billing-attachments');

-- Policy 2: Allow anyone to view files
CREATE POLICY "Allow all billing attachment views"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'billing-attachments');

-- Policy 3: Allow anyone to update files
CREATE POLICY "Allow all billing attachment updates"
ON storage.objects FOR UPDATE
TO public
USING (bucket_id = 'billing-attachments')
WITH CHECK (bucket_id = 'billing-attachments');

-- Policy 4: Allow anyone to delete files
CREATE POLICY "Allow all billing attachment deletes"
ON storage.objects FOR DELETE
TO public
USING (bucket_id = 'billing-attachments');

-- Verify policies were created
SELECT 
    policyname,
    cmd,
    roles
FROM pg_policies 
WHERE schemaname = 'storage' 
AND tablename = 'objects'
AND policyname LIKE '%billing%';