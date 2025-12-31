-- ENHANCED STAFF MANAGEMENT SYSTEM DATABASE SCHEMA
-- Date: October 9, 2025
-- Purpose: Support therapists, management, admin, general employees with full calendar and services integration

-- 1. CREATE EMPLOYEE TYPES TABLE
CREATE TABLE IF NOT EXISTS employee_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type_name TEXT UNIQUE NOT NULL CHECK (type_name IN ('therapist', 'management', 'admin', 'general')),
    description TEXT,
    permissions JSONB DEFAULT '{}'::jsonb,
    can_provide_services BOOLEAN DEFAULT false,
    can_schedule_appointments BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default employee types
INSERT INTO employee_types (type_name, description, can_provide_services, can_schedule_appointments, permissions) VALUES
('therapist', 'Licensed healthcare practitioners who provide services to patients', true, true, '{"calendar_access": true, "patient_records": true, "service_provision": true}'),
('management', 'Administrative oversight and business management roles', false, true, '{"full_access": true, "staff_management": true, "financial_reports": true}'),
('admin', 'Front desk, scheduling, and general administrative support', false, true, '{"calendar_access": true, "patient_checkin": true, "basic_records": true}'),
('general', 'Support staff, maintenance, and other non-clinical roles', false, false, '{"basic_access": true}')
ON CONFLICT (type_name) DO NOTHING;

-- 2. EXTEND EXISTING STAFF TABLE
ALTER TABLE staff 
ADD COLUMN IF NOT EXISTS employee_type_id UUID REFERENCES employee_types(id),
ADD COLUMN IF NOT EXISTS license_number TEXT,
ADD COLUMN IF NOT EXISTS license_expiry DATE,
ADD COLUMN IF NOT EXISTS specializations TEXT[],
ADD COLUMN IF NOT EXISTS availability_schedule JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS hire_date DATE,
ADD COLUMN IF NOT EXISTS department TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS emergency_contact TEXT,
ADD COLUMN IF NOT EXISTS notes TEXT,
ADD COLUMN IF NOT EXISTS is_calendar_visible BOOLEAN DEFAULT true;

-- 3. CREATE STAFF-SERVICES ASSOCIATION TABLE
CREATE TABLE IF NOT EXISTS staff_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID REFERENCES staff(id) ON DELETE CASCADE,
    service_code TEXT REFERENCES master_services(service_code) ON DELETE CASCADE,
    is_primary BOOLEAN DEFAULT false,
    certification_level TEXT CHECK (certification_level IN ('certified', 'expert', 'training', 'licensed')),
    can_schedule BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure unique staff-service combinations
CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_services_unique ON staff_services(staff_id, service_code);

-- 4. ENHANCE MASTER SERVICES TABLE
ALTER TABLE master_services 
ADD COLUMN IF NOT EXISTS default_duration_minutes INTEGER DEFAULT 60,
ADD COLUMN IF NOT EXISTS requires_license BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS required_certifications TEXT[],
ADD COLUMN IF NOT EXISTS locations TEXT[] DEFAULT ARRAY['Birmingham', 'Berkley', 'UWM'],
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS booking_settings JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'General',
ADD COLUMN IF NOT EXISTS price_range TEXT,
ADD COLUMN IF NOT EXISTS description_long TEXT;

-- 5. CREATE SERVICE PRICING TABLE
CREATE TABLE IF NOT EXISTS service_pricing (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_code TEXT REFERENCES master_services(service_code) ON DELETE CASCADE,
    location TEXT NOT NULL,
    price_cents INTEGER NOT NULL,
    duration_minutes INTEGER NOT NULL,
    effective_date DATE DEFAULT CURRENT_DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. CREATE STAFF AVAILABILITY TABLE
CREATE TABLE IF NOT EXISTS staff_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID REFERENCES staff(id) ON DELETE CASCADE,
    day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0=Sunday, 6=Saturday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    location TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. CREATE STAFF TIME OFF TABLE
CREATE TABLE IF NOT EXISTS staff_time_off (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID REFERENCES staff(id) ON DELETE CASCADE,
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    reason TEXT,
    type TEXT DEFAULT 'vacation' CHECK (type IN ('vacation', 'sick', 'personal', 'training', 'other')),
    approved_by UUID REFERENCES staff(id),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. UPDATE APPOINTMENTS TABLE TO LINK TO STAFF
-- First check if appointments table exists and has the columns we need
DO $$
BEGIN
    -- Add staff_id column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'staff_id') THEN
        ALTER TABLE appointments ADD COLUMN staff_id UUID REFERENCES staff(id);
    END IF;
    
    -- Add backup_staff_id column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'backup_staff_id') THEN
        ALTER TABLE appointments ADD COLUMN backup_staff_id UUID REFERENCES staff(id);
    END IF;
    
    -- Add service_duration column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'service_duration') THEN
        ALTER TABLE appointments ADD COLUMN service_duration INTEGER;
    END IF;
END
$$;

