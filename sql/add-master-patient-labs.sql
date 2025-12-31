-- Master Patient Labs Table Creation
-- Date: January 4, 2025
-- Purpose: Add labs/studies storage to master patient database

-- Create the labs table
CREATE TABLE IF NOT EXISTS master_patient_labs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    
    -- Lab Information
    lab_name TEXT NOT NULL, -- User-defined name like "CBC Sept 2025"
    lab_date DATE,
    lab_type TEXT DEFAULT 'blood_work', -- blood_work, imaging, other
    lab_provider TEXT, -- Quest, LabCorp, etc.
    
    -- File Storage
    file_url TEXT,
    file_name TEXT,
    file_size BIGINT,
    storage_path TEXT, -- Path in Supabase storage
    
    -- Dr. Bio Integration
    dr_bio_session_id TEXT, -- Links to Dr. Bio conversation
    dr_bio_analysis JSONB, -- Stores the AI analysis
    abnormal_findings TEXT[], -- Array of abnormal findings
    key_values JSONB, -- Key test values extracted
    
    -- Metadata
    uploaded_by TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Notes
    notes TEXT
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patient_labs_patient_id ON master_patient_labs(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_labs_lab_date ON master_patient_labs(lab_date);
CREATE INDEX IF NOT EXISTS idx_patient_labs_dr_bio_session ON master_patient_labs(dr_bio_session_id);
CREATE INDEX IF NOT EXISTS idx_patient_labs_created_at ON master_patient_labs(created_at DESC);

-- Enable RLS
ALTER TABLE master_patient_labs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view patient labs" ON master_patient_labs;
DROP POLICY IF EXISTS "Users can manage patient labs" ON master_patient_labs;

-- Create policies (matching pattern of other master_patient tables)
CREATE POLICY "Users can view patient labs" 
    ON master_patient_labs FOR SELECT 
    USING (true);

CREATE POLICY "Users can manage patient labs" 
    ON master_patient_labs FOR ALL 
    USING (true);

-- Create update trigger for updated_at
CREATE OR REPLACE FUNCTION update_master_patient_labs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_master_patient_labs_updated_at ON master_patient_labs;
CREATE TRIGGER update_master_patient_labs_updated_at
    BEFORE UPDATE ON master_patient_labs
    FOR EACH ROW
    EXECUTE FUNCTION update_master_patient_labs_updated_at();

-- Grant permissions
GRANT ALL ON master_patient_labs TO authenticated;
GRANT ALL ON master_patient_labs TO anon;

-- Add some helpful comments
COMMENT ON TABLE master_patient_labs IS 'Stores individual lab results and studies for master patients';
COMMENT ON COLUMN master_patient_labs.lab_name IS 'User-defined name for the lab (e.g., CBC Sept 2025)';
COMMENT ON COLUMN master_patient_labs.dr_bio_session_id IS 'Links to Dr. Bio chat session for AI analysis';
COMMENT ON COLUMN master_patient_labs.abnormal_findings IS 'Array of abnormal findings extracted from the lab';

-- Verification query
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'master_patient_labs'
ORDER BY ordinal_position;