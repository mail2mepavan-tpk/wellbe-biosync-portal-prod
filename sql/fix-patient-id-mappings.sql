-- Fix for missing patient_id_mappings table
-- Run this if the table wasn't created in the first migration

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop table if it exists (to start fresh)
DROP TABLE IF EXISTS patient_id_mappings CASCADE;

-- Create the patient ID mapping table
CREATE TABLE patient_id_mappings (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    master_patient_id UUID NOT NULL REFERENCES master_patients(id) ON DELETE CASCADE,
    source_system VARCHAR(50) NOT NULL, -- 'appointments', 'square', 'biosync', etc.
    source_id VARCHAR(255) NOT NULL, -- The ID from the source system
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by VARCHAR(255),
    UNIQUE(source_system, source_id)
);

-- Create indexes for mapping lookups
CREATE INDEX idx_patient_id_mappings_master 
ON patient_id_mappings(master_patient_id);

CREATE INDEX idx_patient_id_mappings_source 
ON patient_id_mappings(source_system, source_id);

-- Add RLS policies for mapping table
ALTER TABLE patient_id_mappings ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Staff can view all mappings" ON patient_id_mappings;
DROP POLICY IF EXISTS "Staff can insert mappings" ON patient_id_mappings;

-- Create policies
CREATE POLICY "Staff can view all mappings" ON patient_id_mappings
FOR SELECT TO authenticated, anon
USING (true);

CREATE POLICY "Staff can insert mappings" ON patient_id_mappings
FOR INSERT TO authenticated, anon
WITH CHECK (true);

-- Add update and delete policies for completeness
CREATE POLICY "Staff can update mappings" ON patient_id_mappings
FOR UPDATE TO authenticated, anon
USING (true)
WITH CHECK (true);

CREATE POLICY "Staff can delete mappings" ON patient_id_mappings
FOR DELETE TO authenticated, anon
USING (true);

-- Verify table was created
SELECT 
    'patient_id_mappings table created successfully' as status,
    COUNT(*) as row_count
FROM patient_id_mappings;