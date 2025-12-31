-- Add notes column to master_patients table
-- Run this in Supabase SQL Editor

ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Verify the column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'master_patients' 
AND column_name = 'notes';