-- Fix BioSync Uploads Database Issues
-- Run this in Supabase SQL Editor

-- 1. Create the biosync_uploaded_files table if it doesn't exist
CREATE TABLE IF NOT EXISTS biosync_uploaded_files (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    report_id TEXT NOT NULL,
    patient_email TEXT,
    file_type TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    mime_type TEXT NOT NULL,
    uploaded_by TEXT DEFAULT 'Staff',
    metadata JSONB,
    ai_analysis_status TEXT DEFAULT 'not_applicable',
    upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_report_id ON biosync_uploaded_files(report_id);
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_patient_email ON biosync_uploaded_files(patient_email);
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_upload_date ON biosync_uploaded_files(upload_date DESC);

-- 3. Enable RLS (Row Level Security)
ALTER TABLE biosync_uploaded_files ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS policies - IMPORTANT: These allow anonymous access for the upload function
-- Policy for inserting files (anyone can upload)
CREATE POLICY "Enable insert for all users" ON biosync_uploaded_files
    FOR INSERT 
    TO anon, authenticated
    WITH CHECK (true);

-- Policy for reading files (anyone can read for now - adjust as needed)
CREATE POLICY "Enable read access for all users" ON biosync_uploaded_files
    FOR SELECT 
    TO anon, authenticated
    USING (true);

-- Policy for updating files (only authenticated users)
CREATE POLICY "Enable update for authenticated users only" ON biosync_uploaded_files
    FOR UPDATE 
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Policy for deleting files (only authenticated users)
CREATE POLICY "Enable delete for authenticated users only" ON biosync_uploaded_files
    FOR DELETE 
    TO authenticated
    USING (true);

-- 5. Create or verify the storage bucket
-- Note: This must be done in the Supabase Dashboard under Storage
-- Bucket name: biosync-uploads
-- Make sure it's set to PUBLIC

-- 6. Grant permissions
GRANT ALL ON biosync_uploaded_files TO anon;
GRANT ALL ON biosync_uploaded_files TO authenticated;

-- 7. Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 8. Create trigger for updated_at
DROP TRIGGER IF EXISTS update_biosync_uploaded_files_updated_at ON biosync_uploaded_files;
CREATE TRIGGER update_biosync_uploaded_files_updated_at
    BEFORE UPDATE ON biosync_uploaded_files
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 9. Add file_count column to biosync_reports if it doesn't exist
ALTER TABLE biosync_reports 
ADD COLUMN IF NOT EXISTS file_count INTEGER DEFAULT 0;

-- 10. Create a function to update file count in reports
CREATE OR REPLACE FUNCTION update_report_file_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE biosync_reports 
        SET file_count = (
            SELECT COUNT(*) 
            FROM biosync_uploaded_files 
            WHERE report_id = NEW.report_id
        )
        WHERE id = NEW.report_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE biosync_reports 
        SET file_count = (
            SELECT COUNT(*) 
            FROM biosync_uploaded_files 
            WHERE report_id = OLD.report_id
        )
        WHERE id = OLD.report_id;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

-- 11. Create triggers for file count updates
DROP TRIGGER IF EXISTS update_file_count_on_insert ON biosync_uploaded_files;
CREATE TRIGGER update_file_count_on_insert
    AFTER INSERT ON biosync_uploaded_files
    FOR EACH ROW
    EXECUTE FUNCTION update_report_file_count();

DROP TRIGGER IF EXISTS update_file_count_on_delete ON biosync_uploaded_files;
CREATE TRIGGER update_file_count_on_delete
    AFTER DELETE ON biosync_uploaded_files
    FOR EACH ROW
    EXECUTE FUNCTION update_report_file_count();

-- 12. Test the setup
-- Insert a test record to verify everything works
INSERT INTO biosync_uploaded_files (
    report_id,
    patient_email,
    file_type,
    file_name,
    file_path,
    file_size,
    mime_type,
    uploaded_by,
    metadata
) VALUES (
    'test-setup-' || gen_random_uuid()::text,
    'test@example.com',
    'test',
    'test-file.txt',
    'test/path/test-file.txt',
    1024,
    'text/plain',
    'SQL Setup Test',
    '{"test": true}'::jsonb
);

-- Check if the test record was inserted
SELECT COUNT(*) as test_record_count FROM biosync_uploaded_files WHERE uploaded_by = 'SQL Setup Test';

-- Clean up test record
DELETE FROM biosync_uploaded_files WHERE uploaded_by = 'SQL Setup Test';

-- Final message
SELECT 'BioSync uploads database setup completed successfully!' as status;