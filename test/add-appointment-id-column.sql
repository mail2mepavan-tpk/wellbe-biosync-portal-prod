-- Add appointment_id column to patient_check_ins table
-- Run this in the test Supabase SQL editor

ALTER TABLE patient_check_ins
ADD COLUMN IF NOT EXISTS appointment_id UUID DEFAULT gen_random_uuid();