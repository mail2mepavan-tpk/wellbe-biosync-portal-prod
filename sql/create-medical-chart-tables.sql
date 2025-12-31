-- Medical Chart System Database Tables for Be Well LifeStyle Centers
-- Created: October 14, 2025
-- Purpose: Store comprehensive patient medical information

-- 1. Patient Chart Notes Table
CREATE TABLE IF NOT EXISTS patient_chart_notes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id TEXT NOT NULL,
    visit_date DATE NOT NULL,
    note_text TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Patient Medications Table
CREATE TABLE IF NOT EXISTS patient_medications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id TEXT NOT NULL,
    medication_text TEXT NOT NULL,
    added_by TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Patient Peptides Table
CREATE TABLE IF NOT EXISTS patient_peptides (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id TEXT NOT NULL,
    peptide_text TEXT NOT NULL,
    added_by TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Patient Supplements Table
CREATE TABLE IF NOT EXISTS patient_supplements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id TEXT NOT NULL,
    supplement_text TEXT NOT NULL,
    added_by TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Patient Medical Conditions Table
CREATE TABLE IF NOT EXISTS patient_conditions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id TEXT NOT NULL,
    condition_text TEXT NOT NULL,
    added_by TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Patient Surgeries Table
CREATE TABLE IF NOT EXISTS patient_surgeries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id TEXT NOT NULL,
    surgery_text TEXT NOT NULL,
    added_by TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_chart_notes_patient_id ON patient_chart_notes(patient_id);
CREATE INDEX IF NOT EXISTS idx_chart_notes_visit_date ON patient_chart_notes(visit_date);
CREATE INDEX IF NOT EXISTS idx_medications_patient_id ON patient_medications(patient_id);
CREATE INDEX IF NOT EXISTS idx_medications_active ON patient_medications(is_active);
CREATE INDEX IF NOT EXISTS idx_peptides_patient_id ON patient_peptides(patient_id);
CREATE INDEX IF NOT EXISTS idx_peptides_active ON patient_peptides(is_active);
CREATE INDEX IF NOT EXISTS idx_supplements_patient_id ON patient_supplements(patient_id);
CREATE INDEX IF NOT EXISTS idx_supplements_active ON patient_supplements(is_active);
CREATE INDEX IF NOT EXISTS idx_conditions_patient_id ON patient_conditions(patient_id);
CREATE INDEX IF NOT EXISTS idx_conditions_active ON patient_conditions(is_active);
CREATE INDEX IF NOT EXISTS idx_surgeries_patient_id ON patient_surgeries(patient_id);
CREATE INDEX IF NOT EXISTS idx_surgeries_active ON patient_surgeries(is_active);

-- Enable Row Level Security (RLS) for all tables
ALTER TABLE patient_chart_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_peptides ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_supplements ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_surgeries ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (allow all operations for now, can be restricted later)
CREATE POLICY "Allow all operations on patient_chart_notes" ON patient_chart_notes FOR ALL USING (true);
CREATE POLICY "Allow all operations on patient_medications" ON patient_medications FOR ALL USING (true);
CREATE POLICY "Allow all operations on patient_peptides" ON patient_peptides FOR ALL USING (true);
CREATE POLICY "Allow all operations on patient_supplements" ON patient_supplements FOR ALL USING (true);
CREATE POLICY "Allow all operations on patient_conditions" ON patient_conditions FOR ALL USING (true);
CREATE POLICY "Allow all operations on patient_surgeries" ON patient_surgeries FOR ALL USING (true);

-- Add helpful comments
COMMENT ON TABLE patient_chart_notes IS 'Stores clinical chart notes by visit date';
COMMENT ON TABLE patient_medications IS 'Tracks current patient medications';
COMMENT ON TABLE patient_peptides IS 'Records peptide therapies and protocols';
COMMENT ON TABLE patient_supplements IS 'Manages supplement regimens';
COMMENT ON TABLE patient_conditions IS 'Maintains medical conditions and diagnoses';
COMMENT ON TABLE patient_surgeries IS 'Records surgical history';