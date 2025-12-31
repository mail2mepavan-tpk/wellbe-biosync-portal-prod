-- Be Well LifeStyle Centers - Appointments Table
-- Creates table for the integrated booking system

-- Create appointments table
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id TEXT UNIQUE NOT NULL, -- BW-123456-SVC format
    
    -- Service information
    service_id TEXT NOT NULL,
    service_name TEXT NOT NULL,
    service_price INTEGER NOT NULL, -- in cents
    service_duration TEXT NOT NULL,
    
    -- Appointment timing
    appointment_date DATE NOT NULL,
    appointment_time TEXT NOT NULL,
    
    -- Patient information
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    
    -- Location and preferences
    location TEXT NOT NULL CHECK (location IN ('Birmingham', 'Berkley', 'UWM')),
    first_visit TEXT CHECK (first_visit IN ('yes', 'no')),
    notes TEXT,
    
    -- Status tracking
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no-show')),
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Optional: Link to existing patient records
    patient_id UUID REFERENCES master_patients(id) ON DELETE SET NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_appointments_date_time ON appointments (appointment_date, appointment_time);
CREATE INDEX IF NOT EXISTS idx_appointments_location ON appointments (location);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments (status);
CREATE INDEX IF NOT EXISTS idx_appointments_email ON appointments (email);
CREATE INDEX IF NOT EXISTS idx_appointments_service ON appointments (service_id);
CREATE INDEX IF NOT EXISTS idx_appointments_created ON appointments (created_at);

-- RLS Policies
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Allow public read access to check availability (anonymized)
CREATE POLICY "Anyone can check appointment availability" ON appointments
    FOR SELECT USING (true);

-- Allow public insert for booking appointments
CREATE POLICY "Anyone can book appointments" ON appointments
    FOR INSERT WITH CHECK (true);

-- Allow staff to manage all appointments
CREATE POLICY "Staff can manage all appointments" ON appointments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM staff_accounts 
            WHERE email = auth.jwt() ->> 'email' 
            AND role IN ('admin', 'manager', 'staff')
        )
    );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_appointments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_appointments_updated_at_trigger ON appointments;
CREATE TRIGGER update_appointments_updated_at_trigger
    BEFORE UPDATE ON appointments
    FOR EACH ROW
    EXECUTE FUNCTION update_appointments_updated_at();

-- Insert some sample time slots for testing (optional)
-- This creates a basic availability framework
INSERT INTO appointments (
    appointment_id, service_id, service_name, service_price, service_duration,
    appointment_date, appointment_time, first_name, last_name, email, phone, 
    location, status, notes
) VALUES 
    ('BW-SAMPLE-BLOCK1', 'blocked', 'Blocked Time', 0, '30 minutes', 
     CURRENT_DATE + INTERVAL '1 day', '12:00 PM', 'System', 'Block', 
     'system@bewelllifestylecenters.com', '248-792-6570', 'Birmingham', 'confirmed',
     'Lunch break - not available for booking'),
    ('BW-SAMPLE-BLOCK2', 'blocked', 'Blocked Time', 0, '30 minutes', 
     CURRENT_DATE + INTERVAL '1 day', '12:30 PM', 'System', 'Block', 
     'system@bewelllifestylecenters.com', '248-792-6570', 'Birmingham', 'confirmed',
     'Lunch break - not available for booking')
ON CONFLICT (appointment_id) DO NOTHING;

-- Create view for availability checking
CREATE OR REPLACE VIEW appointment_availability AS
SELECT 
    appointment_date,
    appointment_time,
    location,
    COUNT(*) as booked_count,
    CASE WHEN COUNT(*) > 0 THEN false ELSE true END as available
FROM appointments 
WHERE status IN ('confirmed', 'pending')
    AND appointment_date >= CURRENT_DATE
GROUP BY appointment_date, appointment_time, location;

COMMENT ON TABLE appointments IS 'Stores appointment bookings for Be Well LifeStyle Centers integrated booking system';
COMMENT ON COLUMN appointments.appointment_id IS 'Human-readable appointment ID in format BW-123456-SVC';
COMMENT ON COLUMN appointments.service_price IS 'Price in cents to avoid decimal issues';
COMMENT ON COLUMN appointments.patient_id IS 'Optional link to existing patient in master_patients table';