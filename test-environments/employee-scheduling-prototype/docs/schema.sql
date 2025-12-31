-- Employee Scheduling System Database Schema
-- This is the proposed schema for when we integrate into the main system

-- Extend existing staff table with additional fields
ALTER TABLE staff ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE staff ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(100);
ALTER TABLE staff ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(20);
ALTER TABLE staff ADD COLUMN IF NOT EXISTS emergency_contact_relationship VARCHAR(50);
ALTER TABLE staff ADD COLUMN IF NOT EXISTS default_location VARCHAR(50);
ALTER TABLE staff ADD COLUMN IF NOT EXISTS hire_date DATE;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS employment_type VARCHAR(20) CHECK (employment_type IN ('full-time', 'part-time', 'contractor'));

-- Staff wage information (sensitive - separate table for security)
CREATE TABLE IF NOT EXISTS staff_wages (
    id SERIAL PRIMARY KEY,
    staff_id INTEGER REFERENCES staff(id) ON DELETE CASCADE UNIQUE,
    hourly_rate DECIMAL(10,2),
    salary DECIMAL(10,2),
    pay_type VARCHAR(20) CHECK (pay_type IN ('hourly', 'salary')),
    effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    notes TEXT,
    created_by INTEGER REFERENCES staff(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Staff availability patterns (recurring weekly schedule)
CREATE TABLE IF NOT EXISTS staff_availability (
    id SERIAL PRIMARY KEY,
    staff_id INTEGER REFERENCES staff(id) ON DELETE CASCADE,
    day_of_week INTEGER CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday, 6=Saturday
    start_time TIME,
    end_time TIME,
    is_available BOOLEAN DEFAULT true,
    location VARCHAR(50), -- Specific location preference for this day
    effective_date DATE DEFAULT CURRENT_DATE,
    end_date DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(staff_id, day_of_week, effective_date)
);

-- Shifts (the actual work periods to be filled)
CREATE TABLE IF NOT EXISTS shifts (
    id SERIAL PRIMARY KEY,
    location VARCHAR(50) NOT NULL,
    start_datetime TIMESTAMP NOT NULL,
    end_datetime TIMESTAMP NOT NULL,
    role_required VARCHAR(50), -- e.g., 'chiropractor', 'massage_therapist', 'front_desk'
    service_type VARCHAR(50), -- e.g., 'chiropractic', 'massage', 'IV therapy'
    min_staff INTEGER DEFAULT 1,
    max_staff INTEGER,
    notes TEXT,
    is_recurring BOOLEAN DEFAULT false,
    recurrence_pattern JSONB, -- For future: {"type": "weekly", "days": [1,3,5], "end_date": "2025-12-31"}
    created_by INTEGER REFERENCES staff(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Shift assignments (which employee works which shift)
CREATE TABLE IF NOT EXISTS shift_assignments (
    id SERIAL PRIMARY KEY,
    shift_id INTEGER REFERENCES shifts(id) ON DELETE CASCADE,
    staff_id INTEGER REFERENCES staff(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'working', 'completed', 'no-show', 'cancelled')),
    check_in_time TIMESTAMP,
    check_out_time TIMESTAMP,
    actual_hours_worked DECIMAL(4,2),
    notes TEXT,
    assigned_by INTEGER REFERENCES staff(id),
    assigned_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(shift_id, staff_id)
);

-- Time off requests
CREATE TABLE IF NOT EXISTS time_off_requests (
    id SERIAL PRIMARY KEY,
    staff_id INTEGER REFERENCES staff(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    request_type VARCHAR(20) CHECK (request_type IN ('vacation', 'sick', 'personal', 'unpaid', 'other')),
    reason TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied', 'cancelled')),
    hours_requested DECIMAL(5,2), -- Total hours being requested off
    approved_by INTEGER REFERENCES staff(id),
    approved_at TIMESTAMP,
    denial_reason TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Shift swap requests
CREATE TABLE IF NOT EXISTS shift_swap_requests (
    id SERIAL PRIMARY KEY,
    from_assignment_id INTEGER REFERENCES shift_assignments(id) ON DELETE CASCADE,
    to_staff_id INTEGER REFERENCES staff(id) ON DELETE CASCADE,
    reason TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied', 'cancelled')),
    approved_by INTEGER REFERENCES staff(id),
    approved_at TIMESTAMP,
    denial_reason TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Schedule templates (for recurring patterns)
CREATE TABLE IF NOT EXISTS schedule_templates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    location VARCHAR(50),
    template_data JSONB NOT NULL, -- Stores the full template structure
    is_active BOOLEAN DEFAULT true,
    created_by INTEGER REFERENCES staff(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Staff certifications/training (for scheduling qualified staff)
CREATE TABLE IF NOT EXISTS staff_certifications (
    id SERIAL PRIMARY KEY,
    staff_id INTEGER REFERENCES staff(id) ON DELETE CASCADE,
    certification_name VARCHAR(100) NOT NULL,
    certification_type VARCHAR(50), -- 'license', 'certification', 'training'
    issued_date DATE,
    expiry_date DATE,
    issuing_organization VARCHAR(100),
    certification_number VARCHAR(50),
    document_url TEXT, -- Link to uploaded certificate
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Schedule change log (audit trail)
CREATE TABLE IF NOT EXISTS schedule_change_log (
    id SERIAL PRIMARY KEY,
    table_name VARCHAR(50) NOT NULL,
    record_id INTEGER NOT NULL,
    action VARCHAR(20) NOT NULL, -- 'create', 'update', 'delete'
    old_values JSONB,
    new_values JSONB,
    changed_by INTEGER REFERENCES staff(id),
    changed_at TIMESTAMP DEFAULT NOW(),
    reason TEXT
);

-- Create indexes for performance
CREATE INDEX idx_shifts_datetime ON shifts(start_datetime, end_datetime);
CREATE INDEX idx_shifts_location ON shifts(location);
CREATE INDEX idx_shift_assignments_staff ON shift_assignments(staff_id);
CREATE INDEX idx_shift_assignments_status ON shift_assignments(status);
CREATE INDEX idx_time_off_requests_staff ON time_off_requests(staff_id);
CREATE INDEX idx_time_off_requests_dates ON time_off_requests(start_date, end_date);
CREATE INDEX idx_time_off_requests_status ON time_off_requests(status);
CREATE INDEX idx_staff_availability_staff ON staff_availability(staff_id);
CREATE INDEX idx_schedule_change_log_table_record ON schedule_change_log(table_name, record_id);

-- Create views for common queries

-- View: Current week schedule
CREATE OR REPLACE VIEW current_week_schedule AS
SELECT 
    s.id as shift_id,
    s.location,
    s.start_datetime,
    s.end_datetime,
    s.role_required,
    sa.staff_id,
    st.full_name as staff_name,
    sa.status,
    EXTRACT(hour FROM (s.end_datetime - s.start_datetime)) as scheduled_hours
FROM shifts s
LEFT JOIN shift_assignments sa ON s.id = sa.shift_id
LEFT JOIN staff st ON sa.staff_id = st.id
WHERE s.start_datetime >= date_trunc('week', CURRENT_DATE)
  AND s.start_datetime < date_trunc('week', CURRENT_DATE) + interval '1 week'
ORDER BY s.start_datetime;

-- View: Staff hours summary
CREATE OR REPLACE VIEW staff_hours_summary AS
SELECT 
    st.id as staff_id,
    st.full_name,
    date_trunc('week', s.start_datetime) as week_start,
    COUNT(DISTINCT sa.id) as total_shifts,
    SUM(EXTRACT(hour FROM (s.end_datetime - s.start_datetime))) as scheduled_hours,
    SUM(sa.actual_hours_worked) as actual_hours
FROM staff st
LEFT JOIN shift_assignments sa ON st.id = sa.staff_id
LEFT JOIN shifts s ON sa.shift_id = s.id
WHERE sa.status IN ('scheduled', 'confirmed', 'completed')
GROUP BY st.id, st.full_name, week_start;

-- Function: Check if staff is available for a shift
CREATE OR REPLACE FUNCTION is_staff_available(
    p_staff_id INTEGER,
    p_start_datetime TIMESTAMP,
    p_end_datetime TIMESTAMP
) RETURNS BOOLEAN AS $$
DECLARE
    v_conflict_count INTEGER;
    v_time_off_count INTEGER;
BEGIN
    -- Check for conflicting shifts
    SELECT COUNT(*)
    INTO v_conflict_count
    FROM shift_assignments sa
    JOIN shifts s ON sa.shift_id = s.id
    WHERE sa.staff_id = p_staff_id
      AND sa.status NOT IN ('cancelled')
      AND s.start_datetime < p_end_datetime
      AND s.end_datetime > p_start_datetime;
    
    -- Check for time off requests
    SELECT COUNT(*)
    INTO v_time_off_count
    FROM time_off_requests
    WHERE staff_id = p_staff_id
      AND status = 'approved'
      AND start_date <= p_end_datetime::date
      AND end_date >= p_start_datetime::date;
    
    RETURN v_conflict_count = 0 AND v_time_off_count = 0;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_staff_availability_updated_at BEFORE UPDATE ON staff_availability
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shifts_updated_at BEFORE UPDATE ON shifts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shift_assignments_updated_at BEFORE UPDATE ON shift_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_time_off_requests_updated_at BEFORE UPDATE ON time_off_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) policies
ALTER TABLE staff_wages ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_off_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE shift_assignments ENABLE ROW LEVEL SECURITY;

-- Staff can only see their own wages
CREATE POLICY staff_wages_self ON staff_wages
    FOR ALL USING (staff_id = current_user_id());

-- Managers and admins can see all wages
CREATE POLICY staff_wages_managers ON staff_wages
    FOR ALL USING (current_user_role() IN ('manager', 'admin'));

-- Staff can see their own time off requests
CREATE POLICY time_off_self ON time_off_requests
    FOR SELECT USING (staff_id = current_user_id());

-- Staff can create their own time off requests
CREATE POLICY time_off_create ON time_off_requests
    FOR INSERT WITH CHECK (staff_id = current_user_id());

-- Managers can do everything with time off requests
CREATE POLICY time_off_managers ON time_off_requests
    FOR ALL USING (current_user_role() IN ('manager', 'admin'));