-- ADD MISSING COLUMNS TO TEST DATABASE
-- This adds columns that exist in production but are missing from test
-- Run in Supabase SQL Editor for test database: wxetegbitybszkdscdmi.supabase.co

-- Add missing columns to patient_check_ins table
ALTER TABLE public.patient_check_ins
ADD COLUMN IF NOT EXISTS patient_name TEXT,
ADD COLUMN IF NOT EXISTS phone_number TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS service TEXT,
ADD COLUMN IF NOT EXISTS first_visit TEXT,
ADD COLUMN IF NOT EXISTS master_patient_id TEXT,
ADD COLUMN IF NOT EXISTS source TEXT,
ADD COLUMN IF NOT EXISTS check_in_time TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS practitioner TEXT,
ADD COLUMN IF NOT EXISTS ack_time TEXT,
ADD COLUMN IF NOT EXISTS ack_by TEXT,
ADD COLUMN IF NOT EXISTS out_time TEXT,
ADD COLUMN IF NOT EXISTS out_by TEXT,
ADD COLUMN IF NOT EXISTS comment TEXT,
ADD COLUMN IF NOT EXISTS comments TEXT,
ADD COLUMN IF NOT EXISTS payment_amount DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS payment_method TEXT,
ADD COLUMN IF NOT EXISTS total_service_cost DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE;

-- Make patient_id nullable if it's currently NOT NULL (since production doesn't require it)
ALTER TABLE public.patient_check_ins 
ALTER COLUMN patient_id DROP NOT NULL;

-- Copy reason to service column for compatibility
UPDATE public.patient_check_ins 
SET service = reason 
WHERE service IS NULL AND reason IS NOT NULL;

-- Verify the changes
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'patient_check_ins' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Test insert with production-style data
INSERT INTO public.patient_check_ins (
    patient_name, 
    phone_number, 
    location, 
    service, 
    status,
    date_in,
    time_in,
    source
) VALUES (
    'Test After Update',
    '999-999-9999',
    'Birmingham',
    'Test Service',
    'waiting',
    CURRENT_DATE,
    CURRENT_TIME,
    'SQL Test'
)
RETURNING id, patient_name, phone_number, service, created_at;