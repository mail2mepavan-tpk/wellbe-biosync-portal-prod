-- ==========================================
-- CLEAN UP PRACTITIONER NOTES - REMOVE FAKE DATA
-- ==========================================
-- This removes the fake "Dr. Smith" data and clears the notes
-- Date: 2025-08-07

-- Clear out the fake practitioner notes data
UPDATE public.biosync_reports 
SET 
    practitioner_notes = NULL,
    notes_updated_by = NULL,
    notes_updated_at = NULL
WHERE patient_name = 'Ben Meldrum';

-- Verify the cleanup
SELECT 
    id,
    patient_name,
    practitioner_notes,
    notes_updated_by,
    notes_updated_at
FROM biosync_reports
WHERE patient_name = 'Ben Meldrum';