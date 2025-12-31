-- Emergency creation of biosync_files table
-- This table stores uploaded documents for BioSync reports

-- Drop table if exists (be careful with this in production!)
-- DROP TABLE IF EXISTS biosync_files CASCADE;

-- Create the biosync_files table
CREATE TABLE IF NOT EXISTS biosync_files (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    submission_id TEXT, -- The BioSync submission ID (e.g., biosync-1754833367518-vxl9xn239)
    report_id UUID REFERENCES biosync_reports(id) ON DELETE CASCADE,
    category TEXT NOT NULL, -- 'blood_work', 'medical_records', 'insurance_card', 'license', etc.
    name TEXT NOT NULL, -- Original filename
    size INTEGER, -- File size in bytes
    type TEXT, -- MIME type
    storage_path TEXT UNIQUE, -- Path in Supabase storage
    public_url TEXT, -- Public URL for viewing
    uploaded_by TEXT, -- User who uploaded
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_biosync_files_submission_id ON biosync_files(submission_id);
CREATE INDEX IF NOT EXISTS idx_biosync_files_report_id ON biosync_files(report_id);
CREATE INDEX IF NOT EXISTS idx_biosync_files_category ON biosync_files(category);
CREATE INDEX IF NOT EXISTS idx_biosync_files_created_at ON biosync_files(created_at DESC);

-- Enable RLS
ALTER TABLE biosync_files ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Staff can view all files" ON biosync_files;
DROP POLICY IF EXISTS "Service role can manage files" ON biosync_files;

-- Create RLS policies
CREATE POLICY "Staff can view all files" ON biosync_files
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Service role can manage files" ON biosync_files
    FOR ALL
    TO service_role
    USING (true);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_biosync_files_updated_at ON biosync_files;
CREATE TRIGGER update_biosync_files_updated_at
    BEFORE UPDATE ON biosync_files
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions
GRANT ALL ON biosync_files TO service_role;
GRANT SELECT ON biosync_files TO authenticated;

-- Add comment
COMMENT ON TABLE biosync_files IS 'Stores metadata for files uploaded to BioSync reports';