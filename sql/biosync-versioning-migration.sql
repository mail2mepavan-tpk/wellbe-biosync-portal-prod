-- ==========================================
-- BioSync AI Reporting Protocol v1.0
-- Database Migration for Versioning Support
-- Created: August 7, 2025
-- ==========================================

-- 1. Add versioning columns to biosync_reports table
ALTER TABLE public.biosync_reports 
ADD COLUMN IF NOT EXISTS version_number INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS parent_report_id UUID REFERENCES public.biosync_reports(id),
ADD COLUMN IF NOT EXISTS version_created_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS version_created_by TEXT,
ADD COLUMN IF NOT EXISTS version_notes TEXT,
ADD COLUMN IF NOT EXISTS is_current_version BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS ai_sections JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS version_changes JSONB DEFAULT '{}';

-- Create index for version lookups
CREATE INDEX IF NOT EXISTS idx_biosync_reports_parent_id ON public.biosync_reports(parent_report_id);
CREATE INDEX IF NOT EXISTS idx_biosync_reports_version ON public.biosync_reports(parent_report_id, version_number);
CREATE INDEX IF NOT EXISTS idx_biosync_reports_current ON public.biosync_reports(is_current_version) WHERE is_current_version = true;

-- 2. Create biosync_uploaded_files table for file attachments
CREATE TABLE IF NOT EXISTS public.biosync_uploaded_files (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    report_id UUID NOT NULL REFERENCES public.biosync_reports(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size INTEGER,
    file_url TEXT NOT NULL,
    upload_type TEXT NOT NULL, -- 'blood_work', 'medical_record', 'supplement_list', 'other'
    description TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    uploaded_by TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    
    -- Analysis results
    ai_analysis TEXT,
    ai_analysis_date TIMESTAMPTZ,
    extracted_data JSONB,
    
    CONSTRAINT biosync_uploaded_files_pkey PRIMARY KEY (id)
);

-- Create indexes for file lookups
CREATE INDEX IF NOT EXISTS idx_biosync_files_report_id ON public.biosync_uploaded_files(report_id);
CREATE INDEX IF NOT EXISTS idx_biosync_files_upload_type ON public.biosync_uploaded_files(upload_type);
CREATE INDEX IF NOT EXISTS idx_biosync_files_uploaded_at ON public.biosync_uploaded_files(uploaded_at DESC);

-- 3. Create version history view for easy querying
CREATE OR REPLACE VIEW public.biosync_report_versions AS
SELECT 
    r.id,
    r.patient_name,
    r.patient_email,
    r.version_number,
    r.version_created_at,
    r.version_created_by,
    r.version_notes,
    r.is_current_version,
    r.parent_report_id,
    COALESCE(r.parent_report_id, r.id) as report_group_id,
    COUNT(*) OVER (PARTITION BY COALESCE(r.parent_report_id, r.id)) as total_versions
FROM public.biosync_reports r
ORDER BY r.version_created_at DESC;

-- 4. Create function to create new report version
CREATE OR REPLACE FUNCTION create_biosync_report_version(
    p_report_id UUID,
    p_created_by TEXT,
    p_version_notes TEXT DEFAULT NULL,
    p_changes JSONB DEFAULT '{}'
) RETURNS UUID AS $$
DECLARE
    v_new_report_id UUID;
    v_new_version_number INTEGER;
    v_parent_id UUID;
    v_original_report RECORD;
BEGIN
    -- Get the original report
    SELECT * INTO v_original_report FROM biosync_reports WHERE id = p_report_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Report not found: %', p_report_id;
    END IF;
    
    -- Determine parent ID (if this is already a version, use its parent)
    v_parent_id := COALESCE(v_original_report.parent_report_id, p_report_id);
    
    -- Get next version number
    SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_new_version_number
    FROM biosync_reports 
    WHERE parent_report_id = v_parent_id OR id = v_parent_id;
    
    -- Set all versions to not current
    UPDATE biosync_reports 
    SET is_current_version = false 
    WHERE parent_report_id = v_parent_id OR id = v_parent_id;
    
    -- Create new version
    INSERT INTO biosync_reports (
        patient_name,
        patient_email,
        patient_phone,
        form_data,
        report_html,
        report_status,
        practitioner_notes,
        location,
        program_type,
        version_number,
        parent_report_id,
        version_created_by,
        version_notes,
        is_current_version,
        ai_sections,
        version_changes
    )
    SELECT 
        patient_name,
        patient_email,
        patient_phone,
        form_data,
        report_html,
        report_status,
        practitioner_notes,
        location,
        program_type,
        v_new_version_number,
        v_parent_id,
        p_created_by,
        p_version_notes,
        true,
        COALESCE(ai_sections, '{}'),
        p_changes
    FROM biosync_reports
    WHERE id = p_report_id
    RETURNING id INTO v_new_report_id;
    
    -- Copy files from previous version
    INSERT INTO biosync_uploaded_files (
        report_id,
        file_name,
        file_type,
        file_size,
        file_url,
        upload_type,
        description,
        uploaded_by,
        metadata,
        ai_analysis,
        ai_analysis_date,
        extracted_data
    )
    SELECT 
        v_new_report_id,
        file_name,
        file_type,
        file_size,
        file_url,
        upload_type,
        description,
        uploaded_by,
        metadata,
        ai_analysis,
        ai_analysis_date,
        extracted_data
    FROM biosync_uploaded_files
    WHERE report_id = p_report_id;
    
    RETURN v_new_report_id;
END;
$$ LANGUAGE plpgsql;

-- 5. Create function to compare versions
CREATE OR REPLACE FUNCTION compare_biosync_versions(
    p_version1_id UUID,
    p_version2_id UUID
) RETURNS TABLE (
    field_name TEXT,
    version1_value TEXT,
    version2_value TEXT,
    has_changed BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    WITH v1 AS (
        SELECT * FROM biosync_reports WHERE id = p_version1_id
    ),
    v2 AS (
        SELECT * FROM biosync_reports WHERE id = p_version2_id
    )
    SELECT 
        'Report HTML' as field_name,
        v1.report_html as version1_value,
        v2.report_html as version2_value,
        v1.report_html IS DISTINCT FROM v2.report_html as has_changed
    FROM v1, v2
    UNION ALL
    SELECT 
        'Practitioner Notes',
        v1.practitioner_notes,
        v2.practitioner_notes,
        v1.practitioner_notes IS DISTINCT FROM v2.practitioner_notes
    FROM v1, v2
    UNION ALL
    SELECT 
        'AI Sections',
        v1.ai_sections::text,
        v2.ai_sections::text,
        v1.ai_sections IS DISTINCT FROM v2.ai_sections
    FROM v1, v2;
END;
$$ LANGUAGE plpgsql;

-- 6. Update existing reports to have version 1
UPDATE public.biosync_reports 
SET version_number = 1,
    is_current_version = true
WHERE version_number IS NULL;

-- 7. Add RLS policies for new table
ALTER TABLE public.biosync_uploaded_files ENABLE ROW LEVEL SECURITY;

-- Allow staff to view all files
CREATE POLICY "Staff can view biosync files" ON public.biosync_uploaded_files
    FOR SELECT
    TO authenticated
    USING (
        auth.jwt() ->> 'role' IN ('admin', 'provider', 'staff')
    );

-- Allow staff to insert files
CREATE POLICY "Staff can upload biosync files" ON public.biosync_uploaded_files
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.jwt() ->> 'role' IN ('admin', 'provider', 'staff')
    );

-- Allow staff to update their own files
CREATE POLICY "Staff can update biosync files" ON public.biosync_uploaded_files
    FOR UPDATE
    TO authenticated
    USING (
        auth.jwt() ->> 'role' IN ('admin', 'provider', 'staff')
    );

-- Allow admin to delete files
CREATE POLICY "Admin can delete biosync files" ON public.biosync_uploaded_files
    FOR DELETE
    TO authenticated
    USING (
        auth.jwt() ->> 'role' = 'admin'
    );

-- 8. Add helpful comments
COMMENT ON COLUMN public.biosync_reports.version_number IS 'Version number of this report (1, 2, 3, etc.)';
COMMENT ON COLUMN public.biosync_reports.parent_report_id IS 'UUID of the original report if this is a version';
COMMENT ON COLUMN public.biosync_reports.is_current_version IS 'True if this is the latest version';
COMMENT ON COLUMN public.biosync_reports.ai_sections IS 'JSON object storing AI-generated sections separately';
COMMENT ON COLUMN public.biosync_reports.version_changes IS 'JSON object documenting what changed in this version';
COMMENT ON TABLE public.biosync_uploaded_files IS 'Stores files uploaded for BioSync reports (blood work, medical records, etc.)';

-- ==========================================
-- Migration Complete
-- Run this script in Supabase SQL Editor
-- ==========================================