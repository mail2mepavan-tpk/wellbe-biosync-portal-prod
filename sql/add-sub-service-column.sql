-- Add sub_service column to patient_check_ins table
-- This column stores the secondary service selected by patients
-- Run this in Supabase SQL Editor

-- Add the column if it doesn't exist
ALTER TABLE patient_check_ins 
ADD COLUMN IF NOT EXISTS sub_service TEXT;

-- Add comment for documentation
COMMENT ON COLUMN patient_check_ins.sub_service IS 'Secondary service selected by patient during check-in';

-- Grant permissions (adjust based on your RLS policies)
GRANT ALL ON patient_check_ins TO anon;
GRANT ALL ON patient_check_ins TO authenticated;
GRANT ALL ON patient_check_ins TO service_role;

-- Optional: Extract existing Service 2 data from notes field
-- This will populate sub_service for records that have [Service 2: ...] in notes
UPDATE patient_check_ins
SET sub_service = SUBSTRING(notes FROM '\[Service 2: ([^\]]+)\]')
WHERE notes LIKE '%[Service 2:%'
  AND sub_service IS NULL;

-- Verify the column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'patient_check_ins' 
  AND column_name = 'sub_service';

-- Check how many records have secondary services
SELECT 
    COUNT(*) FILTER (WHERE sub_service IS NOT NULL AND sub_service != '') as with_secondary_service,
    COUNT(*) FILTER (WHERE sub_service IS NULL OR sub_service = '') as without_secondary_service,
    COUNT(*) as total_records
FROM patient_check_ins
WHERE business_date >= CURRENT_DATE - INTERVAL '30 days';