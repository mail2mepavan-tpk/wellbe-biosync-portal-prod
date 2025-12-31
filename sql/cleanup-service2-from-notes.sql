-- Cleanup script to remove [Service 2: ...] from notes field
-- Now that we have the sub_service column, we don't need this workaround
-- Run this in Supabase SQL Editor

-- First, let's see what we're going to clean up
SELECT 
    id,
    patient_name,
    notes,
    sub_service,
    REGEXP_REPLACE(notes, '\[Service 2:[^\]]+\]\s*', '', 'g') as cleaned_notes
FROM patient_check_ins
WHERE notes LIKE '%[Service 2:%'
ORDER BY created_at DESC
LIMIT 20;

-- Remove [Service 2: ...] from all notes
UPDATE patient_check_ins
SET notes = REGEXP_REPLACE(notes, '\[Service 2:[^\]]+\]\s*', '', 'g')
WHERE notes LIKE '%[Service 2:%';

-- Trim any extra whitespace that might be left
UPDATE patient_check_ins
SET notes = TRIM(notes)
WHERE notes != TRIM(notes);

-- Set notes to NULL if they're empty after cleanup
UPDATE patient_check_ins
SET notes = NULL
WHERE notes = '';

-- Verify the cleanup
SELECT 
    COUNT(*) as records_cleaned
FROM patient_check_ins
WHERE notes LIKE '%[Service 2:%';