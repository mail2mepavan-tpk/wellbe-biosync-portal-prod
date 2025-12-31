-- Family Relationships Tables for Be Well LifeStyle Centers
-- Created: October 13, 2025
-- Purpose: Enable linking family members in master patient database

-- Create family relationships table
CREATE TABLE IF NOT EXISTS master_patient_relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    related_patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    relationship_type TEXT NOT NULL,  -- parent, child, spouse, sibling, guardian, POA
    is_primary_contact BOOLEAN DEFAULT false,
    is_emergency_contact BOOLEAN DEFAULT false,
    can_receive_communications BOOLEAN DEFAULT false,
    can_make_decisions BOOLEAN DEFAULT false,
    relationship_start_date DATE DEFAULT CURRENT_DATE,
    relationship_end_date DATE,
    legal_documentation_on_file BOOLEAN DEFAULT false,
    documentation_type TEXT,  -- guardianship, POA, custody agreement
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_by TEXT,
    
    -- Prevent duplicate relationships
    CONSTRAINT unique_patient_relationship UNIQUE (patient_id, related_patient_id),
    -- Prevent self-relationships
    CONSTRAINT no_self_relationship CHECK (patient_id != related_patient_id)
);

-- Create family groups table
CREATE TABLE IF NOT EXISTS master_patient_family_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_group_id TEXT UNIQUE NOT NULL,  -- BWF-YYYY-XXXXX format
    family_name TEXT,
    primary_household_id UUID REFERENCES master_patients(id),
    household_phone TEXT,
    household_email TEXT,
    household_address TEXT,
    household_city TEXT,
    household_state TEXT,
    household_zip TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_by TEXT
);

-- Add family_group_id to master_patients
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS family_group_id TEXT REFERENCES master_patient_family_groups(family_group_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_relationships_patient_id ON master_patient_relationships(patient_id);
CREATE INDEX IF NOT EXISTS idx_relationships_related_patient_id ON master_patient_relationships(related_patient_id);
CREATE INDEX IF NOT EXISTS idx_relationships_type ON master_patient_relationships(relationship_type);
CREATE INDEX IF NOT EXISTS idx_patients_family_group ON master_patients(family_group_id);

-- Create a view for easy family member queries
CREATE OR REPLACE VIEW family_members_view AS
SELECT 
    p1.id AS patient_id,
    p1.first_name || ' ' || p1.last_name AS patient_name,
    p2.id AS related_patient_id,
    p2.first_name || ' ' || p2.last_name AS related_patient_name,
    r.relationship_type,
    r.is_primary_contact,
    r.is_emergency_contact,
    r.can_receive_communications,
    r.can_make_decisions,
    r.legal_documentation_on_file
FROM master_patient_relationships r
JOIN master_patients p1 ON r.patient_id = p1.id
JOIN master_patients p2 ON r.related_patient_id = p2.id
WHERE r.relationship_end_date IS NULL OR r.relationship_end_date > CURRENT_DATE;

-- Function to create reciprocal relationships
CREATE OR REPLACE FUNCTION create_reciprocal_relationship()
RETURNS TRIGGER AS $$
BEGIN
    -- Map relationship types to their reciprocals
    IF NEW.relationship_type = 'parent' THEN
        INSERT INTO master_patient_relationships (
            patient_id, related_patient_id, relationship_type,
            created_at, created_by
        ) VALUES (
            NEW.related_patient_id, NEW.patient_id, 'child',
            NEW.created_at, NEW.created_by
        ) ON CONFLICT DO NOTHING;
    ELSIF NEW.relationship_type = 'child' THEN
        INSERT INTO master_patient_relationships (
            patient_id, related_patient_id, relationship_type,
            created_at, created_by
        ) VALUES (
            NEW.related_patient_id, NEW.patient_id, 'parent',
            NEW.created_at, NEW.created_by
        ) ON CONFLICT DO NOTHING;
    ELSIF NEW.relationship_type = 'spouse' THEN
        INSERT INTO master_patient_relationships (
            patient_id, related_patient_id, relationship_type,
            created_at, created_by
        ) VALUES (
            NEW.related_patient_id, NEW.patient_id, 'spouse',
            NEW.created_at, NEW.created_by
        ) ON CONFLICT DO NOTHING;
    ELSIF NEW.relationship_type = 'sibling' THEN
        INSERT INTO master_patient_relationships (
            patient_id, related_patient_id, relationship_type,
            created_at, created_by
        ) VALUES (
            NEW.related_patient_id, NEW.patient_id, 'sibling',
            NEW.created_at, NEW.created_by
        ) ON CONFLICT DO NOTHING;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for reciprocal relationships
CREATE TRIGGER create_reciprocal_relationship_trigger
AFTER INSERT ON master_patient_relationships
FOR EACH ROW
EXECUTE FUNCTION create_reciprocal_relationship();

-- Row Level Security policies
ALTER TABLE master_patient_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_patient_family_groups ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to view relationships
CREATE POLICY "View all relationships" ON master_patient_relationships
    FOR SELECT
    USING (true);

-- Allow staff to manage relationships
CREATE POLICY "Staff can manage relationships" ON master_patient_relationships
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- Allow all authenticated users to view family groups
CREATE POLICY "View all family groups" ON master_patient_family_groups
    FOR SELECT
    USING (true);

-- Allow staff to manage family groups
CREATE POLICY "Staff can manage family groups" ON master_patient_family_groups
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- Sample relationship types for reference
COMMENT ON TABLE master_patient_relationships IS 'Tracks family and legal relationships between patients. Relationship types include: parent, child, spouse, sibling, guardian, power_of_attorney, caregiver';

-- Function to generate family group ID
CREATE OR REPLACE FUNCTION generate_family_group_id()
RETURNS TEXT AS $$
DECLARE
    new_id TEXT;
    year_part TEXT;
    seq_num INT;
BEGIN
    year_part := EXTRACT(YEAR FROM NOW())::TEXT;
    
    -- Get the next sequence number for this year
    SELECT COALESCE(MAX(SUBSTRING(family_group_id FROM 10 FOR 5)::INT), 0) + 1
    INTO seq_num
    FROM master_patient_family_groups
    WHERE family_group_id LIKE 'BWF-' || year_part || '-%';
    
    new_id := 'BWF-' || year_part || '-' || LPAD(seq_num::TEXT, 5, '0');
    
    RETURN new_id;
END;
$$ LANGUAGE plpgsql;