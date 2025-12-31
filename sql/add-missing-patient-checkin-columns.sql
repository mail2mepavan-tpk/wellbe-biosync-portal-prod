-- Migration script to add missing columns to patient_check_ins table
-- Purpose: Make patient_check_ins compatible with front desk dashboard requirements
-- Date: 2025-10-13

-- Add missing columns to patient_check_ins table
ALTER TABLE patient_check_ins
ADD COLUMN IF NOT EXISTS date_in date,
ADD COLUMN IF NOT EXISTS time_in text,
ADD COLUMN IF NOT EXISTS first_visit text DEFAULT 'NO',
ADD COLUMN IF NOT EXISTS service text,
ADD COLUMN IF NOT EXISTS sub_reason text,
ADD COLUMN IF NOT EXISTS phone text,
ADD COLUMN IF NOT EXISTS gift_card text,
ADD COLUMN IF NOT EXISTS comments text;

-- Update existing rows to populate date_in from check_in_time
UPDATE patient_check_ins
SET date_in = DATE(check_in_time)
WHERE date_in IS NULL AND check_in_time IS NOT NULL;

-- Update existing rows to populate time_in from check_in_time
UPDATE patient_check_ins
SET time_in = TO_CHAR(check_in_time, 'HH12:MI AM')
WHERE time_in IS NULL AND check_in_time IS NOT NULL;

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_date_in ON patient_check_ins(date_in);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_location ON patient_check_ins(location);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_check_in_time ON patient_check_ins(check_in_time);

-- Add comment to table describing the purpose of these columns
COMMENT ON COLUMN patient_check_ins.date_in IS 'Date portion of check-in timestamp for easy filtering';
COMMENT ON COLUMN patient_check_ins.time_in IS 'Time portion of check-in timestamp formatted as HH:MI AM/PM';
COMMENT ON COLUMN patient_check_ins.first_visit IS 'YES/NO indicator for first-time patients';
COMMENT ON COLUMN patient_check_ins.service IS 'Primary service or reason for visit';
COMMENT ON COLUMN patient_check_ins.sub_reason IS 'Secondary service or additional reason for visit';
COMMENT ON COLUMN patient_check_ins.phone IS 'Patient contact phone number';
COMMENT ON COLUMN patient_check_ins.gift_card IS 'Gift card information if applicable';
COMMENT ON COLUMN patient_check_ins.comments IS 'Additional comments or notes about the visit';