-- 9. PAYROLL AND SCHEDULING FOUNDATION TABLES
CREATE TABLE IF NOT EXISTS pay_periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    pay_date DATE,
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'processing', 'paid', 'closed')),
    created_by UUID REFERENCES staff(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timesheet_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID REFERENCES staff(id) ON DELETE CASCADE,
    pay_period_id UUID REFERENCES pay_periods(id),
    date DATE NOT NULL,
    clock_in TIMESTAMPTZ,
    clock_out TIMESTAMPTZ,
    break_minutes INTEGER DEFAULT 0,
    hours_worked DECIMAL(5,2),
    hourly_rate DECIMAL(10,2),
    total_pay DECIMAL(10,2),
    appointment_id UUID REFERENCES appointments(id),
    notes TEXT,
    approved_by UUID REFERENCES staff(id),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS staff_schedule (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID REFERENCES staff(id) ON DELETE CASCADE,
    scheduled_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    location TEXT,
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'missed', 'covered', 'cancelled')),
    created_by UUID REFERENCES staff(id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. CREATE INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_staff_employee_type ON staff(employee_type_id);
CREATE INDEX IF NOT EXISTS idx_staff_services_staff ON staff_services(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_services_service ON staff_services(service_code);
CREATE INDEX IF NOT EXISTS idx_staff_availability_staff ON staff_availability(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_availability_day ON staff_availability(day_of_week);
CREATE INDEX IF NOT EXISTS idx_appointments_staff ON appointments(staff_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_staff_period ON timesheet_entries(staff_id, pay_period_id);
CREATE INDEX IF NOT EXISTS idx_staff_schedule_date ON staff_schedule(scheduled_date);

-- 11. CREATE UPDATED_AT TRIGGERS
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to relevant tables
DROP TRIGGER IF EXISTS update_employee_types_updated_at ON employee_types;
CREATE TRIGGER update_employee_types_updated_at BEFORE UPDATE ON employee_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_staff_services_updated_at ON staff_services;
CREATE TRIGGER update_staff_services_updated_at BEFORE UPDATE ON staff_services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_service_pricing_updated_at ON service_pricing;
CREATE TRIGGER update_service_pricing_updated_at BEFORE UPDATE ON service_pricing FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 12. ROW LEVEL SECURITY POLICIES
-- Enable RLS on new tables
ALTER TABLE employee_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_time_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_schedule ENABLE ROW LEVEL SECURITY;

-- Create basic RLS policies (to be refined based on authentication system)
CREATE POLICY "Allow staff to view employee types" ON employee_types FOR SELECT USING (true);
CREATE POLICY "Allow staff to view all staff services" ON staff_services FOR SELECT USING (true);
CREATE POLICY "Allow staff to view service pricing" ON service_pricing FOR SELECT USING (true);
CREATE POLICY "Allow staff to view availability" ON staff_availability FOR SELECT USING (true);
CREATE POLICY "Allow staff to manage own availability" ON staff_availability FOR ALL USING (staff_id = auth.uid()::uuid OR auth.jwt() ->> 'role' IN ('admin', 'management'));

-- 13. INSERT SAMPLE DATA FOR EXISTING STAFF
-- Update existing staff with employee types (this will need to be run manually based on actual staff)
UPDATE staff SET employee_type_id = (SELECT id FROM employee_types WHERE type_name = 'admin') 
WHERE role = 'staff' AND employee_type_id IS NULL;

UPDATE staff SET employee_type_id = (SELECT id FROM employee_types WHERE type_name = 'management') 
WHERE role IN ('admin', 'management') AND employee_type_id IS NULL;

-- 14. CREATE HELPFUL VIEWS
CREATE OR REPLACE VIEW staff_with_types AS
SELECT 
    s.*,
    et.type_name as employee_type,
    et.description as type_description,
    et.can_provide_services,
    et.can_schedule_appointments
FROM staff s
LEFT JOIN employee_types et ON s.employee_type_id = et.id;

CREATE OR REPLACE VIEW therapist_services AS
SELECT 
    s.id as staff_id,
    s.full_name,
    s.email,
    ss.service_code,
    ms.service_name,
    ss.is_primary,
    ss.certification_level,
    ms.category as service_category
FROM staff s
JOIN employee_types et ON s.employee_type_id = et.id
JOIN staff_services ss ON s.id = ss.staff_id
JOIN master_services ms ON ss.service_code = ms.service_code
WHERE et.type_name = 'therapist' AND s.is_active = true;

-- 15. COMMENTS FOR DOCUMENTATION
COMMENT ON TABLE employee_types IS 'Defines the different types of employees (therapist, management, admin, general)';
COMMENT ON TABLE staff_services IS 'Associates staff members with the services they can provide';
COMMENT ON TABLE staff_availability IS 'Defines when staff members are available to work';
COMMENT ON TABLE staff_time_off IS 'Tracks staff vacation, sick time, and other time off requests';
COMMENT ON TABLE timesheet_entries IS 'Foundation for future payroll system - tracks work hours';
COMMENT ON TABLE staff_schedule IS 'Foundation for future scheduling system - planned work schedules';

-- Completion message
SELECT 'Enhanced Staff Management Schema Created Successfully!' as status,
       'Tables: employee_types, staff_services, staff_availability, staff_time_off, pay_periods, timesheet_entries, staff_schedule' as created_tables,
       'Ready for Phase 2: Staff Management Interface' as next_step;