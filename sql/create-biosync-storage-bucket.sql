-- Create BioSync Storage Bucket
-- This script creates the storage bucket needed for file uploads

-- Create the bucket
INSERT INTO storage.buckets (id, name, public, created_at, updated_at)
VALUES ('biosync-files', 'biosync-files', true, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
    public = true,
    updated_at = NOW();

-- Create storage policies for the bucket
-- Note: These policies allow authenticated users to upload/view files

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Anyone can view BioSync files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload BioSync files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update BioSync files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete BioSync files" ON storage.objects;

-- Allow anyone to view files (since they're medical documents, you might want to restrict this)
CREATE POLICY "Anyone can view BioSync files" ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id = 'biosync-files');

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload BioSync files" ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'biosync-files');

-- Allow authenticated users to update their files
CREATE POLICY "Authenticated users can update BioSync files" ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (bucket_id = 'biosync-files');

-- Allow authenticated users to delete files
CREATE POLICY "Authenticated users can delete BioSync files" ON storage.objects
    FOR DELETE
    TO authenticated
    USING (bucket_id = 'biosync-files');

-- Also allow anonymous uploads for the form (if needed)
CREATE POLICY "Anonymous can upload BioSync files" ON storage.objects
    FOR INSERT
    TO anon
    WITH CHECK (bucket_id = 'biosync-files');

-- Verify the bucket was created
SELECT id, name, public, created_at 
FROM storage.buckets 
WHERE id = 'biosync-files';