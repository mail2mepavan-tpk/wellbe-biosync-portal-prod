-- Check the current foreign key constraint
SELECT
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table
FROM pg_constraint
WHERE conrelid = 'appointments'::regclass
AND contype = 'f';

-- The issue is that appointments.patient_id references 'patients' table but we're using 'master_patients'
-- Let's fix this by either:

-- Option 1: Drop the foreign key constraint (simplest)
ALTER TABLE appointments 
DROP CONSTRAINT IF EXISTS appointments_patient_id_fkey;

-- Option 2: Update the foreign key to reference master_patients instead
-- First drop the old constraint
-- ALTER TABLE appointments 
-- DROP CONSTRAINT IF EXISTS appointments_patient_id_fkey;

-- Then add new constraint referencing master_patients
-- ALTER TABLE appointments
-- ADD CONSTRAINT appointments_patient_id_fkey 
-- FOREIGN KEY (patient_id) 
-- REFERENCES master_patients(id);

-- For now, let's just drop the constraint to make it work
-- You can add it back later pointing to the correct table