-- ==========================================
-- BIOSYNC VERSIONED REPORTING SYSTEM SCHEMA
-- Version: 1.0
-- Date: 2025-08-07
-- ==========================================
-- This implements the complete versioned reporting system
-- for BioSync AI clinical reports with full audit trail

-- First, let's update the existing biosync_reports table to support versioning
ALTER TABLE public.biosync_reports 
ADD COLUMN IF NOT EXISTS version_number INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS parent_report_id UUID REFERENCES biosync_reports(id),
ADD COLUMN IF NOT EXISTS is_current_version BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS version_created_by TEXT,
ADD COLUMN IF NOT EXISTS version_reason TEXT,
ADD COLUMN IF NOT EXISTS ai_sections JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS previous_version_id UUID REFERENCES biosync_reports(id),
ADD COLUMN IF NOT EXISTS version_changes JSONB DEFAULT '{}';

-- Create index for version lookups
CREATE INDEX IF NOT EXISTS idx_biosync_reports_versions 
ON biosync_reports(patient_id, version_number);

CREATE INDEX IF NOT EXISTS idx_biosync_reports_parent 
ON biosync_reports(parent_report_id);

-- Table for uploaded files (labs, images, documents)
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
    ai_analysis_status TEXT DEFAULT 'pending' CHECK (ai_analysis_status IN ('pending', 'processing', 'completed', 'failed')),
    ai_analysis_result JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Index for file lookups
CREATE INDEX IF NOT EXISTS idx_uploaded_files_report 
ON biosync_uploaded_files(report_id);

CREATE INDEX IF NOT EXISTS idx_uploaded_files_patient 
ON biosync_uploaded_files(patient_id);

-- Table for AI-generated sections (optional, for granular tracking)
CREATE TABLE IF NOT EXISTS public.biosync_ai_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID REFERENCES biosync_reports(id) ON DELETE CASCADE,
    section_type TEXT NOT NULL,
    section_title TEXT,
    section_content TEXT,
    section_data JSONB,
    generated_by TEXT,
    ai_model TEXT DEFAULT 'claude-3-haiku',
    prompt_used TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    position INTEGER DEFAULT 0
);

-- Create a view for easy version history querying
CREATE OR REPLACE VIEW biosync_report_versions AS
SELECT 
    r.id,
    r.patient_id,
    r.patient_name,
    r.version_number,
    r.is_current_version,
    r.created_at as version_created_at,
    r.version_created_by,
    r.version_reason,
    r.parent_report_id,
    p.patient_name as parent_patient_name,
    p.version_number as parent_version,
    COUNT(f.id) as file_count,
    COUNT(s.id) as ai_section_count
FROM biosync_reports r
LEFT JOIN biosync_reports p ON r.parent_report_id = p.id
LEFT JOIN biosync_uploaded_files f ON r.id = f.report_id
LEFT JOIN biosync_ai_sections s ON r.id = s.report_id
GROUP BY r.id, r.patient_id, r.patient_name, r.version_number, 
         r.is_current_version, r.created_at, r.version_created_by, 
         r.version_reason, r.parent_report_id, p.patient_name, p.version_number
ORDER BY r.patient_id, r.version_number DESC;

-- Function to create a new version of a report
CREATE OR REPLACE FUNCTION create_report_version(
    p_parent_report_id UUID,
    p_created_by TEXT,
    p_reason TEXT
) RETURNS UUID AS $$
DECLARE
    v_new_report_id UUID;
    v_parent_report RECORD;
    v_new_version INTEGER;
BEGIN
    -- Get parent report details
    SELECT * INTO v_parent_report 
    FROM biosync_reports 
    WHERE id = p_parent_report_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Parent report not found';
    END IF;
    
    -- Calculate new version number
    SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_new_version
    FROM biosync_reports
    WHERE patient_id = v_parent_report.patient_id;
    
    -- Set all previous versions to not current
    UPDATE biosync_reports 
    SET is_current_version = false 
    WHERE patient_id = v_parent_report.patient_id;
    
    -- Create new version
    INSERT INTO biosync_reports (
        submission_id,
        patient_id,
        patient_name,
        patient_email,
        patient_phone,
        form_data,
        report_html,
        report_status,
        version_number,
        parent_report_id,
        is_current_version,
        version_created_by,
        version_reason,
        previous_version_id,
        ai_sections
    ) 
    SELECT 
        submission_id,
        patient_id,
        patient_name,
        patient_email,
        patient_phone,
        form_data,
        report_html,
        'generated',
        v_new_version,
        id,
        true,
        p_created_by,
        p_reason,
        id,
        ai_sections
    FROM biosync_reports
    WHERE id = p_parent_report_id
    RETURNING id INTO v_new_report_id;
    
    RETURN v_new_report_id;
END;
$$ LANGUAGE plpgsql;

-- Function to compare two report versions
CREATE OR REPLACE FUNCTION compare_report_versions(
    p_report_id_1 UUID,
    p_report_id_2 UUID
) RETURNS JSONB AS $$
DECLARE
    v_report_1 RECORD;
    v_report_2 RECORD;
    v_changes JSONB;
BEGIN
    SELECT * INTO v_report_1 FROM biosync_reports WHERE id = p_report_id_1;
    SELECT * INTO v_report_2 FROM biosync_reports WHERE id = p_report_id_2;
    
    v_changes = jsonb_build_object(
        'version_1', jsonb_build_object(
            'id', v_report_1.id,
            'version', v_report_1.version_number,
            'created_at', v_report_1.created_at,
            'created_by', v_report_1.version_created_by
        ),
        'version_2', jsonb_build_object(
            'id', v_report_2.id,
            'version', v_report_2.version_number,
            'created_at', v_report_2.created_at,
            'created_by', v_report_2.version_created_by
        ),
        'form_data_changed', v_report_1.form_data IS DISTINCT FROM v_report_2.form_data,
        'report_html_changed', v_report_1.report_html IS DISTINCT FROM v_report_2.report_html,
        'ai_sections_changed', v_report_1.ai_sections IS DISTINCT FROM v_report_2.ai_sections,
        'practitioner_notes_changed', v_report_1.practitioner_notes IS DISTINCT FROM v_report_2.practitioner_notes
    );
    
    RETURN v_changes;
END;
$$ LANGUAGE plpgsql;

-- Update existing reports to have version 1
UPDATE biosync_reports 
SET version_number = 1, is_current_version = true 
WHERE version_number IS NULL;

-- Grant permissions
GRANT ALL ON biosync_uploaded_files TO authenticated;
GRANT ALL ON biosync_ai_sections TO authenticated;
GRANT SELECT ON biosync_report_versions TO authenticated;

-- Row Level Security
ALTER TABLE biosync_uploaded_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE biosync_ai_sections ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Staff can view all files" ON biosync_uploaded_files
    FOR SELECT USING (true);

CREATE POLICY "Staff can upload files" ON biosync_uploaded_files
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Staff can update files" ON biosync_uploaded_files
    FOR UPDATE USING (true);

CREATE POLICY "Staff can view all AI sections" ON biosync_ai_sections
    FOR SELECT USING (true);

CREATE POLICY "Staff can create AI sections" ON biosync_ai_sections
    FOR INSERT WITH CHECK (true);