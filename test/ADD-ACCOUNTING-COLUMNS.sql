-- ADD ACCOUNTING AND FRONT DESK COLUMNS TO TEST DATABASE
-- Run this in Supabase SQL Editor for test database: wxetegbitybszkdscdmi.supabase.co

-- Add all missing columns that production uses
ALTER TABLE public.patient_check_ins
ADD COLUMN IF NOT EXISTS gift_card TEXT,
ADD COLUMN IF NOT EXISTS service_notes JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS payment_amount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS payer_name TEXT,
ADD COLUMN IF NOT EXISTS acknowledgedBy TEXT,
ADD COLUMN IF NOT EXISTS waitTime INTEGER DEFAULT 0;

-- Update time_in to proper format if needed
-- ALTER TABLE public.patient_check_ins 
-- ALTER COLUMN time_in TYPE TEXT;

-- Verify all columns exist
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'patient_check_ins'
ORDER BY ordinal_position;

-- Test insert with new columns
INSERT INTO public.patient_check_ins (
    patient_id,
    appointment_id,
    patient_name,
    phone_number,
    phone,
    service,
    reason,
    sub_reason,
    location,
    date_in,
    time_in,
    first_visit,
    status,
    gift_card,
    service_notes,
    payment_amount,
    payer_name,
    source
) 
VALUES (
    '6459e3e8-4d85-4712-8996-5161f5ef86b1', -- Use existing patient
    gen_random_uuid(),
    'TEST ACCOUNTING FIELDS',
    '999-999-9999',
    '999-999-9999',
    'Test Service',
    'Test Service',
    '-',
    'Birmingham',
    CURRENT_DATE,
    TO_CHAR(NOW(), 'HH12:MI AM'),
    'NO',
    'waiting',
    '50.00',
    '{"Test Service": "Test note"}',
    100.00,
    'Test Payer',
    'SQL Test'
)
RETURNING id, patient_name, gift_card, service_notes;