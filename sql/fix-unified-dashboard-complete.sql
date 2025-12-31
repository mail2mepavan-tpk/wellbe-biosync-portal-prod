-- Complete fix for Unified Dashboard to show real data
-- Run this in Supabase SQL Editor

-- 1. Add balance_due column to appointments if it doesn't exist
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS balance_due DECIMAL(10,2) DEFAULT 0;

-- 2. Create activity_logs table for Activity Dashboard
CREATE TABLE IF NOT EXISTS activity_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    activity_type VARCHAR(50) NOT NULL, -- checkin, appointment, billing, form_submission, payment
    activity_description TEXT,
    patient_id UUID,
    patient_name VARCHAR(255),
    location VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW(),
    created_by VARCHAR(100),
    metadata JSONB -- Store additional data like appointment_id, form_type, etc.
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_activity_logs_patient_id ON activity_logs(patient_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_location ON activity_logs(location);
CREATE INDEX IF NOT EXISTS idx_activity_logs_activity_type ON activity_logs(activity_type);

-- 3. Create patient_check_ins table if it doesn't exist (for Front Desk Dashboard)
CREATE TABLE IF NOT EXISTS patient_check_ins (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL,
    patient_name VARCHAR(255),
    check_in_time TIMESTAMP DEFAULT NOW(),
    check_out_time TIMESTAMP,
    location VARCHAR(100),
    service_type VARCHAR(100),
    status VARCHAR(50) DEFAULT 'waiting', -- waiting, in_service, completed
    provider VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_location ON patient_check_ins(location);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_status ON patient_check_ins(status);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_created_at ON patient_check_ins(created_at);

-- 4. Create leads table for Lead Management
CREATE TABLE IF NOT EXISTS leads (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    email VARCHAR(255),
    phone VARCHAR(50),
    source VARCHAR(100),
    status VARCHAR(50) DEFAULT 'new', -- new, contacted, qualified, converted, lost
    assigned_to VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    converted_to_patient_id UUID
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_assigned_to ON leads(assigned_to);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);

-- 5. Enable Row Level Security (RLS) on all tables
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- 6. Create policies for anonymous access (for testing - tighten in production)
CREATE POLICY "Allow all access to activity_logs" ON activity_logs FOR ALL USING (true);
CREATE POLICY "Allow all access to patient_check_ins" ON patient_check_ins FOR ALL USING (true);
CREATE POLICY "Allow all access to leads" ON leads FOR ALL USING (true);

-- 7. Create a function to automatically log activities
CREATE OR REPLACE FUNCTION log_activity(
    p_activity_type VARCHAR,
    p_description TEXT,
    p_patient_id UUID DEFAULT NULL,
    p_patient_name VARCHAR DEFAULT NULL,
    p_location VARCHAR DEFAULT NULL,
    p_created_by VARCHAR DEFAULT NULL,
    p_metadata JSONB DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    v_log_id UUID;
BEGIN
    INSERT INTO activity_logs (
        activity_type,
        activity_description,
        patient_id,
        patient_name,
        location,
        created_by,
        metadata
    ) VALUES (
        p_activity_type,
        p_description,
        p_patient_id,
        p_patient_name,
        p_location,
        p_created_by,
        p_metadata
    ) RETURNING id INTO v_log_id;
    
    RETURN v_log_id;
END;
$$ LANGUAGE plpgsql;

-- 8. Add some test data to verify everything works
-- Test appointments with balance
UPDATE appointments 
SET balance_due = 150.00 
WHERE patient_id IN (SELECT id FROM master_patients LIMIT 5);

-- Test patient check-ins
INSERT INTO patient_check_ins (patient_name, location, service_type, status)
VALUES 
    ('John Doe', 'Birmingham', 'Chiropractic', 'waiting'),
    ('Jane Smith', 'Birmingham', 'Massage', 'in_service'),
    ('Bob Johnson', 'Berkley', 'IV Therapy', 'completed');

-- Test activity logs
INSERT INTO activity_logs (activity_type, activity_description, patient_name, location)
VALUES 
    ('checkin', 'Patient checked in for Chiropractic', 'John Doe', 'Birmingham'),
    ('appointment', 'Appointment scheduled for next week', 'Jane Smith', 'Birmingham'),
    ('billing', 'Payment of $150 received', 'Bob Johnson', 'Berkley');

-- Test leads
INSERT INTO leads (first_name, last_name, email, phone, source, status)
VALUES 
    ('Sarah', 'Williams', 'sarah@email.com', '248-555-0001', 'Website', 'new'),
    ('Mike', 'Davis', 'mike@email.com', '248-555-0002', 'Referral', 'contacted');

-- Verify the data
SELECT 'Appointments with balance:' as check_type, COUNT(*) as count FROM appointments WHERE balance_due > 0
UNION ALL
SELECT 'Patient check-ins today:', COUNT(*) FROM patient_check_ins WHERE DATE(created_at) = CURRENT_DATE
UNION ALL
SELECT 'Activity logs today:', COUNT(*) FROM activity_logs WHERE DATE(created_at) = CURRENT_DATE
UNION ALL
SELECT 'Active leads:', COUNT(*) FROM leads WHERE status IN ('new', 'contacted', 'qualified');