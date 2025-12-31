-- BE WELL TEST ENVIRONMENT DATABASE SCHEMA
-- Run this in a NEW Supabase project (NOT production!)
-- This creates the complete test database structure

-- 1. Master Patients Table (Core patient records)
CREATE TABLE IF NOT EXISTS master_patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id VARCHAR(20) UNIQUE, -- BW-TEST-001 format for test
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    date_of_birth DATE,
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(20),
    patient_type VARCHAR(50) DEFAULT 'standard',
    status VARCHAR(50) DEFAULT 'active',
    first_visit_date DATE,
    first_visit_location VARCHAR(100),
    marketing_consent BOOLEAN DEFAULT false,
    email_consent BOOLEAN DEFAULT false,
    sms_consent BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by VARCHAR(100),
    notes TEXT
);

-- 2. Patient Check-ins Table (Daily check-in records)
CREATE TABLE IF NOT EXISTS patient_check_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    appointment_id UUID,
    date_in DATE NOT NULL,
    time_in TIME NOT NULL,
    location VARCHAR(100) NOT NULL,
    reason VARCHAR(255), -- Primary service
    sub_reason VARCHAR(255), -- Secondary service
    payment_status VARCHAR(50) DEFAULT 'unpaid',
    balance_due DECIMAL(10,2) DEFAULT 0,
    provider VARCHAR(255),
    status VARCHAR(50) DEFAULT 'waiting',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Appointments Table (Scheduled appointments)
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id VARCHAR(50) UNIQUE, -- BW-123456-SVC format
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    service_id UUID, -- Link to services table
    service_name VARCHAR(255) NOT NULL,
    service_variation VARCHAR(255), -- e.g., "Massage - 60 minute"
    service_price DECIMAL(10,2),
    service_duration INTEGER, -- minutes
    staff_id UUID, -- Link to staff table
    staff_name VARCHAR(255),
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    location VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'scheduled',
    balance_due DECIMAL(10,2) DEFAULT 0,
    payment_status VARCHAR(50) DEFAULT 'unpaid',
    first_visit BOOLEAN DEFAULT false,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Services Table (Unified services system)
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    variations JSONB DEFAULT '[]'::jsonb, -- Array of {name, duration, price} objects
    assigned_staff JSONB DEFAULT '[]'::jsonb, -- Array of staff IDs
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Staff Table (Unified staff system)
CREATE TABLE IF NOT EXISTS staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    title VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(20),
    specialization VARCHAR(255),
    assigned_services JSONB DEFAULT '[]'::jsonb, -- Array of service IDs
    location VARCHAR(100),
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Master Patient Notes (Clinical and admin notes)
CREATE TABLE IF NOT EXISTS master_patient_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    note_type VARCHAR(50) DEFAULT 'general', -- general, clinical, admin
    content TEXT NOT NULL,
    author VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Master Patient Services (Service interests and history)
CREATE TABLE IF NOT EXISTS master_patient_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    service_name VARCHAR(255) NOT NULL,
    service_category VARCHAR(100),
    status VARCHAR(50) DEFAULT 'active', -- active, completed, cancelled
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. QR Codes (Test QR codes only)
CREATE TABLE IF NOT EXISTS qr_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(255) UNIQUE NOT NULL,
    qr_image TEXT, -- Base64 encoded QR code image
    owner_type VARCHAR(50) NOT NULL, -- 'patient', 'staff'
    owner_id UUID NOT NULL, -- References master_patients.id or staff.id
    description TEXT,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_master_patients_phone ON master_patients(phone);
