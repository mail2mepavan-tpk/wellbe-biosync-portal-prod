-- Add raw_data column to patient_forms table for debugging FormJot submissions
-- This will help us see exactly what data is being received

-- Add the column if it doesn't exist
ALTER TABLE patient_forms 
ADD COLUMN IF NOT EXISTS raw_data JSONB;

-- Add a comment to describe the column
COMMENT ON COLUMN patient_forms.raw_data IS 'Original raw form data as received, used for debugging form submissions';

-- Update the view to include raw_data
CREATE OR REPLACE VIEW patient_forms_view AS
SELECT 
    pf.*,
    mp.client_id,
    mp.first_name,
    mp.last_name,
    mp.email,
    mp.phone,
    mp.first_name || ' ' || mp.last_name as patient_name
FROM patient_forms pf
JOIN master_patients mp ON mp.id = pf.patient_id
ORDER BY pf.submitted_at DESC;