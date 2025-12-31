-- Create staff_members table
CREATE TABLE IF NOT EXISTS staff_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    role VARCHAR(100),
    color VARCHAR(7) DEFAULT '#6B46C1',
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    location VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create services table
CREATE TABLE IF NOT EXISTS services (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    key VARCHAR(50) UNIQUE NOT NULL,
    duration_minutes INTEGER DEFAULT 30,
    price DECIMAL(10,2),
    color VARCHAR(7) DEFAULT '#6B46C1',
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create staff_services junction table
CREATE TABLE IF NOT EXISTS staff_services (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    staff_id UUID REFERENCES staff_members(id) ON DELETE CASCADE,
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(staff_id, service_id)
);

-- Create business_hours table
CREATE TABLE IF NOT EXISTS business_hours (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    location VARCHAR(100) NOT NULL,
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    open_time TIME NOT NULL,
    close_time TIME NOT NULL,
    is_closed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(location, day_of_week)
);

-- Create staff_schedules table for staff-specific hours
CREATE TABLE IF NOT EXISTS staff_schedules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    staff_id UUID REFERENCES staff_members(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(staff_id, day_of_week)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_staff_members_location ON staff_members(location);
CREATE INDEX IF NOT EXISTS idx_staff_members_is_active ON staff_members(is_active);
CREATE INDEX IF NOT EXISTS idx_services_is_active ON services(is_active);
CREATE INDEX IF NOT EXISTS idx_business_hours_location ON business_hours(location);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_staff_id ON staff_schedules(staff_id);

-- Insert default services if they don't exist
INSERT INTO services (name, key, duration_minutes, color) VALUES
    ('Chiropractic', 'chiropractic', 30, '#6B46C1'),
    ('Massage', 'massage', 60, '#ec4899'),
    ('Cupping', 'cupping', 45, '#f97316'),
    ('Dry Needling', 'dry_needling', 30, '#10b981'),
    ('Colon Hydrotherapy', 'colon', 45, '#3b82f6'),
    ('IV Nutrition', 'iv', 60, '#8b5cf6'),
    ('Peptide Therapy', 'peptide', 30, '#ef4444'),
    ('Blood Work', 'blood', 30, '#14b8a6')
ON CONFLICT (key) DO NOTHING;

-- Insert default business hours (8 AM to 6 PM, Monday to Friday)
INSERT INTO business_hours (location, day_of_week, open_time, close_time) VALUES
    ('Birmingham', 1, '08:00', '18:00'),
    ('Birmingham', 2, '08:00', '18:00'),
    ('Birmingham', 3, '08:00', '18:00'),
    ('Birmingham', 4, '08:00', '18:00'),
    ('Birmingham', 5, '08:00', '18:00'),
    ('Birmingham', 6, '09:00', '13:00'), -- Saturday shorter hours
    ('Birmingham', 0, '00:00', '00:00'), -- Sunday closed
    ('Berkley', 1, '08:00', '18:00'),
    ('Berkley', 2, '08:00', '18:00'),
    ('Berkley', 3, '08:00', '18:00'),
    ('Berkley', 4, '08:00', '18:00'),
    ('Berkley', 5, '08:00', '18:00'),
    ('Berkley', 6, '09:00', '13:00'),
    ('Berkley', 0, '00:00', '00:00'),
    ('UWM', 1, '08:00', '18:00'),
    ('UWM', 2, '08:00', '18:00'),
    ('UWM', 3, '08:00', '18:00'),
    ('UWM', 4, '08:00', '18:00'),
    ('UWM', 5, '08:00', '18:00'),
    ('UWM', 6, '09:00', '13:00'),
    ('UWM', 0, '00:00', '00:00')
ON CONFLICT (location, day_of_week) DO NOTHING;

-- Update business hours for Sunday to mark as closed
UPDATE business_hours 
SET is_closed = true 
WHERE day_of_week = 0;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_staff_members_updated_at BEFORE UPDATE
    ON staff_members FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_services_updated_at BEFORE UPDATE
    ON services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_business_hours_updated_at BEFORE UPDATE
    ON business_hours FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_staff_schedules_updated_at BEFORE UPDATE
    ON staff_schedules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();