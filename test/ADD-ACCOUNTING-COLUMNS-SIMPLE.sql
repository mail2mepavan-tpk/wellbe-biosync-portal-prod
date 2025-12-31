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

-- Success message
SELECT 'Columns added successfully!' as status;