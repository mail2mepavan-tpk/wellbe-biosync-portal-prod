-- Phase 1: Add master_patient_id fields to all relevant tables
-- This migration adds master_patient_id without breaking existing functionality

-- 1. Add to appointments table
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS master_patient_id UUID 
REFERENCES master_patients(id) ON DELETE SET NULL;

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_appointments_master_patient_id 
ON appointments(master_patient_id);

-- Add comment
COMMENT ON COLUMN appointments.master_patient_id IS 
'Reference to master_patients.id - single source of truth for patient identity';

-- 2. Add to patient_check_ins table (if exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' 
               AND table_name = 'patient_check_ins') THEN
        ALTER TABLE patient_check_ins 
        ADD COLUMN IF NOT EXISTS master_patient_id UUID 
        REFERENCES master_patients(id) ON DELETE SET NULL;
        
        CREATE INDEX IF NOT EXISTS idx_patient_check_ins_master_patient_id 
        ON patient_check_ins(master_patient_id);
    END IF;
END $$;

-- 3. Add to biosync_reports table
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' 
               AND table_name = 'biosync_reports') THEN
        ALTER TABLE biosync_reports 
        ADD COLUMN IF NOT EXISTS master_patient_id UUID 
        REFERENCES master_patients(id) ON DELETE SET NULL;
        
        CREATE INDEX IF NOT EXISTS idx_biosync_reports_master_patient_id 
        ON biosync_reports(master_patient_id);
    END IF;
END $$;

-- 4. Add to billing_inquiries table
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' 
               AND table_name = 'billing_inquiries') THEN
        ALTER TABLE billing_inquiries 
        ADD COLUMN IF NOT EXISTS master_patient_id UUID 
        REFERENCES master_patients(id) ON DELETE SET NULL;
        
        CREATE INDEX IF NOT EXISTS idx_billing_inquiries_master_patient_id 
        ON billing_inquiries(master_patient_id);
    END IF;
END $$;

-- 5. Create a patient ID mapping table for transition period
CREATE TABLE IF NOT EXISTS patient_id_mappings (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    master_patient_id UUID NOT NULL REFERENCES master_patients(id) ON DELETE CASCADE,
    source_system VARCHAR(50) NOT NULL, -- 'appointments', 'square', 'biosync', etc.
    source_id VARCHAR(255) NOT NULL, -- The ID from the source system
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by VARCHAR(255),
    UNIQUE(source_system, source_id)
);

-- Create indexes for mapping lookups
CREATE INDEX IF NOT EXISTS idx_patient_id_mappings_master 
ON patient_id_mappings(master_patient_id);

CREATE INDEX IF NOT EXISTS idx_patient_id_mappings_source 
ON patient_id_mappings(source_system, source_id);

-- Add RLS policies for mapping table
ALTER TABLE patient_id_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view all mappings" ON patient_id_mappings
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Staff can insert mappings" ON patient_id_mappings
FOR INSERT TO authenticated
WITH CHECK (true);

-- 6. Create helper function to get master patient ID
CREATE OR REPLACE FUNCTION get_master_patient_id(
    p_identifier VARCHAR,
    p_identifier_type VARCHAR DEFAULT 'auto' -- 'phone', 'email', 'client_id', 'legacy_id', 'auto'
) RETURNS UUID AS $$
DECLARE
    v_master_patient_id UUID;
    v_cleaned_phone VARCHAR;
BEGIN
    -- Clean phone number if needed
    v_cleaned_phone := regexp_replace(p_identifier, '[^0-9]', '', 'g');
    
    -- Try different lookup strategies based on type
    IF p_identifier_type = 'auto' THEN
        -- Try email first (most unique)
        SELECT id INTO v_master_patient_id
        FROM master_patients
        WHERE LOWER(email) = LOWER(p_identifier)
        LIMIT 1;
        
        -- Try phone if email didn't work
        IF v_master_patient_id IS NULL AND length(v_cleaned_phone) >= 10 THEN
            SELECT id INTO v_master_patient_id
            FROM master_patients
            WHERE phone = v_cleaned_phone
            LIMIT 1;
        END IF;
        
        -- Try client_id
        IF v_master_patient_id IS NULL THEN
            SELECT id INTO v_master_patient_id
            FROM master_patients
            WHERE client_id = p_identifier
            LIMIT 1;
        END IF;
        
        -- Try legacy_id
        IF v_master_patient_id IS NULL THEN
            SELECT id INTO v_master_patient_id
            FROM master_patients
            WHERE legacy_id = p_identifier
            LIMIT 1;
        END IF;
    ELSE
        -- Direct lookup based on specified type
        CASE p_identifier_type
            WHEN 'phone' THEN
                SELECT id INTO v_master_patient_id
                FROM master_patients
                WHERE phone = v_cleaned_phone
                LIMIT 1;
            WHEN 'email' THEN
                SELECT id INTO v_master_patient_id
                FROM master_patients
                WHERE LOWER(email) = LOWER(p_identifier)
                LIMIT 1;
            WHEN 'client_id' THEN
                SELECT id INTO v_master_patient_id
                FROM master_patients
                WHERE client_id = p_identifier
                LIMIT 1;
            WHEN 'legacy_id' THEN
                SELECT id INTO v_master_patient_id
                FROM master_patients
                WHERE legacy_id = p_identifier
                LIMIT 1;
        END CASE;
    END IF;
    
    RETURN v_master_patient_id;
END;
$$ LANGUAGE plpgsql;

-- Add comment
COMMENT ON FUNCTION get_master_patient_id IS 
'Helper function to lookup master patient ID by various identifiers';