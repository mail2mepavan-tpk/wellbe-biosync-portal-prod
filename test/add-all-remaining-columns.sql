-- Add ALL remaining columns to patient_check_ins
-- Run this in the test Supabase SQL editor

ALTER TABLE patient_check_ins
ADD COLUMN IF NOT EXISTS is_new_patient BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS waitTime INTEGER DEFAULT 0;