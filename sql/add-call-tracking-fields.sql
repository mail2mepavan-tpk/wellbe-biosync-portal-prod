-- Add call tracking fields to master_patients table
-- These fields will be used by the Potential New Clients feature

-- Add call_status column
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS call_status VARCHAR(50) DEFAULT 'Not Contacted';

-- Add call_notes column
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS call_notes TEXT;

-- Verify the columns were added
SELECT 
    column_name,
    data_type,
    column_default
FROM information_schema.columns 
WHERE table_name = 'master_patients' 
AND column_name IN ('call_status', 'call_notes')
ORDER BY column_name;