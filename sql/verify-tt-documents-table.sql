-- Verify TT Documents Table and Fix if Missing
-- Run this to ensure the tt_documents table exists and has proper structure

-- Check if table exists
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'tt_documents'
) as table_exists;

-- If not exists, create it
CREATE TABLE IF NOT EXISTS tt_documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    intake_id UUID REFERENCES tt_intakes(id),
    plan_id UUID REFERENCES tt_weekly_plans(id),
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size BIGINT,
    file_url TEXT,
    upload_type TEXT NOT NULL CHECK (upload_type IN ('blood_work', 'medical_record', 'supplement_list', 'progress_photo', 'other')),
    description TEXT,
    uploaded_by TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ DEFAULT now(),
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_tt_documents_patient ON tt_documents(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_intake ON tt_documents(intake_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_plan ON tt_documents(plan_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_active ON tt_documents(is_active);
CREATE INDEX IF NOT EXISTS idx_tt_documents_type ON tt_documents(upload_type);
CREATE INDEX IF NOT EXISTS idx_tt_documents_uploaded ON tt_documents(uploaded_at DESC);

-- Enable Row Level Security
ALTER TABLE tt_documents ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Staff can view all documents" ON tt_documents;
DROP POLICY IF EXISTS "Staff can insert documents" ON tt_documents;
DROP POLICY IF EXISTS "Admin can update documents" ON tt_documents;
DROP POLICY IF EXISTS "Admin can delete documents" ON tt_documents;

-- Create RLS policies (allow all for now since we use service key)
CREATE POLICY "Anyone can view documents" ON tt_documents
    FOR SELECT USING (true);

CREATE POLICY "Anyone can insert documents" ON tt_documents
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update documents" ON tt_documents
    FOR UPDATE USING (true);

CREATE POLICY "Anyone can delete documents" ON tt_documents
    FOR DELETE USING (true);

-- Verify the table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'tt_documents'
ORDER BY ordinal_position;

-- Check for any existing documents
SELECT 
    COUNT(*) as total_documents,
    COUNT(DISTINCT patient_id) as unique_patients,
    COUNT(CASE WHEN upload_type = 'blood_work' THEN 1 END) as blood_work_uploads,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_documents
FROM tt_documents;

-- Show recent uploads
SELECT 
    d.id,
    d.file_name,
    d.upload_type,
    d.uploaded_at,
    d.uploaded_by,
    p.first_name || ' ' || p.last_name as patient_name,
    p.client_id
FROM tt_documents d
JOIN master_patients p ON d.patient_id = p.id
ORDER BY d.uploaded_at DESC
LIMIT 10;