-- Fix Missing Patient Names in patient_forms Table
-- This script populates the patient_name field for forms where it's missing
-- by joining with the master_patients table

-- First, let's see how many forms are affected
SELECT COUNT(*) as forms_without_patient_name
FROM patient_forms
WHERE patient_name IS NULL OR patient_name = '';

-- Show a sample of affected forms
SELECT 
    pf.id,
    pf.patient_id,
    pf.form_type,
    pf.submitted_at,
    mp.first_name,
    mp.last_name,
    mp.first_name || ' ' || mp.last_name as computed_patient_name
FROM patient_forms pf
JOIN master_patients mp ON mp.id = pf.patient_id
WHERE pf.patient_name IS NULL OR pf.patient_name = ''
LIMIT 10;

-- BACKUP: Create a temporary backup of current patient_name values
CREATE TEMP TABLE patient_forms_name_backup AS
SELECT id, patient_name 
FROM patient_forms
WHERE patient_name IS NULL OR patient_name = '';

-- FIX: Update patient_forms with patient names from master_patients
UPDATE patient_forms pf
SET patient_name = mp.first_name || ' ' || mp.last_name,
    updated_at = NOW()
FROM master_patients mp
WHERE pf.patient_id = mp.id
AND (pf.patient_name IS NULL OR pf.patient_name = '');

-- Verify the fix
SELECT COUNT(*) as forms_still_without_name
FROM patient_forms
WHERE patient_name IS NULL OR patient_name = '';

-- Show updated forms (sample)
SELECT 
    id,
    patient_id,
    patient_name,
    form_type,
    submitted_at
FROM patient_forms
WHERE id IN (SELECT id FROM patient_forms_name_backup)
LIMIT 20;

-- Additional fix: Ensure email is in form_data for forms that have it in master_patients
-- This helps with form visibility in some viewers
UPDATE patient_forms pf
SET form_data = 
    CASE 
        WHEN pf.form_data ? 'email' THEN pf.form_data
        ELSE jsonb_set(COALESCE(pf.form_data, '{}'::jsonb), '{email}', to_jsonb(mp.email))
    END,
    updated_at = NOW()
FROM master_patients mp
WHERE pf.patient_id = mp.id
AND mp.email IS NOT NULL
AND (NOT (pf.form_data ? 'email') OR pf.form_data->>'email' = '');

-- Create an index on patient_name for better search performance
CREATE INDEX IF NOT EXISTS idx_patient_forms_patient_name 
ON patient_forms(patient_name);

-- Summary report
SELECT 
    'Fixed Forms' as metric,
    COUNT(*) as count
FROM patient_forms pf
JOIN patient_forms_name_backup b ON b.id = pf.id
WHERE pf.patient_name IS NOT NULL AND pf.patient_name != ''
UNION ALL
SELECT 
    'Still Missing' as metric,
    COUNT(*) as count
FROM patient_forms
WHERE patient_name IS NULL OR patient_name = ''
UNION ALL
SELECT 
    'Total Forms' as metric,
    COUNT(*) as count
FROM patient_forms;

-- Clean up temporary table
DROP TABLE IF EXISTS patient_forms_name_backup;