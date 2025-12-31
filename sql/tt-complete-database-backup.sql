-- Total Transformation Complete Database Backup
-- Created: August 19, 2025
-- This file contains all SQL needed to recreate the TT system database

-- ============================================
-- 1. MASTER PATIENTS TABLE (if not exists)
-- ============================================
CREATE TABLE IF NOT EXISTS master_patients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id TEXT UNIQUE NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    date_of_birth DATE,
    gender TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    insurance_provider TEXT,
    insurance_id TEXT,
    primary_location TEXT,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    metadata JSONB DEFAULT '{}'::jsonb,
    -- TT specific fields
    tt_enrollment_date DATE,
    tt_status TEXT,
    tt_completion_date DATE,
    tt_notes TEXT
);

-- ============================================
-- 2. TT INTAKES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS tt_intakes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    form_data JSONB NOT NULL,
    submission_date TIMESTAMPTZ DEFAULT now(),
    source TEXT DEFAULT 'direct',
    status TEXT DEFAULT 'active',
    version INTEGER DEFAULT 1,
    is_current BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    created_by TEXT,
    notes TEXT
);

-- ============================================
-- 3. TT WEEKLY PLANS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS tt_weekly_plans (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    intake_id UUID REFERENCES tt_intakes(id),
    week_number INTEGER NOT NULL CHECK (week_number BETWEEN 1 AND 12),
    plan_data JSONB NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT now(),
    created_by TEXT DEFAULT 'ai-generator',
    reviewed_at TIMESTAMPTZ,
    reviewed_by TEXT,
    notes TEXT,
    UNIQUE(patient_id, week_number)
);

-- ============================================
-- 4. TT FOLLOW UPS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS tt_follow_ups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    plan_id UUID REFERENCES tt_weekly_plans(id),
    week_number INTEGER NOT NULL,
    form_data JSONB NOT NULL,
    submission_date TIMESTAMPTZ DEFAULT now(),
    token_used TEXT,
    status TEXT DEFAULT 'active'
);

-- ============================================
-- 5. TT DOCUMENTS TABLE (FIXED 2025-08-19)
-- ============================================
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

