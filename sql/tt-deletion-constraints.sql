-- ==========================================
-- TOTAL TRANSFORMATION DELETION CONSTRAINTS
-- ==========================================
-- This implements deletion constraints to ensure proper data integrity
-- Must delete from TT/BioSync before deleting from master_patients
-- Created: 2025-08-14

-- ==========================================
-- PART 1: ADD DELETION FLAGS TO MASTER PATIENTS
-- ==========================================
-- Add columns to track if patient can be deleted
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS has_tt_data BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS has_biosync_data BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS can_delete BOOLEAN GENERATED ALWAYS AS 
    (NOT has_tt_data AND NOT has_biosync_data) STORED;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_master_patients_has_tt_data ON master_patients(has_tt_data);
CREATE INDEX IF NOT EXISTS idx_master_patients_has_biosync_data ON master_patients(has_biosync_data);
CREATE INDEX IF NOT EXISTS idx_master_patients_can_delete ON master_patients(can_delete);

-- ==========================================
-- PART 2: UPDATE FLAGS BASED ON EXISTING DATA
-- ==========================================
-- Update TT data flag
UPDATE master_patients mp
SET has_tt_data = EXISTS (
    SELECT 1 FROM tt_intakes WHERE patient_id = mp.id
    UNION ALL
    SELECT 1 FROM tt_weekly_followups WHERE patient_id = mp.id
    UNION ALL
    SELECT 1 FROM tt_weekly_plans WHERE patient_id = mp.id
    UNION ALL
    SELECT 1 FROM tt_program_metrics WHERE patient_id = mp.id
    UNION ALL
    SELECT 1 FROM tt_practitioner_notes WHERE patient_id = mp.id
    UNION ALL
    SELECT 1 FROM tt_documents WHERE patient_id = mp.id
    UNION ALL
    SELECT 1 FROM tt_checkins WHERE patient_id = mp.id
    UNION ALL
    SELECT 1 FROM tt_forms_sent WHERE patient_id = mp.id
)
OR tt_enrollment_status IS NOT NULL;

-- Update BioSync data flag
UPDATE master_patients mp
SET has_biosync_data = EXISTS (
    SELECT 1 FROM biosync_reports WHERE master_patient_id = mp.id
    UNION ALL
    SELECT 1 FROM biosync_patients WHERE email = mp.email
    UNION ALL
    SELECT 1 FROM biosync_blood_work WHERE patient_id IN (
        SELECT id FROM biosync_patients WHERE email = mp.email
    )
);

-- ==========================================
-- PART 3: CREATE TRIGGER TO MAINTAIN FLAGS
-- ==========================================
-- Function to update TT data flag
CREATE OR REPLACE FUNCTION update_tt_data_flag()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE master_patients SET has_tt_data = TRUE WHERE id = NEW.patient_id;
    ELSIF TG_OP = 'DELETE' THEN
        -- Check if any TT data still exists
        UPDATE master_patients mp
        SET has_tt_data = EXISTS (
            SELECT 1 FROM tt_intakes WHERE patient_id = mp.id
            UNION ALL
            SELECT 1 FROM tt_weekly_followups WHERE patient_id = mp.id
            UNION ALL
            SELECT 1 FROM tt_weekly_plans WHERE patient_id = mp.id
            UNION ALL
            SELECT 1 FROM tt_program_metrics WHERE patient_id = mp.id
            UNION ALL
            SELECT 1 FROM tt_practitioner_notes WHERE patient_id = mp.id
            UNION ALL
            SELECT 1 FROM tt_documents WHERE patient_id = mp.id
            UNION ALL
            SELECT 1 FROM tt_checkins WHERE patient_id = mp.id
            UNION ALL
            SELECT 1 FROM tt_forms_sent WHERE patient_id = mp.id
        )
        OR tt_enrollment_status IS NOT NULL
        WHERE id = OLD.patient_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create triggers on all TT tables
CREATE TRIGGER update_tt_flag_intakes
AFTER INSERT OR DELETE ON tt_intakes
FOR EACH ROW EXECUTE FUNCTION update_tt_data_flag();

CREATE TRIGGER update_tt_flag_followups
AFTER INSERT OR DELETE ON tt_weekly_followups
FOR EACH ROW EXECUTE FUNCTION update_tt_data_flag();

