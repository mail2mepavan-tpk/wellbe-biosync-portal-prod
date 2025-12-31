-- Setup master_patients table for booking database (vzjqxoqxbiccpnkztqoi)
-- This creates the master_patients table that the front-desk-booking.html page expects

-- Create master_patients table if it doesn't exist
CREATE TABLE IF NOT EXISTS master_patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE,
    phone TEXT,
    mobile_phone TEXT,
    date_of_birth DATE,
    gender TEXT CHECK (gender IN ('male', 'female', 'non-binary', 'prefer-not-to-say')),
    address TEXT,
    city TEXT,
    state TEXT DEFAULT 'Michigan',
    zip_code TEXT,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    preferred_location TEXT CHECK (preferred_location IN ('Birmingham', 'Berkley', 'UWM')),
    primary_care_physician TEXT,
    insurance_provider TEXT,
    insurance_id TEXT,
    marketing_consent BOOLEAN DEFAULT false,
    patient_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Enable RLS
ALTER TABLE master_patients ENABLE ROW LEVEL SECURITY;

-- Create policies for access
CREATE POLICY "Enable read access for all authenticated users" ON master_patients
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable insert for authenticated users" ON master_patients
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users" ON master_patients
    FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_master_patients_name ON master_patients(last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_master_patients_phone ON master_patients(phone);
CREATE INDEX IF NOT EXISTS idx_master_patients_email ON master_patients(email);

-- Create appointments table if it doesn't exist
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    master_patient_id UUID REFERENCES master_patients(id), -- Compatibility field
    service_id UUID REFERENCES services(id),
    service_key TEXT, -- Compatibility field
    service_name TEXT NOT NULL,
    practitioner_id UUID,
    location TEXT NOT NULL CHECK (location IN ('Birmingham', 'Berkley', 'UWM', 'birmingham', 'berkley', 'uwm')),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    status TEXT DEFAULT 'scheduled' CHECK (status IN (
        'scheduled', 'confirmed', 'rescheduled', 'completed',
        'cancelled', 'no_show', 'late_cancelled'
    )),
    booking_source TEXT DEFAULT 'online' CHECK (booking_source IN (
        'online', 'phone', 'walk_in', 'staff', 'recurring'
    )),
    patient_notes TEXT,
    internal_notes TEXT,
    payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN (
        'pending', 'deposit_paid', 'paid_full', 'refunded', 'partial_refund'
    )),
    payment_amount DECIMAL(10,2),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Enable RLS for appointments
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Create policies for appointments
CREATE POLICY "Enable all access for authenticated users" ON appointments
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Create indexes for appointments
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_start_time ON appointments(start_time);
CREATE INDEX IF NOT EXISTS idx_appointments_location ON appointments(location);

-- Create practitioners table if it doesn't exist
CREATE TABLE IF NOT EXISTS practitioners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    specialization TEXT,
    is_active BOOLEAN DEFAULT true,
    locations TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Enable RLS for practitioners
ALTER TABLE practitioners ENABLE ROW LEVEL SECURITY;

-- Create policy for practitioners
CREATE POLICY "Enable read access for all users" ON practitioners
    FOR SELECT USING (true);

-- Insert sample practitioners
INSERT INTO practitioners (name, email, specialization, locations)
SELECT * FROM (VALUES
    ('Dr. Jane Doe', 'jane.doe@bewell.com', 'Chiropractic', ARRAY['Birmingham', 'Berkley']),
    ('Sarah Johnson', 'sarah.j@bewell.com', 'Massage Therapy', ARRAY['Birmingham', 'UWM']),
    ('Mike Wilson', 'mike.w@bewell.com', 'IV Therapy', ARRAY['Berkley', 'UWM']),
    ('Lisa Chen', 'lisa.c@bewell.com', 'Colon Hydrotherapy', ARRAY['Birmingham'])
) AS v(name, email, specialization, locations)
WHERE NOT EXISTS (SELECT 1 FROM practitioners LIMIT 1);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_master_patients_updated_at ON master_patients;
CREATE TRIGGER update_master_patients_updated_at
    BEFORE UPDATE ON master_patients
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_appointments_updated_at ON appointments;
CREATE TRIGGER update_appointments_updated_at
    BEFORE UPDATE ON appointments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert sample patients for testing
INSERT INTO master_patients (first_name, last_name, email, phone, preferred_location)
SELECT * FROM (VALUES
    ('John', 'Smith', 'john.smith@email.com', '(248) 555-0101', 'Birmingham'),
    ('Jane', 'Doe', 'jane.doe@email.com', '(248) 555-0102', 'Berkley'),
    ('Robert', 'Johnson', 'robert.j@email.com', '(248) 555-0103', 'UWM')
) AS v(first_name, last_name, email, phone, preferred_location)
WHERE NOT EXISTS (SELECT 1 FROM master_patients LIMIT 1);

-- Verify the tables were created
SELECT 
    'Master patients table: ' || COUNT(*) || ' records' as master_patients_status
FROM master_patients
UNION ALL
SELECT 
    'Appointments table: ' || COUNT(*) || ' records' as appointments_status
FROM appointments
UNION ALL
SELECT 
    'Practitioners table: ' || COUNT(*) || ' records' as practitioners_status
FROM practitioners;