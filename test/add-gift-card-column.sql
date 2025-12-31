-- Add gift_card column to patient_check_ins
-- Run this in the test Supabase SQL editor

ALTER TABLE patient_check_ins
ADD COLUMN IF NOT EXISTS gift_card DECIMAL(10,2) DEFAULT NULL;