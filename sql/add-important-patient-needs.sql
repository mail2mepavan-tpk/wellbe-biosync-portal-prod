-- Add Important Patient Needs Feature to Master Patient Notes
-- This safely extends the existing notes table without affecting current functionality

-- Add new columns for important needs tracking (run each ALTER TABLE separately)
ALTER TABLE master_patient_notes 
ADD COLUMN IF NOT EXISTS is_important_need BOOLEAN DEFAULT false;

ALTER TABLE master_patient_notes 
ADD COLUMN IF NOT EXISTS need_completed BOOLEAN DEFAULT false;

ALTER TABLE master_patient_notes 
ADD COLUMN IF NOT EXISTS need_completed_date TIMESTAMPTZ;

ALTER TABLE master_patient_notes 
ADD COLUMN IF NOT EXISTS need_completed_by TEXT;

-- Create index for faster queries on important needs
CREATE INDEX IF NOT EXISTS idx_important_needs 
ON master_patient_notes(patient_id, is_important_need, need_completed);

-- Verify the changes
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'master_patient_notes'
AND column_name IN ('is_important_need', 'need_completed', 'need_completed_date', 'need_completed_by')
ORDER BY column_name;