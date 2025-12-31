-- Create patient_forms table to store all patient intake forms
CREATE TABLE IF NOT EXISTS patient_forms (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES master_patients(id) ON DELETE CASCADE,
    form_type VARCHAR(100) NOT NULL, -- e.g., 'blood_urine_consent', 'new_patient_intake', etc.
    form_data JSONB NOT NULL, -- Stores all form fields as JSON
    uploaded_files JSONB, -- Array of uploaded file info
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status VARCHAR(50) DEFAULT 'completed', -- completed, pending, rejected
    reviewed_by VARCHAR(255),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_patient_forms_patient_id ON patient_forms(patient_id);
CREATE INDEX idx_patient_forms_form_type ON patient_forms(form_type);
CREATE INDEX idx_patient_forms_submitted_at ON patient_forms(submitted_at DESC);
CREATE INDEX idx_patient_forms_status ON patient_forms(status);

-- Enable RLS
ALTER TABLE patient_forms ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Staff can view all forms" ON patient_forms
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Staff can update forms" ON patient_forms
    FOR UPDATE
    TO authenticated
    USING (true);

CREATE POLICY "Service role has full access" ON patient_forms
    TO service_role
    USING (true);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_patient_forms_updated_at 
    BEFORE UPDATE ON patient_forms
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create view for easy querying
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

-- Grant permissions
GRANT SELECT ON patient_forms_view TO authenticated;

-- Sample query to get all forms for a patient
-- SELECT * FROM patient_forms_view WHERE patient_id = 'xxx' ORDER BY submitted_at DESC;

-- Sample query to get all consent forms
-- SELECT * FROM patient_forms_view WHERE form_type = 'blood_urine_consent' ORDER BY submitted_at DESC;