CREATE TRIGGER update_tt_flag_plans
AFTER INSERT OR DELETE ON tt_weekly_plans
FOR EACH ROW EXECUTE FUNCTION update_tt_data_flag();

CREATE TRIGGER update_tt_flag_metrics
AFTER INSERT OR DELETE ON tt_program_metrics
FOR EACH ROW EXECUTE FUNCTION update_tt_data_flag();

CREATE TRIGGER update_tt_flag_notes
AFTER INSERT OR DELETE ON tt_practitioner_notes
FOR EACH ROW EXECUTE FUNCTION update_tt_data_flag();

CREATE TRIGGER update_tt_flag_documents
AFTER INSERT OR DELETE ON tt_documents
FOR EACH ROW EXECUTE FUNCTION update_tt_data_flag();

CREATE TRIGGER update_tt_flag_checkins
AFTER INSERT OR DELETE ON tt_checkins
FOR EACH ROW EXECUTE FUNCTION update_tt_data_flag();

CREATE TRIGGER update_tt_flag_forms
AFTER INSERT OR DELETE ON tt_forms_sent
FOR EACH ROW EXECUTE FUNCTION update_tt_data_flag();

-- ==========================================
-- PART 4: CREATE DELETION CONSTRAINT
-- ==========================================
-- Function to check if patient can be deleted
CREATE OR REPLACE FUNCTION check_can_delete_patient()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.has_tt_data = TRUE THEN
        RAISE EXCEPTION 'Cannot delete patient with Total Transformation data. Delete TT data first.';
    END IF;
    
    IF OLD.has_biosync_data = TRUE THEN
        RAISE EXCEPTION 'Cannot delete patient with BioSync data. Delete BioSync data first.';
    END IF;
    
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to prevent deletion
CREATE TRIGGER prevent_patient_deletion
BEFORE DELETE ON master_patients
FOR EACH ROW EXECUTE FUNCTION check_can_delete_patient();

