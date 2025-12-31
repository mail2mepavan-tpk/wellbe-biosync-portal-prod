-- Quick fix: Add only the missing columns that are causing errors
-- Run this in the test Supabase SQL editor

ALTER TABLE patient_check_ins
ADD COLUMN IF NOT EXISTS acknowledgedBy TEXT,
ADD COLUMN IF NOT EXISTS appointment_id UUID DEFAULT gen_random_uuid();