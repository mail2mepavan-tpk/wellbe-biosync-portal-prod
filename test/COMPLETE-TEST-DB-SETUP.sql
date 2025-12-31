-- COMPLETE TEST DATABASE SETUP
-- Run this entire script in Supabase SQL Editor for test database: wxetegbitybszkdscdmi.supabase.co
-- This will create all required tables with proper permissions

-- 1. Drop existing tables to start fresh (optional - comment out if you want to keep data)
-- DROP TABLE IF EXISTS public.patient_check_ins CASCADE;
-- DROP TABLE IF EXISTS public.master_patients CASCADE;
-- DROP TABLE IF EXISTS public.activity_logs CASCADE;

-- 2. Create patient_check_ins table with all required columns
CREATE TABLE IF NOT EXISTS public.patient_check_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_name TEXT,
    phone_number TEXT,
    phone TEXT,
    service TEXT,
    reason TEXT,
    sub_reason TEXT,
    location TEXT,
    date_in DATE DEFAULT CURRENT_DATE,
    time_in TIME DEFAULT CURRENT_TIME,
    check_in_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT DEFAULT 'waiting',
    first_visit TEXT,
    master_patient_id TEXT,
    source TEXT,
    provider TEXT,
    practitioner TEXT,
    ack_time TEXT,
    ack_by TEXT,
    out_time TEXT,
    out_by TEXT,
    comment TEXT,
    comments TEXT,
    notes TEXT,
    payment_status TEXT,
    payment_amount DECIMAL(10,2),
    payment_method TEXT,
    balance_due DECIMAL(10,2),
    total_service_cost DECIMAL(10,2),
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create master_patients table
CREATE TABLE IF NOT EXISTS public.master_patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id TEXT UNIQUE,
    client_id TEXT,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    phone TEXT,
    date_of_birth DATE,
    address TEXT,
    address1 TEXT,
    address2 TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    first_visit_location TEXT,
    patient_type TEXT DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Create activity_logs table
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    activity_type TEXT NOT NULL,
    activity_description TEXT,
    patient_id UUID,
    patient_name TEXT,
    location TEXT,
    created_by TEXT DEFAULT 'Test System',
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Enable Row Level Security
ALTER TABLE public.patient_check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- 6. Create open policies for test environment (allows all operations)
-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow all operations on patient_check_ins" ON public.patient_check_ins;
DROP POLICY IF EXISTS "Allow all operations on master_patients" ON public.master_patients;
DROP POLICY IF EXISTS "Allow all operations on activity_logs" ON public.activity_logs;

-- Create new open policies
CREATE POLICY "Allow all operations on patient_check_ins" ON public.patient_check_ins
    FOR ALL 
    TO anon, authenticated
    USING (true) 
    WITH CHECK (true);

CREATE POLICY "Allow all operations on master_patients" ON public.master_patients
    FOR ALL 
    TO anon, authenticated
    USING (true) 
    WITH CHECK (true);

CREATE POLICY "Allow all operations on activity_logs" ON public.activity_logs
    FOR ALL 
    TO anon, authenticated
    USING (true) 
    WITH CHECK (true);

-- 7. Grant permissions
GRANT ALL ON public.patient_check_ins TO anon, authenticated;
GRANT ALL ON public.master_patients TO anon, authenticated;
GRANT ALL ON public.activity_logs TO anon, authenticated;

-- 8. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_date_location 
    ON public.patient_check_ins (date_in, location);

CREATE INDEX IF NOT EXISTS idx_patient_check_ins_phone 
    ON public.patient_check_ins (phone_number);

CREATE INDEX IF NOT EXISTS idx_master_patients_phone 
    ON public.master_patients (phone);

CREATE INDEX IF NOT EXISTS idx_master_patients_patient_id 
    ON public.master_patients (patient_id);

-- 9. Insert test patient data
INSERT INTO public.master_patients (patient_id, first_name, last_name, phone, email, first_visit_location) 
VALUES 
    ('BW-TEST-001', 'Test', 'CLientsilvio', '248-722-2005', 'testsilvo@test.com', 'Birmingham'),
    ('BW-TEST-002', 'John', 'Testpatient', '555-555-0001', 'john@test.com', 'Birmingham'),
    ('BW-TEST-003', 'Jane', 'Demouser', '555-555-0002', 'jane@test.com', 'Berkley'),
    ('BW-TEST-004', 'Mike', 'Samplecase', '555-555-0003', 'mike@test.com', 'UWM'),
    ('BW-TEST-005', 'Sarah', 'Testcase', '555-555-0004', 'sarah@test.com', 'Birmingham')
ON CONFLICT (patient_id) DO NOTHING;

-- Also insert with the UUID that's being looked up
INSERT INTO public.master_patients (id, patient_id, first_name, last_name, phone, email, first_visit_location) 
VALUES 
    ('6459e3e8-4d85-4712-8996-5161f5ef86b1', 'BW-SILVIO-001', 'silvio', 'cozzetto', '248-722-2005', 'silvio@test.com', 'Birmingham')
ON CONFLICT (id) DO NOTHING;

-- 10. Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_patient_check_ins_updated_at ON public.patient_check_ins;
DROP TRIGGER IF EXISTS update_master_patients_updated_at ON public.master_patients;

-- Create new triggers
CREATE TRIGGER update_patient_check_ins_updated_at 
    BEFORE UPDATE ON public.patient_check_ins 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_master_patients_updated_at 
    BEFORE UPDATE ON public.master_patients 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- 11. Verify the setup
SELECT 
    'Tables created successfully!' as status,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('patient_check_ins', 'master_patients', 'activity_logs')) as tables_count,
    (SELECT COUNT(*) FROM public.master_patients) as test_patients_count;

-- 12. Test insert to verify everything works
INSERT INTO public.patient_check_ins (patient_name, phone_number, location, service, status)
VALUES ('Setup Test Patient', '000-000-0000', 'Birmingham', 'Test Service', 'completed')
RETURNING id, patient_name, created_at;