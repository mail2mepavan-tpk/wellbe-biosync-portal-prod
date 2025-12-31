-- Test Database Setup Script
-- Creates production-compatible tables in test environment
-- Run this in Supabase SQL Editor for test database: wxetegbitybszkdscdmi.supabase.co

-- 1. Create patient_check_ins table (main check-in data)
CREATE TABLE IF NOT EXISTS public.patient_check_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_name TEXT NOT NULL,
    phone_number TEXT,
    phone TEXT, -- Alternative field name for compatibility
    service TEXT,
    reason TEXT, -- Alternative field name
    sub_reason TEXT,
    first_visit TEXT,
    date_in DATE DEFAULT CURRENT_DATE,
    time_in TIME DEFAULT CURRENT_TIME,
    check_in_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT DEFAULT 'waiting',
    location TEXT NOT NULL,
    provider TEXT,
    practitioner TEXT,
    ack_time TEXT,
    ack_by TEXT,
    out_time TEXT,
    out_by TEXT,
    comment TEXT,
    comments TEXT, -- Alternative field name
    notes TEXT,
    source TEXT DEFAULT 'Test Kiosk',
    master_patient_id TEXT,
    payment_status TEXT,
    payment_amount DECIMAL(10,2),
    payment_method TEXT,
    balance_due DECIMAL(10,2),
    total_service_cost DECIMAL(10,2),
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create master_patients table (for patient lookup)
CREATE TABLE IF NOT EXISTS public.master_patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id TEXT UNIQUE,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    phone TEXT,
    date_of_birth DATE,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    first_visit_location TEXT,
    patient_type TEXT DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create activity_logs table (for audit trail)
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

-- 4. Enable Row Level Security (RLS) but allow all operations for test
ALTER TABLE public.patient_check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- 5. Create permissive policies for test environment
CREATE POLICY "Allow all operations on patient_check_ins" ON public.patient_check_ins
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on master_patients" ON public.master_patients
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on activity_logs" ON public.activity_logs
    FOR ALL USING (true) WITH CHECK (true);

-- 6. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_date_location 
    ON public.patient_check_ins (date_in, location);

CREATE INDEX IF NOT EXISTS idx_patient_check_ins_phone 
    ON public.patient_check_ins (phone_number);

CREATE INDEX IF NOT EXISTS idx_master_patients_phone 
    ON public.master_patients (phone);

-- 7. Insert test patient data for lookup functionality
INSERT INTO public.master_patients (patient_id, first_name, last_name, phone, email, first_visit_location) 
VALUES 
    ('BW-TEST-001', 'John', 'Testpatient', '5550001', 'john@test.com', 'Birmingham'),
    ('BW-TEST-002', 'Jane', 'Demouser', '5550002', 'jane@test.com', 'Berkley'),
    ('BW-TEST-003', 'Mike', 'Samplecase', '5550003', 'mike@test.com', 'UWM'),
    ('BW-TEST-004', 'Sarah', 'Testcase', '5550004', 'sarah@test.com', 'Birmingham'),
    ('BW-TEST-005', 'David', 'Mockdata', '5550005', 'david@test.com', 'Berkley')
ON CONFLICT (patient_id) DO NOTHING;

-- 8. Create trigger for updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_patient_check_ins_updated_at 
    BEFORE UPDATE ON public.patient_check_ins 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_master_patients_updated_at 
    BEFORE UPDATE ON public.master_patients 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Success message
SELECT 'Test database setup completed successfully!' as status;