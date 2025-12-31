-- ==========================================
-- RESTORE BEN'S PRACTITIONER NOTES
-- ==========================================

-- Add back the practitioner notes for Ben Meldrum
UPDATE public.biosync_reports 
SET 
    practitioner_notes = 'Initial consultation completed. Patient shows signs of low testosterone (419 ng/dL) and metabolic dysfunction. Recommended comprehensive hormone optimization protocol including:
- Testosterone replacement therapy evaluation
- Metabolic panel follow-up in 6 weeks
- Lifestyle modifications for insulin sensitivity
- Consider peptide therapy for growth hormone support

Follow-up appointment scheduled for hormone therapy consultation.',
    notes_updated_by = 'Dr. Smith',
    notes_updated_at = NOW()
WHERE patient_name = 'Ben Meldrum';

-- Verify the notes are back
SELECT 
    id,
    patient_name,
    practitioner_notes,
    notes_updated_by,
    notes_updated_at
FROM biosync_reports
WHERE patient_name = 'Ben Meldrum';