-- ==========================================
-- PART 5: CLEANUP FUNCTION FOR TT DATA
-- ==========================================
-- Complete cleanup function that removes ALL TT data for a patient
CREATE OR REPLACE FUNCTION cleanup_tt_patient_data(p_patient_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_result JSONB;
    v_deleted_counts JSONB := '{}'::JSONB;
    v_count INTEGER;
BEGIN
    -- Delete from all TT tables (in correct order to avoid FK constraints)
    
    -- 1. Delete check-ins
    DELETE FROM tt_checkins WHERE patient_id = p_patient_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    v_deleted_counts := v_deleted_counts || jsonb_build_object('checkins', v_count);
    
    -- 2. Delete forms sent
    DELETE FROM tt_forms_sent WHERE patient_id = p_patient_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    v_deleted_counts := v_deleted_counts || jsonb_build_object('forms_sent', v_count);
    
    -- 3. Delete documents
    DELETE FROM tt_documents WHERE patient_id = p_patient_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    v_deleted_counts := v_deleted_counts || jsonb_build_object('documents', v_count);
    
    -- 4. Delete practitioner notes
    DELETE FROM tt_practitioner_notes WHERE patient_id = p_patient_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    v_deleted_counts := v_deleted_counts || jsonb_build_object('notes', v_count);
    
    -- 5. Delete program metrics
    DELETE FROM tt_program_metrics WHERE patient_id = p_patient_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    v_deleted_counts := v_deleted_counts || jsonb_build_object('metrics', v_count);
    
    -- 6. Delete weekly plans
    DELETE FROM tt_weekly_plans WHERE patient_id = p_patient_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    v_deleted_counts := v_deleted_counts || jsonb_build_object('plans', v_count);
    
    -- 7. Delete weekly followups
    DELETE FROM tt_weekly_followups WHERE patient_id = p_patient_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    v_deleted_counts := v_deleted_counts || jsonb_build_object('followups', v_count);
    
    -- 8. Delete intakes
    DELETE FROM tt_intakes WHERE patient_id = p_patient_id;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    v_deleted_counts := v_deleted_counts || jsonb_build_object('intakes', v_count);
    
    -- 9. Clear TT fields from master_patients
    UPDATE master_patients 
    SET tt_enrollment_status = NULL,
        tt_enrollment_date = NULL,
        tt_program_id = NULL,
        tt_current_week = NULL,
        tt_location = NULL,
        updated_at = NOW()
    WHERE id = p_patient_id;
    
    -- 10. Remove TT-related services
    DELETE FROM master_patient_services 
    WHERE patient_id = p_patient_id 
    AND service_name IN ('Total Transformation Program', 'PROG-TRANSFORM');
    
    -- 11. Remove TT-related tags
    DELETE FROM master_patient_tags 
    WHERE patient_id = p_patient_id 
    AND (tag_name LIKE 'TT%' OR tag_name LIKE 'Total Transformation%');
    
    -- 12. Add audit log entry
    INSERT INTO tt_audit_log (patient_id, action, details, performed_by)
    VALUES (
        p_patient_id, 
        'patient_deleted_from_tt',
        jsonb_build_object(
            'deleted_counts', v_deleted_counts,
            'timestamp', NOW()
        ),
        COALESCE(current_setting('app.current_user', true), 'system')
    );
    
    v_result := jsonb_build_object(
        'success', true,
        'patient_id', p_patient_id,
        'deleted_counts', v_deleted_counts,
        'message', 'All Total Transformation data has been deleted'
    );
    
    RETURN v_result;
EXCEPTION
    WHEN OTHERS THEN
        v_result := jsonb_build_object(
            'success', false,
            'error', SQLERRM,
            'patient_id', p_patient_id
        );
        RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- PART 6: HELPER VIEWS
-- ==========================================
-- View to see patients that can be deleted
CREATE OR REPLACE VIEW deletable_patients AS
SELECT 
    id,
    patient_id,
    first_name,
    last_name,
    email,
    has_tt_data,
    has_biosync_data,
    can_delete,
    CASE 
        WHEN has_tt_data THEN 'Has Total Transformation data'
        WHEN has_biosync_data THEN 'Has BioSync data'
        ELSE 'Can be deleted'
    END as deletion_status
FROM master_patients
ORDER BY can_delete DESC, last_name, first_name;

-- View to see TT enrollment status
CREATE OR REPLACE VIEW tt_enrollment_summary AS
SELECT 
    mp.id,
    mp.patient_id,
    mp.first_name || ' ' || mp.last_name as patient_name,
    mp.email,
    mp.tt_enrollment_status,
    mp.tt_program_id,
    mp.tt_current_week,
    mp.tt_enrollment_date,
    COUNT(DISTINCT ti.id) as intake_count,
    COUNT(DISTINCT twf.id) as followup_count,
    COUNT(DISTINCT twp.id) as plan_count,
    mp.has_tt_data,
    mp.can_delete
FROM master_patients mp
LEFT JOIN tt_intakes ti ON mp.id = ti.patient_id
LEFT JOIN tt_weekly_followups twf ON mp.id = twf.patient_id
LEFT JOIN tt_weekly_plans twp ON mp.id = twp.patient_id
WHERE mp.tt_enrollment_status IS NOT NULL
   OR mp.has_tt_data = TRUE
GROUP BY mp.id, mp.patient_id, mp.first_name, mp.last_name, mp.email,
         mp.tt_enrollment_status, mp.tt_program_id, mp.tt_current_week,
         mp.tt_enrollment_date, mp.has_tt_data, mp.can_delete
ORDER BY mp.tt_enrollment_date DESC;

-- ==========================================
-- USAGE EXAMPLES
-- ==========================================
/*
-- To delete a patient from TT:
SELECT cleanup_tt_patient_data('patient-uuid-here');

-- To check if a patient can be deleted from master:
SELECT * FROM deletable_patients WHERE email = 'patient@email.com';

-- To see all TT enrolled patients:
SELECT * FROM tt_enrollment_summary;

-- To force check deletion flags:
UPDATE master_patients SET has_tt_data = FALSE WHERE id = 'uuid';
-- (triggers will automatically recalculate)
*/

COMMENT ON FUNCTION cleanup_tt_patient_data IS 'Completely removes all Total Transformation data for a patient';
COMMENT ON VIEW deletable_patients IS 'Shows which patients can be deleted from master database';
COMMENT ON VIEW tt_enrollment_summary IS 'Summary of all TT enrolled patients and their data';