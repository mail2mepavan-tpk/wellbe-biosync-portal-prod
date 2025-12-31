-- Complete fix for biosync_uploaded_files table
-- Run this entire script in Supabase SQL Editor

-- 1. Drop the table if it exists (to start fresh)
DROP TABLE IF EXISTS biosync_uploaded_files CASCADE;

-- 2. Create the table with proper structure
CREATE TABLE biosync_uploaded_files (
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

-- 3. Create indexes for performance
CREATE INDEX idx_biosync_uploaded_files_report_id ON biosync_uploaded_files(report_id);
CREATE INDEX idx_biosync_uploaded_files_created_at ON biosync_uploaded_files(created_at);
CREATE INDEX idx_biosync_uploaded_files_submission_id ON biosync_uploaded_files(submission_id);

-- 4. Enable RLS but with a permissive policy for now
ALTER TABLE biosync_uploaded_files ENABLE ROW LEVEL SECURITY;

-- 5. Create a permissive policy that allows all operations
CREATE POLICY "Allow all operations for uploads" ON biosync_uploaded_files
    FOR ALL
    TO public
    USING (true)
    WITH CHECK (true);

-- 6. Grant all permissions to all roles
GRANT ALL ON biosync_uploaded_files TO anon;
GRANT ALL ON biosync_uploaded_files TO authenticated;
GRANT ALL ON biosync_uploaded_files TO service_role;

-- 7. Grant usage on the default privileges
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- 8. Test the table with a sample insert
INSERT INTO biosync_uploaded_files (
    report_id,
    file_name,
    file_url,
    file_type,
    uploaded_by
) VALUES (
    (SELECT id FROM biosync_reports ORDER BY created_at DESC LIMIT 1),
    'Test Upload - Delete Me.pdf',
    'https://example.com/test.pdf',
    'document',
    'SQL Test Script'
) RETURNING *;

-- 9. Verify the insert worked
SELECT * FROM biosync_uploaded_files ORDER BY created_at DESC LIMIT 5;

-- 10. Show table permissions
SELECT 
    grantee, 
    privilege_type 
FROM 
    information_schema.table_privileges 
WHERE 
    table_schema = 'public' 
    AND table_name = 'biosync_uploaded_files';

-- If you see the test record above, the table is working correctly!
-- You can delete the test record with:
-- DELETE FROM biosync_uploaded_files WHERE file_name = 'Test Upload - Delete Me.pdf';