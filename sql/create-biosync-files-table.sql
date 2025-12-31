-- Create biosync_files table for storing uploaded file metadata
CREATE TABLE IF NOT EXISTS biosync_files (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    submission_id TEXT NOT NULL,
    report_id UUID REFERENCES biosync_reports(id) ON DELETE CASCADE,
    category TEXT NOT NULL, -- 'insurance_card', 'license', 'blood_work', 'medical_records'
    name TEXT NOT NULL,
    size INTEGER,
    type TEXT,
    storage_path TEXT UNIQUE NOT NULL,
    public_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_biosync_files_submission_id ON biosync_files(submission_id);
CREATE INDEX IF NOT EXISTS idx_biosync_files_report_id ON biosync_files(report_id);
CREATE INDEX IF NOT EXISTS idx_biosync_files_category ON biosync_files(category);

-- Enable RLS
ALTER TABLE biosync_files ENABLE ROW LEVEL SECURITY;

-- Policy for staff to view all files
CREATE POLICY "Staff can view all biosync files"
    ON biosync_files
    FOR SELECT
    TO authenticated
    USING (true);

-- Policy for service role to manage files
CREATE POLICY "Service role can manage biosync files"
    ON biosync_files
    FOR ALL
    TO service_role
    USING (true);

-- Create storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('biosync', 'biosync', true)
ON CONFLICT (id) DO NOTHING;