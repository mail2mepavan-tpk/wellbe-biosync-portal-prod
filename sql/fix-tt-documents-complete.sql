-- Complete Fix for TT Documents Upload System
-- Run this to ensure blood work uploads work properly

-- 1. Create tt_documents table if it doesn't exist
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

-- 2. Create indexes
CREATE INDEX IF NOT EXISTS idx_tt_documents_patient ON tt_documents(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_intake ON tt_documents(intake_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_plan ON tt_documents(plan_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_active ON tt_documents(is_active);
CREATE INDEX IF NOT EXISTS idx_tt_documents_type ON tt_documents(upload_type);
CREATE INDEX IF NOT EXISTS idx_tt_documents_uploaded ON tt_documents(uploaded_at DESC);

-- 3. Enable Row Level Security
ALTER TABLE tt_documents ENABLE ROW LEVEL SECURITY;

-- 4. Drop existing policies
DROP POLICY IF EXISTS "Staff can view all documents" ON tt_documents;
DROP POLICY IF EXISTS "Staff can insert documents" ON tt_documents;
DROP POLICY IF EXISTS "Admin can update documents" ON tt_documents;
DROP POLICY IF EXISTS "Admin can delete documents" ON tt_documents;
DROP POLICY IF EXISTS "Anyone can view documents" ON tt_documents;
DROP POLICY IF EXISTS "Anyone can insert documents" ON tt_documents;
DROP POLICY IF EXISTS "Anyone can update documents" ON tt_documents;
DROP POLICY IF EXISTS "Anyone can delete documents" ON tt_documents;

-- 5. Create permissive policies (since we use service key)
CREATE POLICY "Allow all operations on tt_documents" ON tt_documents
    FOR ALL USING (true) WITH CHECK (true);

-- 6. Create audit log table if missing
CREATE TABLE IF NOT EXISTS tt_audit_log (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id),
    entity_type TEXT,
    entity_id UUID,
    action TEXT NOT NULL,
    details JSONB DEFAULT '{}'::jsonb,
    performed_by TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create index for audit log
CREATE INDEX IF NOT EXISTS idx_tt_audit_log_patient ON tt_audit_log(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_audit_log_action ON tt_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_tt_audit_log_created ON tt_audit_log(created_at DESC);

-- 7. Create storage bucket for TT documents (if not exists)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'tt-documents', 
    'tt-documents', 
    true,  -- Public bucket for easy access
    52428800,  -- 50MB limit
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];

-- 8. Storage policies
DROP POLICY IF EXISTS "Anyone can view TT documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload TT documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update TT documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete TT documents" ON storage.objects;

-- Create permissive storage policies
CREATE POLICY "Public read access" ON storage.objects
    FOR SELECT USING (bucket_id = 'tt-documents');

CREATE POLICY "Service role can upload" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'tt-documents');

CREATE POLICY "Service role can update" ON storage.objects
    FOR UPDATE USING (bucket_id = 'tt-documents');

CREATE POLICY "Service role can delete" ON storage.objects
    FOR DELETE USING (bucket_id = 'tt-documents');

-- 9. Verify setup
SELECT 
    'Tables Created' as check_type,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = 'tt_documents') as tt_documents_exists,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = 'tt_audit_log') as tt_audit_log_exists
UNION ALL
SELECT 
    'Storage Buckets' as check_type,
    EXISTS(SELECT 1 FROM storage.buckets WHERE id = 'tt-documents') as tt_documents_bucket,
    EXISTS(SELECT 1 FROM storage.buckets WHERE id = 'public') as public_bucket
UNION ALL
SELECT 
    'Document Count' as check_type,
    COUNT(*)::BOOLEAN as has_documents,
    NULL
FROM tt_documents;

-- 10. Show recent intakes with blood work info
SELECT 
    i.id,
    p.first_name || ' ' || p.last_name as patient_name,
    p.client_id,
    i.form_data->>'bloodwork_available' as bloodwork_available,
    i.form_data->>'has_bloodwork_upload' as has_bloodwork_upload,
    i.created_at,
    COUNT(d.id) as document_count
FROM tt_intakes i
JOIN master_patients p ON i.patient_id = p.id
LEFT JOIN tt_documents d ON d.patient_id = p.id AND d.upload_type = 'blood_work'
WHERE i.created_at > now() - interval '30 days'
GROUP BY i.id, p.id, p.first_name, p.last_name, p.client_id
ORDER BY i.created_at DESC;