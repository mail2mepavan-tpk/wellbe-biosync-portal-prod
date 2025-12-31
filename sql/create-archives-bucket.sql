-- Create Archives Storage Bucket in Supabase
-- This bucket will store daily accounting archives as JSON files

-- Create the bucket for archives
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'archives',
    'archives',
    false, -- Private bucket, requires authentication
    5242880, -- 5MB file size limit (archives are typically small JSON files)
    ARRAY['application/json', 'text/plain'] -- Only allow JSON and text files
)
ON CONFLICT (id) DO UPDATE SET
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['application/json', 'text/plain'];

-- Create RLS policies for the archives bucket

-- Allow authenticated users to upload archives
CREATE POLICY "Staff can upload archives" ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'archives' AND
        auth.role() = 'authenticated'
    );

-- Allow authenticated users to view/download archives
CREATE POLICY "Staff can view archives" ON storage.objects
    FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'archives' AND
        auth.role() = 'authenticated'
    );

-- Allow authenticated users to update their own archives
CREATE POLICY "Staff can update archives" ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'archives' AND
        auth.role() = 'authenticated'
    );

-- Allow authenticated users to delete old archives (admin only)
CREATE POLICY "Admin can delete archives" ON storage.objects
    FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'archives' AND
        auth.role() = 'authenticated' AND
        auth.jwt() ->> 'user_role' = 'admin'
    );

-- Create a metadata table to track archives
CREATE TABLE IF NOT EXISTS archive_metadata (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    archive_date DATE NOT NULL,
    location TEXT NOT NULL CHECK (location IN ('Birmingham', 'Berkley', 'UWM', 'All')),
    archive_type TEXT NOT NULL CHECK (archive_type IN ('daily_summary', 'accounting_export', 'accounting_final', 'front_desk_archive')),
    file_path TEXT NOT NULL, -- Path in storage bucket
    file_size INTEGER,
    patient_count INTEGER,
    total_revenue DECIMAL(10,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    metadata JSONB, -- Additional metadata like version, export_by, etc.
    UNIQUE(archive_date, location, archive_type)
);

-- Create indexes for better performance
CREATE INDEX idx_archive_metadata_date ON archive_metadata(archive_date DESC);
CREATE INDEX idx_archive_metadata_location ON archive_metadata(location);
CREATE INDEX idx_archive_metadata_type ON archive_metadata(archive_type);
CREATE INDEX idx_archive_metadata_created_at ON archive_metadata(created_at DESC);

-- Enable RLS on metadata table
ALTER TABLE archive_metadata ENABLE ROW LEVEL SECURITY;

-- RLS policies for metadata table
CREATE POLICY "Staff can view all archive metadata" ON archive_metadata
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Staff can insert archive metadata" ON archive_metadata
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Admin can update archive metadata" ON archive_metadata
    FOR UPDATE
    TO authenticated
    USING (auth.jwt() ->> 'user_role' = 'admin');

CREATE POLICY "Admin can delete archive metadata" ON archive_metadata
    FOR DELETE
    TO authenticated
    USING (auth.jwt() ->> 'user_role' = 'admin');

-- Create a function to get signed URLs for archives
CREATE OR REPLACE FUNCTION get_archive_url(p_file_path TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_url TEXT;
BEGIN
    -- Generate a signed URL that expires in 1 hour
    SELECT storage.get_signed_url('archives', p_file_path, 3600) INTO v_url;
    RETURN v_url;
END;
$$;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION get_archive_url TO authenticated;

-- Create a view for easy archive access
CREATE OR REPLACE VIEW archive_list AS
SELECT 
    am.id,
    am.archive_date,
    am.location,
    am.archive_type,
    am.file_path,
    am.file_size,
    am.patient_count,
    am.total_revenue,
    am.created_at,
    am.created_by,
    am.metadata,
    get_archive_url(am.file_path) as download_url
FROM archive_metadata am
ORDER BY am.archive_date DESC, am.created_at DESC;

-- Grant access to the view
GRANT SELECT ON archive_list TO authenticated;