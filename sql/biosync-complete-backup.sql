-- BioSync Complete Database Backup Script
-- Version 3.7.0 - August 10, 2025
-- This script creates a complete backup of all BioSync tables and data

-- =====================================================
-- STEP 1: Create backup schema if not exists
-- =====================================================
CREATE SCHEMA IF NOT EXISTS biosync_backup_20250810;

-- =====================================================
-- STEP 2: Backup all table structures
-- =====================================================

-- Backup biosync_reports table
CREATE TABLE biosync_backup_20250810.biosync_reports AS 
SELECT * FROM public.biosync_reports;

-- Backup biosync_uploaded_files table
CREATE TABLE biosync_backup_20250810.biosync_uploaded_files AS 
SELECT * FROM public.biosync_uploaded_files;

-- Backup biosync_email_verifications table
CREATE TABLE biosync_backup_20250810.biosync_email_verifications AS 
SELECT * FROM public.biosync_email_verifications;

-- Backup biosync_notes_audit table
CREATE TABLE biosync_backup_20250810.biosync_notes_audit AS 
SELECT * FROM public.biosync_notes_audit;

-- Backup biosync_patients table (if exists)
CREATE TABLE biosync_backup_20250810.biosync_patients AS 
SELECT * FROM public.biosync_patients
WHERE EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'biosync_patients'
);

-- Backup biosync_blood_work table (if exists)
CREATE TABLE biosync_backup_20250810.biosync_blood_work AS 
SELECT * FROM public.biosync_blood_work
WHERE EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'biosync_blood_work'
);

-- =====================================================
-- STEP 3: Export table definitions with constraints
-- =====================================================

-- Get CREATE TABLE statements for all BioSync tables
COMMENT ON SCHEMA biosync_backup_20250810 IS 'BioSync backup created on 2025-08-10. Original table definitions below:

-- biosync_reports
CREATE TABLE biosync_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id TEXT UNIQUE NOT NULL,
    form_data JSONB NOT NULL,
    patient_name TEXT,
    patient_email TEXT,
    patient_phone TEXT,
    location TEXT,
    services TEXT[],
    program_type TEXT,
    report_status TEXT DEFAULT ''pending'' CHECK (report_status IN (''pending'', ''processing'', ''generated'', ''failed'', ''viewed'')),
    report_html TEXT,
    report_url TEXT,
    clinical_analysis TEXT,
    practitioner_notes TEXT,
    notes_updated_by TEXT,
    notes_updated_at TIMESTAMPTZ,
    ai_sections JSONB,
    version INTEGER DEFAULT 1,
    current_version BOOLEAN DEFAULT true,
    version_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    viewed_at TIMESTAMPTZ,
    processed_at TIMESTAMPTZ
);

-- biosync_uploaded_files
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
    metadata JSONB DEFAULT ''{}'',
    uploaded_by TEXT,
    ai_analysis_status TEXT DEFAULT ''not_applicable'',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- biosync_email_verifications
CREATE TABLE biosync_email_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    submission_id TEXT,
    verification_token UUID DEFAULT gen_random_uuid(),
    gift_card_code TEXT,
    verified BOOLEAN DEFAULT false,
    verified_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL ''7 days''),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- biosync_notes_audit
CREATE TABLE biosync_notes_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID REFERENCES biosync_reports(id),
    practitioner_name TEXT,
    old_notes TEXT,
    new_notes TEXT,
    changed_at TIMESTAMPTZ DEFAULT NOW()
);';

-- =====================================================
-- STEP 4: Create indexes on backup tables
-- =====================================================

-- Recreate all indexes
CREATE INDEX idx_backup_biosync_reports_submission_id ON biosync_backup_20250810.biosync_reports(submission_id);
CREATE INDEX idx_backup_biosync_reports_created_at ON biosync_backup_20250810.biosync_reports(created_at);
CREATE INDEX idx_backup_biosync_reports_patient_email ON biosync_backup_20250810.biosync_reports(patient_email);
CREATE INDEX idx_backup_biosync_reports_report_status ON biosync_backup_20250810.biosync_reports(report_status);

