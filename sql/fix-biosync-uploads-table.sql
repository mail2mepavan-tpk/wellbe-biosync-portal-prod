-- Fix BioSync uploaded files table and permissions
-- This ensures uploads can be stored and retrieved properly

-- Create the biosync_uploaded_files table if it doesn't exist
CREATE TABLE IF NOT EXISTS biosync_uploaded_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES biosync_reports(id) ON DELETE CASCADE,
    submission_id TEXT,
    patient_email TEXT,
    file_name TEXT NOT NULL,
    file_type TEXT,
    file_path TEXT,
    file_size INTEGER,
    file_url TEXT,
    mime_type TEXT,
    metadata JSONB DEFAULT '{}',
    uploaded_by TEXT,
    ai_analysis_status TEXT DEFAULT 'not_applicable',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_report_id ON biosync_uploaded_files(report_id);
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_submission_id ON biosync_uploaded_files(submission_id);
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_created_at ON biosync_uploaded_files(created_at);

-- Enable RLS
ALTER TABLE biosync_uploaded_files ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Staff can view all uploaded files" ON biosync_uploaded_files;
DROP POLICY IF EXISTS "Staff can insert uploaded files" ON biosync_uploaded_files;
DROP POLICY IF EXISTS "Staff can update their uploaded files" ON biosync_uploaded_files;
DROP POLICY IF EXISTS "Admin can delete uploaded files" ON biosync_uploaded_files;

-- Create new policies
-- Allow all authenticated users (staff) to view files
CREATE POLICY "Staff can view all uploaded files" ON biosync_uploaded_files
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow all authenticated users to insert files
CREATE POLICY "Staff can insert uploaded files" ON biosync_uploaded_files
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Allow staff to update their own uploads
CREATE POLICY "Staff can update their uploaded files" ON biosync_uploaded_files
    FOR UPDATE
    TO authenticated
    USING (uploaded_by = auth.email() OR auth.email() IN (
        SELECT email FROM auth.users WHERE raw_user_meta_data->>'role' = 'admin'
    ));

-- Allow admin to delete files
CREATE POLICY "Admin can delete uploaded files" ON biosync_uploaded_files
    FOR DELETE
    TO authenticated
    USING (auth.email() IN (
        SELECT email FROM auth.users WHERE raw_user_meta_data->>'role' = 'admin'
    ));

-- Grant permissions
GRANT ALL ON biosync_uploaded_files TO authenticated;
GRANT SELECT ON biosync_uploaded_files TO anon;

-- Create or update the storage bucket for BioSync files
INSERT INTO storage.buckets (id, name, public, created_at, updated_at)
VALUES ('biosync-files', 'biosync-files', true, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for the bucket
-- Drop existing policies
DROP POLICY IF EXISTS "Staff can upload BioSync files" ON storage.objects;
DROP POLICY IF EXISTS "Public can view BioSync files" ON storage.objects;
DROP POLICY IF EXISTS "Staff can update BioSync files" ON storage.objects;
DROP POLICY IF EXISTS "Admin can delete BioSync files" ON storage.objects;

-- Allow staff to upload files
CREATE POLICY "Staff can upload BioSync files" ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'biosync-files');

-- Allow public viewing (since these are medical documents, you might want to restrict this)
CREATE POLICY "Public can view BioSync files" ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id = 'biosync-files');

-- Allow staff to update their files
CREATE POLICY "Staff can update BioSync files" ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (bucket_id = 'biosync-files');

-- Allow admin to delete files
CREATE POLICY "Admin can delete BioSync files" ON storage.objects
    FOR DELETE
    TO authenticated
    USING (bucket_id = 'biosync-files' AND auth.email() IN (
        SELECT email FROM auth.users WHERE raw_user_meta_data->>'role' = 'admin'
    ));

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_biosync_uploaded_files_updated_at ON biosync_uploaded_files;
CREATE TRIGGER update_biosync_uploaded_files_updated_at
    BEFORE UPDATE ON biosync_uploaded_files
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();