CREATE INDEX IF NOT EXISTS idx_master_patients_email ON master_patients(email);
CREATE INDEX IF NOT EXISTS idx_master_patients_client_id ON master_patients(client_id);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_patient_id ON patient_check_ins(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_date ON patient_check_ins(date_in);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_staff_specialization ON staff(specialization);

-- Enable Row Level Security (RLS)
ALTER TABLE master_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_patient_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_patient_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (allow all operations for testing)
CREATE POLICY "Allow all operations on master_patients" ON master_patients FOR ALL USING (true);
CREATE POLICY "Allow all operations on patient_check_ins" ON patient_check_ins FOR ALL USING (true);
CREATE POLICY "Allow all operations on appointments" ON appointments FOR ALL USING (true);
CREATE POLICY "Allow all operations on services" ON services FOR ALL USING (true);
CREATE POLICY "Allow all operations on staff" ON staff FOR ALL USING (true);
CREATE POLICY "Allow all operations on master_patient_notes" ON master_patient_notes FOR ALL USING (true);
CREATE POLICY "Allow all operations on master_patient_services" ON master_patient_services FOR ALL USING (true);
CREATE POLICY "Allow all operations on qr_codes" ON qr_codes FOR ALL USING (true);

-- Insert test data (clearly marked as test)
INSERT INTO master_patients (client_id, first_name, last_name, phone, email, patient_type, first_visit_location) VALUES
('BW-TEST-001', 'John', 'Testpatient', '555-0001', 'john.test@example.com', 'test_patient', 'Birmingham'),
('BW-TEST-002', 'Jane', 'Demouser', '555-0002', 'jane.demo@example.com', 'test_patient', 'Berkley'),
('BW-TEST-003', 'Mike', 'Samplecase', '555-0003', 'mike.sample@example.com', 'test_patient', 'UWM'),
('BW-TEST-004', 'Sarah', 'Testcase', '555-0004', 'sarah.test@example.com', 'test_patient', 'Birmingham'),
('BW-TEST-005', 'David', 'Mockdata', '555-0005', 'david.mock@example.com', 'test_patient', 'Berkley');

-- Insert test services
INSERT INTO services (name, category, description, variations) VALUES
('Chiropractic', 'chiropractic', 'Professional chiropractic care and spinal adjustments', 
 '[
    {"name": "Quick Adjustment", "duration": 15, "price": 75.00},
    {"name": "Full Examination", "duration": 30, "price": 120.00},
    {"name": "Comprehensive Treatment", "duration": 45, "price": 180.00}
 ]'::jsonb),
('Massage Therapy', 'massage', 'Therapeutic massage for relaxation and healing',
 '[
    {"name": "Massage - 30 minute", "duration": 30, "price": 80.00},
    {"name": "Massage - 60 minute", "duration": 60, "price": 110.00},
    {"name": "Massage - 90 minute", "duration": 90, "price": 170.00}
 ]'::jsonb),
('IV Therapy', 'iv_therapy', 'Intravenous vitamin and nutrient therapy',
 '[
    {"name": "Myers Cocktail", "duration": 45, "price": 150.00},
    {"name": "NAD+ Infusion", "duration": 90, "price": 300.00},
    {"name": "Energy Boost", "duration": 30, "price": 120.00}
 ]'::jsonb);

-- Insert test staff
INSERT INTO staff (name, title, email, phone, specialization, location) VALUES
('Dr. Test Chiropractor', 'Licensed Chiropractor', 'test.chiro@example.com', '555-1001', 'Chiropractic', 'Birmingham'),
('Test Massage Therapist', 'Licensed Massage Therapist', 'test.massage@example.com', '555-1002', 'Massage Therapy', 'Berkley'),
('Test Nurse Practitioner', 'Registered Nurse', 'test.nurse@example.com', '555-1003', 'IV Therapy', 'UWM'),
('Test Admin Staff', 'Administrative Assistant', 'test.admin@example.com', '555-1004', 'Administration', 'Birmingham');

-- Link test services to test staff (assign first staff member to first service, etc.)
UPDATE services SET assigned_staff = 
    CASE 
        WHEN name = 'Chiropractic' THEN 
            (SELECT jsonb_build_array(id::text) FROM staff WHERE specialization = 'Chiropractic' LIMIT 1)
        WHEN name = 'Massage Therapy' THEN 
            (SELECT jsonb_build_array(id::text) FROM staff WHERE specialization = 'Massage Therapy' LIMIT 1)
        WHEN name = 'IV Therapy' THEN 
            (SELECT jsonb_build_array(id::text) FROM staff WHERE specialization = 'IV Therapy' LIMIT 1)
        ELSE '[]'::jsonb
    END;

-- Create test appointments
INSERT INTO appointments (appointment_id, patient_id, service_name, service_variation, appointment_date, appointment_time, location, staff_name)
SELECT 
    'BW-TEST-' || LPAD((ROW_NUMBER() OVER())::text, 3, '0'),
    p.id,
    'Chiropractic',
    'Quick Adjustment',
    CURRENT_DATE + INTERVAL '1 day',
    '10:00:00'::time,
    'Birmingham',
    'Dr. Test Chiropractor'
FROM master_patients p 
WHERE p.client_id = 'BW-TEST-001';

-- Success message
SELECT 'Test database schema created successfully with sample data!' as result;

-- Display test data summary
SELECT 
    'Patients: ' || COUNT(*) as test_patients
FROM master_patients
UNION ALL
SELECT 
    'Services: ' || COUNT(*) as test_services  
FROM services
UNION ALL
SELECT 
    'Staff: ' || COUNT(*) as test_staff
FROM staff;