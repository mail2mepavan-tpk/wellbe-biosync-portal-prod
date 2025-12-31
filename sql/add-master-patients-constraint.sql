-- Add unique constraint for master_patients submission_id
-- This is required for the upsert operation with onConflict: 'submission_id'

ALTER TABLE master_patients
  ADD CONSTRAINT master_patients_submission_id_key UNIQUE (submission_id);

-- Verify the constraint was created
SELECT 
    tc.constraint_name, 
    tc.constraint_type,
    kcu.column_name
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
WHERE 
    tc.table_name = 'master_patients' 
    AND tc.constraint_type = 'UNIQUE';