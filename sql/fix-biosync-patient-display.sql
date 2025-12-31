-- Quick fix: Add master patient number to biosync_reports table
ALTER TABLE biosync_reports 
ADD COLUMN IF NOT EXISTS master_patient_number TEXT;

-- Update with the actual patient numbers
UPDATE biosync_reports br
SET master_patient_number = mp.patient_id
FROM master_patients mp
WHERE br.master_patient_id = mp.id;

-- Create a trigger to automatically set this for new records
CREATE OR REPLACE FUNCTION update_master_patient_number()
RETURNS TRIGGER AS $$
BEGIN
    -- Get the patient number from master_patients
    SELECT patient_id INTO NEW.master_patient_number
    FROM master_patients
    WHERE id = NEW.master_patient_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
DROP TRIGGER IF EXISTS trigger_update_master_patient_number ON biosync_reports;
CREATE TRIGGER trigger_update_master_patient_number
    BEFORE INSERT OR UPDATE OF master_patient_id ON biosync_reports
    FOR EACH ROW
    WHEN (NEW.master_patient_id IS NOT NULL)
    EXECUTE FUNCTION update_master_patient_number();

-- Verify the update
SELECT 
    br.patient_name,
    br.patient_email,
    mp.patient_id as master_patient_number,
    br.master_patient_id as master_patient_uuid
FROM biosync_reports br
LEFT JOIN master_patients mp ON br.master_patient_id = mp.id
ORDER BY br.created_at DESC;