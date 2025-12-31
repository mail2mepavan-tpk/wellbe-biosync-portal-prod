-- Add archive system to master_patients table
-- This allows soft deletion/archiving of patient records
-- Created: September 12, 2025

-- Add archive-related columns if they don't exist
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS archived_by VARCHAR(255),
ADD COLUMN IF NOT EXISTS archive_reason TEXT;

-- Add comments to explain the columns
COMMENT ON COLUMN master_patients.is_archived IS 'Indicates if the patient record is archived (soft deleted)';
COMMENT ON COLUMN master_patients.archived_at IS 'Timestamp when the patient was archived';
COMMENT ON COLUMN master_patients.archived_by IS 'Username or email of the staff member who archived the patient';
COMMENT ON COLUMN master_patients.archive_reason IS 'Optional reason for archiving the patient';

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_master_patients_archived ON master_patients(is_archived);
CREATE INDEX IF NOT EXISTS idx_master_patients_archived_at ON master_patients(archived_at);

-- Create a view for active (non-archived) patients
CREATE OR REPLACE VIEW active_patients AS
SELECT * FROM master_patients 
WHERE is_archived = false OR is_archived IS NULL;

-- Create a view for archived patients only
CREATE OR REPLACE VIEW archived_patients AS
SELECT * FROM master_patients 
WHERE is_archived = true;

-- Function to archive a patient
CREATE OR REPLACE FUNCTION archive_patient(
    p_patient_id UUID,
    p_archived_by VARCHAR(255),
    p_reason TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
BEGIN
    UPDATE master_patients
    SET 
        is_archived = true,
        archived_at = NOW(),
        archived_by = p_archived_by,
        archive_reason = p_reason,
        is_active = false
    WHERE id = p_patient_id;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Function to unarchive (restore) a patient
CREATE OR REPLACE FUNCTION unarchive_patient(
    p_patient_id UUID,
    p_restored_by VARCHAR(255)
) RETURNS BOOLEAN AS $$
BEGIN
    UPDATE master_patients
    SET 
        is_archived = false,
        archived_at = NULL,
        archived_by = NULL,
        archive_reason = NULL,
        is_active = true
    WHERE id = p_patient_id;
    
    -- Log the restoration in activity logs if the table exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'activity_logs') THEN
        INSERT INTO activity_logs (
            user_name,
            action_type,
            action_details,
            created_at
        ) VALUES (
            p_restored_by,
            'patient_unarchived',
            jsonb_build_object('patient_id', p_patient_id),
            NOW()
        );
    END IF;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Create an audit trigger to log archive actions
CREATE OR REPLACE FUNCTION log_patient_archive_action() RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_archived = true AND (OLD.is_archived = false OR OLD.is_archived IS NULL) THEN
        -- Patient was archived
        IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'activity_logs') THEN
            INSERT INTO activity_logs (
                user_name,
                action_type,
                action_details,
                created_at
            ) VALUES (
                NEW.archived_by,
                'patient_archived',
                jsonb_build_object(
                    'patient_id', NEW.id,
                    'patient_name', NEW.first_name || ' ' || NEW.last_name,
                    'reason', NEW.archive_reason
                ),
                NOW()
            );
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
DROP TRIGGER IF EXISTS patient_archive_audit ON master_patients;
CREATE TRIGGER patient_archive_audit
AFTER UPDATE OF is_archived ON master_patients
FOR EACH ROW
EXECUTE FUNCTION log_patient_archive_action();

-- Verify the changes
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'master_patients' 
AND column_name IN ('is_archived', 'archived_at', 'archived_by', 'archive_reason')
ORDER BY column_name;