-- Add soft delete columns to master_patients table
-- This allows patients to be "deleted" but recoverable from trash

-- Add deleted status columns
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
ADD COLUMN IF NOT EXISTS deleted_by VARCHAR(255) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS deletion_reason TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE;

-- Create index for faster queries on deleted patients
CREATE INDEX IF NOT EXISTS idx_master_patients_deleted 
ON master_patients(is_deleted, deleted_at) 
WHERE is_deleted = TRUE;

-- Create index for non-deleted patients (most common query)
CREATE INDEX IF NOT EXISTS idx_master_patients_active 
ON master_patients(is_deleted) 
WHERE is_deleted = FALSE;

-- Add automatic cleanup function for patients deleted more than 60 days ago
CREATE OR REPLACE FUNCTION cleanup_old_deleted_patients()
RETURNS INTEGER AS $$
DECLARE
    cleanup_count INTEGER := 0;
    patient_record RECORD;
BEGIN
    -- Log the cleanup start
    RAISE NOTICE 'Starting cleanup of patients deleted more than 60 days ago';
    
    -- Find patients deleted more than 60 days ago
    FOR patient_record IN 
        SELECT id, first_name, last_name, deleted_at 
        FROM master_patients 
        WHERE is_deleted = TRUE 
        AND deleted_at < NOW() - INTERVAL '60 days'
    LOOP
        -- Log each patient being permanently deleted
        RAISE NOTICE 'Permanently deleting patient: % % (ID: %, deleted: %)', 
            patient_record.first_name, patient_record.last_name, 
            patient_record.id, patient_record.deleted_at;
            
        -- Permanently delete the patient and all related records
        DELETE FROM master_patients WHERE id = patient_record.id;
        
        cleanup_count := cleanup_count + 1;
    END LOOP;
    
    RAISE NOTICE 'Cleanup complete. Permanently deleted % patients.', cleanup_count;
    RETURN cleanup_count;
END;
$$ LANGUAGE plpgsql;

-- Create a view for active (non-deleted) patients
CREATE OR REPLACE VIEW active_patients AS
SELECT * FROM master_patients 
WHERE is_deleted = FALSE OR is_deleted IS NULL;

-- Create a view for deleted patients (trash can)
CREATE OR REPLACE VIEW deleted_patients AS
SELECT 
    *,
    EXTRACT(DAY FROM (NOW() - deleted_at)) AS days_in_trash,
    (deleted_at + INTERVAL '60 days') AS permanent_deletion_date
FROM master_patients 
WHERE is_deleted = TRUE
ORDER BY deleted_at DESC;

-- Grant permissions
GRANT SELECT ON active_patients TO authenticated;
GRANT SELECT ON deleted_patients TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_old_deleted_patients() TO authenticated;

-- Add comments for documentation
COMMENT ON COLUMN master_patients.deleted_at IS 'Timestamp when patient was soft deleted';
COMMENT ON COLUMN master_patients.deleted_by IS 'User who deleted the patient';
COMMENT ON COLUMN master_patients.deletion_reason IS 'Reason for deleting the patient';
COMMENT ON COLUMN master_patients.is_deleted IS 'True if patient is in trash, false if active';
COMMENT ON FUNCTION cleanup_old_deleted_patients() IS 'Permanently deletes patients that have been in trash for more than 60 days';

-- Example of how to use:
-- Soft delete a patient: UPDATE master_patients SET is_deleted = TRUE, deleted_at = NOW(), deleted_by = 'staff@email.com', deletion_reason = 'Duplicate record' WHERE id = 'patient-uuid';
-- Restore a patient: UPDATE master_patients SET is_deleted = FALSE, deleted_at = NULL, deleted_by = NULL, deletion_reason = NULL WHERE id = 'patient-uuid';
-- Manual cleanup: SELECT cleanup_old_deleted_patients();