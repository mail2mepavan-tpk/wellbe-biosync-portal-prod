-- Merge Staff Tables Migration
-- This script merges the 'staff' and 'staff_members' tables into one unified system
-- Run this in Supabase SQL Editor

-- Step 1: Backup existing data (just in case)
CREATE TABLE IF NOT EXISTS staff_backup AS SELECT * FROM staff;
CREATE TABLE IF NOT EXISTS staff_members_backup AS SELECT * FROM staff_members;

-- Step 2: Add missing columns to staff_members table (which will become our main table)
ALTER TABLE staff_members 
ADD COLUMN IF NOT EXISTS specializations JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS services JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS locations TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS commission_rate DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS color VARCHAR(7) DEFAULT '#3E5B3D',
ADD COLUMN IF NOT EXISTS booking_buffer_minutes INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS max_daily_appointments INTEGER,
ADD COLUMN IF NOT EXISTS advance_booking_days INTEGER DEFAULT 90,
ADD COLUMN IF NOT EXISTS cancellation_notice_hours INTEGER DEFAULT 24;

-- Step 3: Migrate data from staff table to staff_members
UPDATE staff_members sm
SET 
    specializations = COALESCE(s.specializations, '[]'),
    services = COALESCE(s.assigned_services, '[]'),
    locations = ARRAY[COALESCE(sm.location, 'Birmingham')],
    color = COALESCE(s.color, '#3E5B3D')
FROM staff s
WHERE LOWER(TRIM(sm.email)) = LOWER(TRIM(s.email))
   OR (LOWER(TRIM(sm.first_name)) = LOWER(TRIM(s.first_name)) 
       AND LOWER(TRIM(sm.last_name)) = LOWER(TRIM(s.last_name)));

-- Step 4: Insert any staff that exist only in 'staff' table
INSERT INTO staff_members (
    first_name, 
    last_name, 
    email, 
    phone, 
    role,
    location,
    is_active,
    specializations,
    services,
    color,
    created_at,
    updated_at
)
SELECT 
    s.first_name,
    s.last_name,
    s.email,
    s.phone,
    COALESCE(s.role, 'Practitioner'),
    'Birmingham', -- default location
    s.is_active,
    COALESCE(s.specializations, '[]'),
    COALESCE(s.assigned_services, '[]'),
    COALESCE(s.color, '#3E5B3D'),
    s.created_at,
    s.updated_at
FROM staff s
WHERE NOT EXISTS (
    SELECT 1 FROM staff_members sm 
    WHERE LOWER(TRIM(sm.email)) = LOWER(TRIM(s.email))
       OR (LOWER(TRIM(sm.first_name)) = LOWER(TRIM(s.first_name)) 
           AND LOWER(TRIM(sm.last_name)) = LOWER(TRIM(s.last_name)))
);

-- Step 5: Create staff availability table for scheduling
CREATE TABLE IF NOT EXISTS staff_availability (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    staff_member_id UUID NOT NULL REFERENCES staff_members(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0=Sunday, 6=Saturday
    location VARCHAR(100) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(staff_member_id, day_of_week, location)
);

-- Step 6: Create staff time off table
CREATE TABLE IF NOT EXISTS staff_time_off (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    staff_member_id UUID NOT NULL REFERENCES staff_members(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason VARCHAR(255),
    is_approved BOOLEAN DEFAULT false,
    approved_by UUID REFERENCES staff_members(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 7: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_staff_members_email ON staff_members(email);
CREATE INDEX IF NOT EXISTS idx_staff_members_location ON staff_members(location);
CREATE INDEX IF NOT EXISTS idx_staff_members_active ON staff_members(is_active);
CREATE INDEX IF NOT EXISTS idx_staff_availability_staff ON staff_availability(staff_member_id);
CREATE INDEX IF NOT EXISTS idx_staff_time_off_staff ON staff_time_off(staff_member_id);
CREATE INDEX IF NOT EXISTS idx_staff_time_off_dates ON staff_time_off(start_date, end_date);

-- Step 8: Update appointments table to use staff_members
-- First, add a new column for the migration
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS staff_member_id UUID REFERENCES staff_members(id);

-- Update existing appointments to link to staff_members
UPDATE appointments a
SET staff_member_id = sm.id
FROM staff_members sm
WHERE LOWER(TRIM(a.provider)) = LOWER(TRIM(sm.first_name || ' ' || sm.last_name))
   OR LOWER(TRIM(a.provider)) = LOWER(TRIM(sm.first_name));

-- Step 9: Create a view for backward compatibility
CREATE OR REPLACE VIEW staff AS
SELECT 
    id,
    first_name,
    last_name,
    email,
    phone,
    role,
    location,
    is_active,
    specializations,
    services as assigned_services,
    color,
    created_at,
    updated_at
FROM staff_members;

-- Step 10: Grant permissions
GRANT ALL ON staff_members TO authenticated;
GRANT ALL ON staff_availability TO authenticated;
GRANT ALL ON staff_time_off TO authenticated;
GRANT ALL ON staff TO authenticated;

-- Step 11: Add RLS policies
ALTER TABLE staff_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_time_off ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies (adjust based on your needs)
CREATE POLICY "Staff can view all availability" ON staff_availability
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Staff can manage availability" ON staff_availability
    FOR ALL TO authenticated USING (true);

CREATE POLICY "Staff can view time off" ON staff_time_off
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Staff can request time off" ON staff_time_off
    FOR INSERT TO authenticated 
    WITH CHECK (auth.uid()::text IN (SELECT id::text FROM staff_members));

CREATE POLICY "Managers can approve time off" ON staff_time_off
    FOR UPDATE TO authenticated USING (true);

-- Step 12: Add triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_staff_availability_updated_at 
    BEFORE UPDATE ON staff_availability 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_staff_time_off_updated_at 
    BEFORE UPDATE ON staff_time_off 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Migration complete!
-- The 'staff' table is now a view pointing to 'staff_members'
-- All existing code using 'staff' table will continue to work
-- New code should use 'staff_members' directly