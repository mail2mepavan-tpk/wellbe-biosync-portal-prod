-- Quick fix for uploads table
-- Run this in Supabase SQL Editor

-- Create the table if it doesn't exist
CREATE TABLE IF NOT EXISTS biosync_uploaded_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID,
    submission_id TEXT,
    file_name TEXT,
    file_type TEXT,
    file_path TEXT,
    file_url TEXT,
    file_size INTEGER,
    mime_type TEXT,
    metadata JSONB DEFAULT '{}',
    uploaded_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Disable RLS for testing
ALTER TABLE biosync_uploaded_files DISABLE ROW LEVEL SECURITY;

-- Grant full permissions
GRANT ALL ON biosync_uploaded_files TO anon;
GRANT ALL ON biosync_uploaded_files TO authenticated;
GRANT ALL ON biosync_uploaded_files TO service_role;