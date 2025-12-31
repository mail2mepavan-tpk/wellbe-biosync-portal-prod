-- Create staff scheduling and availability system
-- Run this in Supabase SQL Editor

-- 1. Staff availability table (weekly schedules)
CREATE TABLE IF NOT EXISTS staff_availability (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    staff_id UUID REFERENCES staff_unified(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL, -- 0=Sunday, 1=Monday, etc.
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    location TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 2. Staff time off table
CREATE TABLE IF NOT EXISTS staff_time_off (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    staff_id UUID REFERENCES staff_unified(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    start_time TIME, -- NULL for all-day time off
    end_time TIME,   -- NULL for all-day time off
    reason TEXT,
    is_approved BOOLEAN DEFAULT false,
    approved_by UUID REFERENCES staff_unified(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 3. Business hours table
CREATE TABLE IF NOT EXISTS business_hours (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    location TEXT NOT NULL,
    day_of_week INTEGER NOT NULL, -- 0=Sunday, 1=Monday, etc.
    open_time TIME NOT NULL,
    close_time TIME NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_staff_availability_staff_day ON staff_availability(staff_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_staff_time_off_staff_dates ON staff_time_off(staff_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_business_hours_location_day ON business_hours(location, day_of_week);

-- Insert default business hours for all locations
INSERT INTO business_hours (location, day_of_week, open_time, close_time, is_active)
VALUES 
    -- Monday (1)
    ('Birmingham', 1, '08:00:00', '18:00:00', true),
    ('Berkley', 1, '08:00:00', '18:00:00', true),
    ('UWM', 1, '08:00:00', '18:00:00', true),
    -- Tuesday (2)
    ('Birmingham', 2, '08:00:00', '18:00:00', true),
    ('Berkley', 2, '08:00:00', '18:00:00', true),
    ('UWM', 2, '08:00:00', '18:00:00', true),
    -- Wednesday (3)
    ('Birmingham', 3, '08:00:00', '18:00:00', true),
    ('Berkley', 3, '08:00:00', '18:00:00', true),
    ('UWM', 3, '08:00:00', '18:00:00', true),
    -- Thursday (4)
    ('Birmingham', 4, '08:00:00', '18:00:00', true),
    ('Berkley', 4, '08:00:00', '18:00:00', true),
    ('UWM', 4, '08:00:00', '18:00:00', true),
    -- Friday (5)
    ('Birmingham', 5, '08:00:00', '18:00:00', true),
    ('Berkley', 5, '08:00:00', '18:00:00', true),
    ('UWM', 5, '08:00:00', '18:00:00', true),
    -- Saturday (6) - Shorter hours
    ('Birmingham', 6, '09:00:00', '16:00:00', true),
    ('Berkley', 6, '09:00:00', '16:00:00', true),
    ('UWM', 6, '09:00:00', '16:00:00', true)
ON CONFLICT DO NOTHING;

-- Insert sample availability for Carl Bailey (practitioner)
INSERT INTO staff_availability (staff_id, day_of_week, start_time, end_time, location, is_active)
SELECT 
    id as staff_id,
    generate_series(1, 5) as day_of_week, -- Monday to Friday
    '09:00:00' as start_time,
    '17:00:00' as end_time,
    'Birmingham' as location,
    true as is_active
FROM staff_unified 
WHERE username = 'cbailey' AND is_practitioner = true
ON CONFLICT DO NOTHING;

-- Add RLS policies
ALTER TABLE staff_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_time_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_hours ENABLE ROW LEVEL SECURITY;

-- Public read access for booking system
CREATE POLICY "Public read staff availability" ON staff_availability FOR SELECT USING (true);
CREATE POLICY "Public read staff time off" ON staff_time_off FOR SELECT USING (true);
CREATE POLICY "Public read business hours" ON business_hours FOR SELECT USING (true);

-- Staff can manage their own schedules
CREATE POLICY "Staff manage own availability" ON staff_availability
    FOR ALL USING (
        staff_id IN (
            SELECT id FROM staff_unified 
            WHERE username = current_setting('app.current_user', true)
        )
    );

CREATE POLICY "Staff manage own time off" ON staff_time_off
    FOR ALL USING (
        staff_id IN (
            SELECT id FROM staff_unified 
            WHERE username = current_setting('app.current_user', true)
        )
    );

-- Admins can manage all schedules
CREATE POLICY "Admins manage all schedules" ON staff_availability
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM staff_unified 
            WHERE username = current_setting('app.current_user', true) 
            AND is_admin = true
        )
    );

CREATE POLICY "Admins manage all time off" ON staff_time_off
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM staff_unified 
            WHERE username = current_setting('app.current_user', true) 
            AND is_admin = true
        )
    );

CREATE POLICY "Admins manage business hours" ON business_hours
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM staff_unified 
            WHERE username = current_setting('app.current_user', true) 
            AND is_admin = true
        )
    );

-- Grant permissions
GRANT ALL ON staff_availability TO authenticated;
GRANT ALL ON staff_time_off TO authenticated;
GRANT ALL ON business_hours TO authenticated;

-- Add helpful comments
COMMENT ON TABLE staff_availability IS 'Weekly recurring availability schedules for staff members';
COMMENT ON TABLE staff_time_off IS 'Time off requests and approved absences for staff';
COMMENT ON TABLE business_hours IS 'Operating hours for each location by day of week';

-- Display sample data
SELECT 'Staff Availability' as table_name;
SELECT sa.*, su.first_name, su.last_name 
FROM staff_availability sa 
JOIN staff_unified su ON sa.staff_id = su.id;

SELECT 'Business Hours' as table_name;
SELECT * FROM business_hours ORDER BY location, day_of_week;