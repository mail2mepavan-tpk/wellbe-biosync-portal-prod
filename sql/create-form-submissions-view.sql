-- Create unified form submissions view for dashboard alerts
-- This view combines all three form submission tables with consistent columns

CREATE OR REPLACE VIEW form_submissions_view AS 

-- Patient Forms (general intake forms)
SELECT 
    pf.id,
    'patient_forms' as form_type,
    pf.submitted_at as created_at,
    COALESCE(mp.first_name || ' ' || mp.last_name, 'Unknown Patient') as patient_name,
    mp.email as patient_email,
    mp.phone as patient_phone,
    pf.form_type as specific_form_type,
    pf.status,
    mp.preferred_location as location
FROM patient_forms pf
JOIN master_patients mp ON pf.patient_id = mp.id

UNION ALL

-- BioSync Reports (health assessments)
SELECT 
    br.id,
    'biosync' as form_type, 
    br.created_at,
    br.patient_name,
    br.patient_email,
    br.patient_phone,
    'BioSync Health Assessment' as specific_form_type,
    br.report_status as status,
    br.location
FROM biosync_reports br
WHERE br.archived = FALSE

UNION ALL

-- Total Transformation Intakes (12-week programs)  
SELECT
    tti.id,
    'tt_intake' as form_type,
    tti.created_at, 
    COALESCE(mp.first_name || ' ' || mp.last_name, 'Unknown Patient') as patient_name,
    mp.email as patient_email,
    mp.phone as patient_phone,
    'Total Transformation Intake' as specific_form_type,
    tti.processing_status as status,
    mp.preferred_location as location
FROM tt_intakes tti
JOIN master_patients mp ON tti.patient_id = mp.id

ORDER BY created_at DESC;

-- Grant access to view (adjust roles as needed)
GRANT SELECT ON form_submissions_view TO anon;
GRANT SELECT ON form_submissions_view TO authenticated;

-- Create index on created_at for efficient polling
CREATE INDEX IF NOT EXISTS idx_patient_forms_submitted_at ON patient_forms(submitted_at);
CREATE INDEX IF NOT EXISTS idx_biosync_reports_created_at ON biosync_reports(created_at);
CREATE INDEX IF NOT EXISTS idx_tt_intakes_created_at ON tt_intakes(created_at);