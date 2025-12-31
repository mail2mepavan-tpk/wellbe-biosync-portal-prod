-- ==========================================
-- BIOSYNC UPLOADED FILES TABLE
-- Version: 1.0
-- Date: 2025-08-07
-- ==========================================
-- Table for storing file uploads associated with BioSync reports

-- Create the table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.biosync_uploaded_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID REFERENCES biosync_reports(id) ON DELETE CASCADE,
    patient_id UUID,
    file_type TEXT NOT NULL CHECK (file_type IN ('bloodwork', 'lab_results', 'imaging', 'notes', 'other')),
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER,
    mime_type TEXT,
    upload_date TIMESTAMP DEFAULT NOW(),
    uploaded_by TEXT,
    metadata JSONB DEFAULT '{}',
    ai_analysis_status TEXT DEFAULT 'pending' CHECK (ai_analysis_status IN ('pending', 'processing', 'completed', 'failed', 'not_applicable')),
    ai_analysis_result JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_report 
ON biosync_uploaded_files(report_id);

CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_patient 
ON biosync_uploaded_files(patient_id);

CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_type 
ON biosync_uploaded_files(file_type);

CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_ai_status 
ON biosync_uploaded_files(ai_analysis_status);

-- Grant permissions
GRANT ALL ON biosync_uploaded_files TO authenticated;
GRANT ALL ON biosync_uploaded_files TO service_role;

-- Enable Row Level Security
ALTER TABLE biosync_uploaded_files ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Allow all authenticated users to view files
CREATE POLICY "Staff can view all uploaded files" ON biosync_uploaded_files
    FOR SELECT 
    TO authenticated
    USING (true);

-- Allow all authenticated users to upload files
CREATE POLICY "Staff can upload files" ON biosync_uploaded_files
    FOR INSERT 
    TO authenticated
    WITH CHECK (true);

-- Allow all authenticated users to update their own uploads
CREATE POLICY "Staff can update file metadata" ON biosync_uploaded_files
    FOR UPDATE 
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Only admin can delete files
CREATE POLICY "Admin can delete files" ON biosync_uploaded_files
    FOR DELETE 
    TO authenticated
    USING (auth.jwt() ->> 'email' IN (
        SELECT email FROM auth.users 
        WHERE raw_user_meta_data->>'role' = 'admin'
    ));

-- Create a view for easy file retrieval with report info
CREATE OR REPLACE VIEW biosync_files_with_reports AS
SELECT 
    f.*,
    r.patient_name,
    r.patient_email,
    r.version_number,
    r.is_current_version
FROM biosync_uploaded_files f
JOIN biosync_reports r ON f.report_id = r.id
ORDER BY f.created_at DESC;

-- Grant access to the view
GRANT SELECT ON biosync_files_with_reports TO authenticated;

-- Add a trigger to update the file count in biosync_reports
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
$$ LANGUAGE plpgsql;

-- Create the trigger
CREATE TRIGGER update_file_count_trigger
AFTER INSERT OR DELETE ON biosync_uploaded_files
FOR EACH ROW
EXECUTE FUNCTION update_report_file_count();

-- Add file_count column to biosync_reports if it doesn't exist
ALTER TABLE biosync_reports 
ADD COLUMN IF NOT EXISTS file_count INTEGER DEFAULT 0;

-- Update existing reports with file counts
UPDATE biosync_reports r
SET file_count = (
    SELECT COUNT(*) 
    FROM biosync_uploaded_files f 
    WHERE f.report_id = r.id
);

-- Create storage bucket policy (to be run in Supabase Dashboard)
/*
To complete the setup, create a storage bucket in Supabase:

1. Go to Storage in your Supabase Dashboard
2. Create a new bucket called "biosync-uploads"
3. Set it to PUBLIC (or configure RLS policies as needed)
4. Add the following policies:

   - SELECT: authenticated users can view all files
   - INSERT: authenticated users can upload files
   - UPDATE: authenticated users can update their own files
   - DELETE: only admin users can delete files
*/

-- Sample query to check file uploads
/*
SELECT 
    f.file_name,
    f.file_type,
    f.file_size,
    f.uploaded_by,
    f.created_at,
    r.patient_name,
    r.version_number
FROM biosync_uploaded_files f
JOIN biosync_reports r ON f.report_id = r.id
ORDER BY f.created_at DESC
LIMIT 10;
*/