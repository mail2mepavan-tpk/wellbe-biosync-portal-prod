-- Add is_active column to master_patients table
-- This column helps differentiate between active and non-active patients
-- Created: August 30, 2025

-- Add the column if it doesn't exist
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Add a comment to explain the column
COMMENT ON COLUMN master_patients.is_active IS 'Indicates if the patient is currently active (true) or inactive (false)';

-- Create an index for better query performance when filtering by active status
CREATE INDEX IF NOT EXISTS idx_master_patients_active ON master_patients(is_active);

-- Update any existing records to be active by default (if needed)
UPDATE master_patients 
SET is_active = true 
WHERE is_active IS NULL;

-- Make the column NOT NULL after setting defaults
ALTER TABLE master_patients 
ALTER COLUMN is_active SET NOT NULL;

-- Verify the changes
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'master_patients' 
AND column_name = 'is_active';