CREATE INDEX idx_backup_biosync_uploaded_files_report_id ON biosync_backup_20250810.biosync_uploaded_files(report_id);
CREATE INDEX idx_backup_biosync_uploaded_files_created_at ON biosync_backup_20250810.biosync_uploaded_files(created_at);
CREATE INDEX idx_backup_biosync_uploaded_files_submission_id ON biosync_backup_20250810.biosync_uploaded_files(submission_id);

CREATE INDEX idx_backup_biosync_email_verifications_email ON biosync_backup_20250810.biosync_email_verifications(email);
CREATE INDEX idx_backup_biosync_email_verifications_token ON biosync_backup_20250810.biosync_email_verifications(verification_token);

-- =====================================================
-- STEP 5: Generate statistics
-- =====================================================

SELECT 
    'Backup Statistics for ' || NOW()::DATE AS backup_date,
    (SELECT COUNT(*) FROM biosync_backup_20250810.biosync_reports) AS reports_backed_up,
    (SELECT COUNT(*) FROM biosync_backup_20250810.biosync_uploaded_files) AS files_backed_up,
    (SELECT COUNT(*) FROM biosync_backup_20250810.biosync_email_verifications) AS emails_backed_up,
    (SELECT COUNT(*) FROM biosync_backup_20250810.biosync_notes_audit) AS audit_records_backed_up,
    pg_size_pretty(pg_total_relation_size('biosync_backup_20250810.biosync_reports')) AS reports_size,
    pg_size_pretty(pg_total_relation_size('biosync_backup_20250810.biosync_uploaded_files')) AS files_size;

-- =====================================================
-- RESTORATION INSTRUCTIONS
-- =====================================================
-- To restore from this backup:
-- 1. Rename existing tables: ALTER TABLE biosync_reports RENAME TO biosync_reports_old;
-- 2. Create new tables from backup: CREATE TABLE biosync_reports AS SELECT * FROM biosync_backup_20250810.biosync_reports;
-- 3. Recreate constraints and indexes using the definitions above
-- 4. Update sequences if needed: SELECT setval('biosync_reports_id_seq', (SELECT MAX(id) FROM biosync_reports));
-- 5. Re-enable RLS policies

-- =====================================================
-- RLS POLICIES BACKUP
-- =====================================================
COMMENT ON SCHEMA biosync_backup_20250810 IS 'RLS Policies to recreate:

-- biosync_reports policies
CREATE POLICY "Staff can view all reports" ON biosync_reports
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Staff can update reports" ON biosync_reports
    FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Only admin can delete" ON biosync_reports
    FOR DELETE TO authenticated 
    USING (auth.jwt() ->> ''role'' = ''admin'');

-- biosync_uploaded_files policies
CREATE POLICY "Allow all operations for uploads" ON biosync_uploaded_files
    FOR ALL TO public USING (true) WITH CHECK (true);

-- Enable RLS on all tables
ALTER TABLE biosync_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE biosync_uploaded_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE biosync_email_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE biosync_notes_audit ENABLE ROW LEVEL SECURITY;';

-- =====================================================
-- VERIFICATION QUERY
-- =====================================================
-- Run this to verify backup integrity:
DO $$
DECLARE
    original_count INTEGER;
    backup_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO original_count FROM public.biosync_reports;
    SELECT COUNT(*) INTO backup_count FROM biosync_backup_20250810.biosync_reports;
    
    IF original_count = backup_count THEN
        RAISE NOTICE 'Backup verified: % reports backed up successfully', backup_count;
    ELSE
        RAISE WARNING 'Backup mismatch: Original has % reports, backup has %', original_count, backup_count;
    END IF;
END $$;