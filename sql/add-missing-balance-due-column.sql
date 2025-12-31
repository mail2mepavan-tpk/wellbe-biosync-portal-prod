-- Quick fix to add balance_due column to patient_check_ins table
-- Run this in Supabase SQL Editor to fix the error

-- Add the missing column if it doesn't exist
ALTER TABLE patient_check_ins 
ADD COLUMN IF NOT EXISTS balance_due DECIMAL(10,2) DEFAULT 0;

-- Verify it was added
SELECT 
    column_name,
    data_type,
    column_default
FROM information_schema.columns
WHERE table_name = 'patient_check_ins'
    AND column_name = 'balance_due'
    AND table_schema = 'public';

-- Test that queries work now
SELECT 
    id,
    patient_id,
    balance_due,
    payment_status
FROM patient_check_ins
LIMIT 5;