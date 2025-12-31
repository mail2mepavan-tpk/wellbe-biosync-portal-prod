-- Fix appointments table to properly show patient information
-- This script adds missing columns and updates patient data

-- 1. Add missing columns to appointments table
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS patient_phone VARCHAR(50),
ADD COLUMN IF NOT EXISTS patient_email VARCHAR(255);

-- 2. Create index on patient_phone and patient_email for better performance
CREATE INDEX IF NOT EXISTS idx_appointments_patient_phone ON appointments(patient_phone);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_email ON appointments(patient_email);

-- 3. Update existing appointment records with patient information from master_patients
UPDATE appointments a
SET 
    patient_name = COALESCE(a.patient_name, mp.patient_name, mp.first_name || ' ' || mp.last_name),
    patient_phone = COALESCE(a.patient_phone, mp.phone),
    patient_email = COALESCE(a.patient_email, mp.email)
FROM master_patients mp
WHERE a.patient_id = mp.id
AND (a.patient_name IS NULL OR a.patient_name = 'Unknown Patient' OR a.patient_phone IS NULL OR a.patient_email IS NULL);

-- 4. For appointments without patient_id, try to match by name
UPDATE appointments a
SET 
    patient_id = mp.id,
    patient_phone = COALESCE(a.patient_phone, mp.phone),
    patient_email = COALESCE(a.patient_email, mp.email)
FROM master_patients mp
WHERE a.patient_id IS NULL
AND a.patient_name IS NOT NULL
AND (
    a.patient_name = mp.patient_name 
    OR a.patient_name = (mp.first_name || ' ' || mp.last_name)
);

-- 5. Create a trigger function to automatically populate patient info when inserting/updating appointments
CREATE OR REPLACE FUNCTION populate_appointment_patient_info()
RETURNS TRIGGER AS $$
BEGIN
    -- If we have a patient_id, fetch the patient details
    IF NEW.patient_id IS NOT NULL THEN
        SELECT 
            COALESCE(NEW.patient_name, mp.patient_name, mp.first_name || ' ' || mp.last_name),
            COALESCE(NEW.patient_phone, mp.phone),
            COALESCE(NEW.patient_email, mp.email)
        INTO 
            NEW.patient_name,
            NEW.patient_phone,
            NEW.patient_email
        FROM master_patients mp
        WHERE mp.id = NEW.patient_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 6. Create trigger to automatically populate patient info
DROP TRIGGER IF EXISTS populate_appointment_patient_info_trigger ON appointments;
CREATE TRIGGER populate_appointment_patient_info_trigger
BEFORE INSERT OR UPDATE ON appointments
FOR EACH ROW
EXECUTE FUNCTION populate_appointment_patient_info();

-- 7. Update any remaining appointments with 'Unknown Patient' to use a more descriptive name
UPDATE appointments
SET patient_name = 'Patient #' || SUBSTRING(id::text FROM 1 FOR 8)
WHERE patient_name IS NULL OR patient_name = 'Unknown Patient' OR patient_name = '';

-- 8. Create a view that always shows the most up-to-date patient information
CREATE OR REPLACE VIEW appointments_with_patient_details AS
SELECT 
    a.id,
    a.patient_id,
    COALESCE(mp.patient_name, mp.first_name || ' ' || mp.last_name, a.patient_name, 'Patient #' || SUBSTRING(a.id::text FROM 1 FOR 8)) as patient_name,
    COALESCE(mp.phone, a.patient_phone) as patient_phone,
    COALESCE(mp.email, a.patient_email) as patient_email,
    a.appointment_date,
    a.appointment_time,
    a.service,
    a.provider,
    a.appointment_type,
    a.status,
    a.notes,
    a.location,
    a.duration_minutes,
    a.balance_due,
    a.created_at,
    a.created_by,
    a.updated_at,
    a.updated_by,
    mp.preferred_location
FROM appointments a
LEFT JOIN master_patients mp ON a.patient_id = mp.id;

-- 9. Grant permissions on the view
GRANT SELECT ON appointments_with_patient_details TO anon, authenticated;

-- 10. Display summary of updates
SELECT 
    COUNT(*) as total_appointments,
    COUNT(CASE WHEN patient_name IS NOT NULL AND patient_name != 'Unknown Patient' THEN 1 END) as appointments_with_names,
    COUNT(CASE WHEN patient_id IS NOT NULL THEN 1 END) as appointments_with_patient_id,
    COUNT(CASE WHEN balance_due > 0 THEN 1 END) as appointments_with_balance
FROM appointments;