-- 🏥 STAFF_MASTER TABLE CREATION SCRIPT
-- Phase 1: Staff Management Unification
-- Created: 2025-11-05 10:45 AM EST
-- Purpose: Unified table combining best features from staff_users, staff_unified, and staff tables

-- Drop table if exists (for development/testing)
-- DROP TABLE IF EXISTS staff_master CASCADE;

-- Create unified staff_master table
CREATE TABLE staff_master (
    -- Primary Identity
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Core Information (unified from all systems)
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    full_name TEXT GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
    email TEXT UNIQUE NOT NULL,
    
    -- Authentication (from staff_users - CRITICAL)
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    
    -- Role System (unified from all tables)
    role TEXT NOT NULL CHECK (role IN ('admin', 'management', 'staff', 'practitioner', 'front_desk')),
    role_flags JSONB DEFAULT '{"admin":false,"management":false,"staff":false,"practitioner":false,"front_desk":false}'::jsonb,
    
    -- Professional Information
    title TEXT,
    specializations TEXT[] DEFAULT '{}',
    calendar_color TEXT DEFAULT '#9e9e9e',
    
    -- Contact Information
    phone TEXT,
    
    -- Service & Location Management (from staff_unified and staff)
    service_assignments JSONB DEFAULT '[]'::jsonb,
    locations TEXT[] DEFAULT '{}',
    availability_schedule JSONB DEFAULT '{}'::jsonb,
    
    -- System Fields
    is_active BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ,
    
    -- Migration Tracking (for debugging and rollback)
    migrated_from TEXT[] DEFAULT '{}', -- Track which source tables contributed data
    migration_notes TEXT,
    migration_timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX idx_staff_master_username ON staff_master(username);
CREATE INDEX idx_staff_master_email ON staff_master(email);
CREATE INDEX idx_staff_master_active ON staff_master(is_active);
CREATE INDEX idx_staff_master_role ON staff_master(role);
CREATE INDEX idx_staff_master_locations ON staff_master USING GIN(locations);
CREATE INDEX idx_staff_master_service_assignments ON staff_master USING GIN(service_assignments);
CREATE INDEX idx_staff_master_role_flags ON staff_master USING GIN(role_flags);

-- RLS (Row Level Security) Policies - Match existing staff_users policies
ALTER TABLE staff_master ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read all staff data
CREATE POLICY "Allow read access to all staff" ON staff_master
    FOR SELECT
    USING (true);

-- Allow admin users to modify staff data
CREATE POLICY "Allow admin to modify staff" ON staff_master
    FOR ALL
    USING (
        auth.jwt() ->> 'role' = 'admin' OR
        auth.jwt() ->> 'role' = 'service_role'
    );

-- Create trigger for updated_at timestamp
CREATE OR REPLACE FUNCTION update_staff_master_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER staff_master_updated_at
    BEFORE UPDATE ON staff_master
    FOR EACH ROW
    EXECUTE FUNCTION update_staff_master_updated_at();

-- Comments for documentation
COMMENT ON TABLE staff_master IS 'Unified staff management table combining authentication, management, and scheduling data from staff_users, staff_unified, and staff tables';
COMMENT ON COLUMN staff_master.migrated_from IS 'Array tracking which source tables contributed to this record';
COMMENT ON COLUMN staff_master.role IS 'Primary role for permissions (admin, management, staff, practitioner, front_desk)';
COMMENT ON COLUMN staff_master.role_flags IS 'Boolean flags for multiple role support, compatible with staff_unified system';
COMMENT ON COLUMN staff_master.service_assignments IS 'Complex service assignment data from staff table scheduling system';
COMMENT ON COLUMN staff_master.availability_schedule IS 'Detailed availability schedule per location from staff table';

-- Validation function to ensure data integrity
CREATE OR REPLACE FUNCTION validate_staff_master_data()
RETURNS TRIGGER AS $$
BEGIN
    -- Ensure at least first_name exists
    IF NEW.first_name IS NULL OR LENGTH(TRIM(NEW.first_name)) = 0 THEN
        RAISE EXCEPTION 'first_name cannot be empty';
    END IF;
    
    -- Ensure username is lowercase
    NEW.username = LOWER(NEW.username);
    
    -- Ensure email is lowercase
    NEW.email = LOWER(NEW.email);
    
    -- Validate role flags match primary role
    CASE NEW.role
        WHEN 'admin' THEN NEW.role_flags = jsonb_set(NEW.role_flags, '{admin}', 'true');
        WHEN 'management' THEN NEW.role_flags = jsonb_set(NEW.role_flags, '{management}', 'true');
        WHEN 'staff' THEN NEW.role_flags = jsonb_set(NEW.role_flags, '{staff}', 'true');
        WHEN 'practitioner' THEN NEW.role_flags = jsonb_set(NEW.role_flags, '{practitioner}', 'true');
        WHEN 'front_desk' THEN NEW.role_flags = jsonb_set(NEW.role_flags, '{front_desk}', 'true');
    END CASE;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER staff_master_validation
    BEFORE INSERT OR UPDATE ON staff_master
    FOR EACH ROW
    EXECUTE FUNCTION validate_staff_master_data();

-- Success message
SELECT 'staff_master table created successfully with all indexes, policies, and triggers' AS result;