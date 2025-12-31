-- Fix Patient Forms Schema Issue
-- The patient_forms table doesn't have a patient_name column, but code expects it
-- This script provides multiple solutions

-- SOLUTION 1: Add patient_name column to patient_forms table (RECOMMENDED)
-- This is the simplest fix that makes the table match what the code expects
ALTER TABLE patient_forms 
ADD COLUMN IF NOT EXISTS patient_name VARCHAR(255);

-- Update existing records with patient names from master_patients
UPDATE patient_forms pf
SET patient_name = mp.first_name || ' ' || mp.last_name
FROM master_patients mp
WHERE pf.patient_id = mp.id
AND pf.patient_name IS NULL;

-- SOLUTION 2: Create an index on the new column for better performance
CREATE INDEX IF NOT EXISTS idx_patient_forms_patient_name 
ON patient_forms(patient_name);

-- SOLUTION 3: Update the view to ensure it's current
-- The view already exists and includes patient_name, so ensure it's accessible
GRANT SELECT ON patient_forms_view TO authenticated;
GRANT SELECT ON patient_forms_view TO anon;

-- SOLUTION 4: Create a trigger to automatically populate patient_name on insert/update
CREATE OR REPLACE FUNCTION populate_patient_name()
RETURNS TRIGGER AS $$
BEGIN
    -- Only populate if patient_name is NULL and patient_id is provided
    IF NEW.patient_name IS NULL AND NEW.patient_id IS NOT NULL THEN
        SELECT first_name || ' ' || last_name
        INTO NEW.patient_name
        FROM master_patients
        WHERE id = NEW.patient_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS populate_patient_name_trigger ON patient_forms;
CREATE TRIGGER populate_patient_name_trigger
BEFORE INSERT OR UPDATE ON patient_forms
FOR EACH ROW
EXECUTE FUNCTION populate_patient_name();

-- Verify the changes
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns
WHERE table_name = 'patient_forms'
AND column_name = 'patient_name';