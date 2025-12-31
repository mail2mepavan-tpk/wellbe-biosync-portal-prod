-- SAFE cleanup script to remove [Service 2: ...] from notes field
-- This preserves all other content in the notes field

-- First, let's see what we would be changing (preview only)
SELECT 
    id,
    patient_name,
    notes as original_notes,
    sub_service,
    -- This shows what the notes would look like after cleanup
    TRIM(REGEXP_REPLACE(notes, '\[Service 2:[^\]]+\]\s*', '', 'g')) as cleaned_notes,
    -- Check if notes would be empty after cleanup
    CASE 
        WHEN TRIM(REGEXP_REPLACE(notes, '\[Service 2:[^\]]+\]\s*', '', 'g')) = '' 
        THEN 'Would be empty'
        ELSE 'Has other content'
    END as notes_status
FROM patient_check_ins
WHERE notes LIKE '%[Service 2:%'
ORDER BY created_at DESC;

-- Only run this UPDATE after reviewing the preview above:
-- UPDATE patient_check_ins
-- SET notes = TRIM(REGEXP_REPLACE(notes, '\[Service 2:[^\]]+\]\s*', '', 'g'))
-- WHERE notes LIKE '%[Service 2:%'
--   AND notes != TRIM(REGEXP_REPLACE(notes, '\[Service 2:[^\]]+\]\s*', '', 'g'));

-- This will only update rows where the notes actually change