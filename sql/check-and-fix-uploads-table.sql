-- Check if biosync_uploaded_files table exists and has correct structure

-- First, check if the table exists
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'biosync_uploaded_files'
) as table_exists;

-- If the table doesn't exist, this query will fail
-- Check the columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
AND table_name = 'biosync_uploaded_files'
ORDER BY ordinal_position;

-- If the table doesn't exist or is missing columns, run this:
CREATE TABLE IF NOT EXISTS biosync_uploaded_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID REFERENCES biosync_reports(id) ON DELETE CASCADE,
    submission_id TEXT,
    patient_email TEXT,
    file_name TEXT NOT NULL,
    file_type TEXT,
    file_path TEXT,
    file_url TEXT,
    file_size INTEGER,
    mime_type TEXT,
    metadata JSONB DEFAULT '{}',
    uploaded_by TEXT,
    ai_analysis_status TEXT DEFAULT 'not_applicable',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_report_id ON biosync_uploaded_files(report_id);
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_created_at ON biosync_uploaded_files(created_at);

-- Enable RLS
ALTER TABLE biosync_uploaded_files ENABLE ROW LEVEL SECURITY;

-- Create a simple policy that allows everything for now (for testing)
DROP POLICY IF EXISTS "Allow all operations" ON biosync_uploaded_files;
CREATE POLICY "Allow all operations" ON biosync_uploaded_files
    FOR ALL
    TO public
    USING (true)
    WITH CHECK (true);

-- Grant permissions
GRANT ALL ON biosync_uploaded_files TO anon;
GRANT ALL ON biosync_uploaded_files TO authenticated;

-- Test insert
INSERT INTO biosync_uploaded_files (
    report_id,
    file_name,
    file_url,
    file_type,
    uploaded_by
) VALUES (
    '4e73a58a-d411-415c-b73f-51c45b615a1d'::uuid,
    'Test File.pdf',
    'https://example.com/test.pdf',
    'document',
    'SQL Test'
) RETURNING *;

-- Check if the insert worked
SELECT * FROM biosync_uploaded_files ORDER BY created_at DESC LIMIT 5;