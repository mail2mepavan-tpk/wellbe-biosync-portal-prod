-- Fix Patient Database Issues
-- Run this script in Supabase SQL Editor

-- 1. Create patient_audit_logs table if it doesn't exist
CREATE TABLE IF NOT EXISTS patient_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    "user" TEXT,
    action TEXT,
    "patientId" TEXT,
    details JSONB,
    ip TEXT,
    "userAgent" TEXT,
    "sessionId" TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_patient_audit_logs_timestamp ON patient_audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_patient_audit_logs_patient_id ON patient_audit_logs("patientId");

-- 2. Add notes column to master_patients table if it doesn't exist
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS notes TEXT;

-- 3. Enable Row Level Security (optional but recommended)
ALTER TABLE patient_audit_logs ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS policy to allow authenticated users to insert audit logs
CREATE POLICY "Allow insert for all users" ON patient_audit_logs
    FOR INSERT 
    WITH CHECK (true);

-- 5. Create RLS policy to allow users to view audit logs
CREATE POLICY "Allow select for all users" ON patient_audit_logs
    FOR SELECT
    USING (true);

-- 6. Grant permissions
GRANT ALL ON patient_audit_logs TO authenticated;
GRANT ALL ON patient_audit_logs TO anon;

-- 7. Verify the changes
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'master_patients' 
AND column_name = 'notes';

SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'patient_audit_logs';