-- ============================================
-- 6. TT FOLLOW UP TOKENS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS tt_follow_up_tokens (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    plan_id UUID NOT NULL REFERENCES tt_weekly_plans(id),
    token TEXT UNIQUE NOT NULL,
    week_number INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    is_used BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- ============================================
-- 7. TT AUDIT LOG TABLE
-- ============================================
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

-- ============================================
-- 8. TT NOTES AUDIT TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS tt_notes_audit (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    notes TEXT,
    changed_by TEXT NOT NULL,
    changed_at TIMESTAMPTZ DEFAULT now(),
    operation TEXT NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE'))
);

-- ============================================
-- 9. CREATE ALL INDEXES
-- ============================================

-- Intakes indexes
CREATE INDEX IF NOT EXISTS idx_tt_intakes_patient ON tt_intakes(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_intakes_date ON tt_intakes(submission_date DESC);
CREATE INDEX IF NOT EXISTS idx_tt_intakes_current ON tt_intakes(is_current) WHERE is_current = true;

-- Weekly plans indexes
CREATE INDEX IF NOT EXISTS idx_tt_plans_patient ON tt_weekly_plans(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_plans_week ON tt_weekly_plans(week_number);
CREATE INDEX IF NOT EXISTS idx_tt_plans_status ON tt_weekly_plans(status);

-- Follow-ups indexes
CREATE INDEX IF NOT EXISTS idx_tt_followups_patient ON tt_follow_ups(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_followups_plan ON tt_follow_ups(plan_id);
CREATE INDEX IF NOT EXISTS idx_tt_followups_week ON tt_follow_ups(week_number);

-- Documents indexes
CREATE INDEX IF NOT EXISTS idx_tt_documents_patient ON tt_documents(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_intake ON tt_documents(intake_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_plan ON tt_documents(plan_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_active ON tt_documents(is_active);
CREATE INDEX IF NOT EXISTS idx_tt_documents_type ON tt_documents(upload_type);
CREATE INDEX IF NOT EXISTS idx_tt_documents_uploaded ON tt_documents(uploaded_at DESC);

-- Tokens indexes
CREATE INDEX IF NOT EXISTS idx_tt_tokens_patient ON tt_follow_up_tokens(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_tokens_token ON tt_follow_up_tokens(token);
CREATE INDEX IF NOT EXISTS idx_tt_tokens_unused ON tt_follow_up_tokens(is_used) WHERE is_used = false;

-- Audit log indexes
CREATE INDEX IF NOT EXISTS idx_tt_audit_log_patient ON tt_audit_log(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_audit_log_action ON tt_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_tt_audit_log_created ON tt_audit_log(created_at DESC);

-- ============================================
-- 10. ENABLE ROW LEVEL SECURITY
-- ============================================
ALTER TABLE tt_intakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_weekly_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_follow_up_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_notes_audit ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 11. CREATE RLS POLICIES
-- ============================================

-- Since we use service key, create permissive policies
CREATE POLICY "Allow all operations on tt_intakes" ON tt_intakes
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on tt_weekly_plans" ON tt_weekly_plans
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on tt_follow_ups" ON tt_follow_ups
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on tt_documents" ON tt_documents
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on tt_follow_up_tokens" ON tt_follow_up_tokens
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on tt_audit_log" ON tt_audit_log
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on tt_notes_audit" ON tt_notes_audit
    FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- 12. CREATE STORAGE BUCKET
-- ============================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'tt-documents', 
    'tt-documents', 
    true,
    52428800,  -- 50MB limit
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];

-- ============================================
-- 13. STORAGE POLICIES
-- ============================================
-- Drop existing policies
DROP POLICY IF EXISTS "Public read access" ON storage.objects;
DROP POLICY IF EXISTS "Service role can upload" ON storage.objects;
DROP POLICY IF EXISTS "Service role can update" ON storage.objects;
DROP POLICY IF EXISTS "Service role can delete" ON storage.objects;

-- Create new policies
CREATE POLICY "Public read access" ON storage.objects
    FOR SELECT USING (bucket_id = 'tt-documents');

CREATE POLICY "Service role can upload" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'tt-documents');

CREATE POLICY "Service role can update" ON storage.objects
    FOR UPDATE USING (bucket_id = 'tt-documents');

CREATE POLICY "Service role can delete" ON storage.objects
    FOR DELETE USING (bucket_id = 'tt-documents');

-- ============================================
-- 14. HELPER FUNCTIONS
-- ============================================

-- Function to create a new intake version
CREATE OR REPLACE FUNCTION create_tt_intake_version(
    p_patient_id UUID,
    p_form_data JSONB,
    p_created_by TEXT,
    p_notes TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    v_new_id UUID;
    v_new_version INTEGER;
BEGIN
    -- Get next version number
    SELECT COALESCE(MAX(version), 0) + 1 INTO v_new_version
    FROM tt_intakes
    WHERE patient_id = p_patient_id;
    
    -- Set all existing versions to not current
    UPDATE tt_intakes 
    SET is_current = false 
    WHERE patient_id = p_patient_id;
    
    -- Insert new version
    INSERT INTO tt_intakes (
        patient_id,
        form_data,
        version,
        is_current,
        created_by,
        notes
    ) VALUES (
        p_patient_id,
        p_form_data,
        v_new_version,
        true,
        p_created_by,
        p_notes
    ) RETURNING id INTO v_new_id;
    
    RETURN v_new_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 15. VERIFICATION QUERIES
-- ============================================
-- Run these to verify the setup

-- Check all tables exist
SELECT 
    'Tables Created' as check_type,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = 'tt_intakes') as tt_intakes,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = 'tt_weekly_plans') as tt_weekly_plans,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = 'tt_follow_ups') as tt_follow_ups,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = 'tt_documents') as tt_documents,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = 'tt_follow_up_tokens') as tt_tokens,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = 'tt_audit_log') as tt_audit;

-- Check storage bucket
SELECT * FROM storage.buckets WHERE id = 'tt-documents';

-- Check recent activity
SELECT 
    'Recent Intakes' as data_type,
    COUNT(*) as count
FROM tt_intakes
WHERE submission_date > now() - interval '7 days'
UNION ALL
SELECT 
    'Recent Documents' as data_type,
    COUNT(*) as count
FROM tt_documents
WHERE uploaded_at > now() - interval '7 days'
UNION ALL
SELECT 
    'Active Plans' as data_type,
    COUNT(*) as count
FROM tt_weekly_plans
WHERE status = 'active';

-- ============================================
-- END OF TT DATABASE BACKUP
-- ============================================