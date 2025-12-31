-- ================================================
-- UNIFY CLIENT ID SYSTEM ACROSS ALL PLATFORMS
-- ================================================
-- This ensures BioSync, Total Transformation, and all future systems
-- use the same client_id from the master patient database
-- Date: 2025-08-19

-- Step 1: Add client_id reference to BioSync system
-- ================================================
ALTER TABLE biosync_patients 
ADD COLUMN IF NOT EXISTS master_client_id TEXT REFERENCES master_patients(client_id);

ALTER TABLE biosync_reports
ADD COLUMN IF NOT EXISTS master_client_id TEXT;

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_biosync_patients_master_client_id ON biosync_patients(master_client_id);
CREATE INDEX IF NOT EXISTS idx_biosync_reports_master_client_id ON biosync_reports(master_client_id);

-- Step 2: Update existing BioSync records with master client_id
-- ================================================
UPDATE biosync_patients bp
SET master_client_id = mp.client_id
FROM master_patients mp
WHERE bp.master_patient_id = mp.id
AND bp.master_client_id IS NULL;

UPDATE biosync_reports br
SET master_client_id = mp.client_id
FROM biosync_patients bp
JOIN master_patients mp ON bp.master_patient_id = mp.id
WHERE br.patient_id = bp.id
AND br.master_client_id IS NULL;

-- Step 3: Create a unified view for patient lookups
-- ================================================
CREATE OR REPLACE VIEW unified_patient_view AS
SELECT 
    mp.id as master_id,
    mp.client_id,
    mp.patient_id as legacy_id,
    mp.first_name,
    mp.last_name,
    mp.email,
    mp.phone,
    mp.patient_type,
    mp.status,
    mp.first_visit_location,
    mp.tt_enrollment_status,
    -- BioSync data
    bp.id as biosync_patient_id,
    bp.patient_id as biosync_legacy_id,
    COUNT(DISTINCT br.id) as biosync_report_count,
    MAX(br.created_at) as last_biosync_date,
    -- TT data
    COUNT(DISTINCT ti.id) as tt_intake_count,
    MAX(ti.created_at) as tt_enrollment_date,
    COUNT(DISTINCT twf.id) as tt_checkin_count
FROM master_patients mp
LEFT JOIN biosync_patients bp ON bp.master_patient_id = mp.id
LEFT JOIN biosync_reports br ON br.patient_id = bp.id
LEFT JOIN tt_intakes ti ON ti.patient_id = mp.id
LEFT JOIN tt_weekly_followups twf ON twf.patient_id = mp.id
GROUP BY 
    mp.id, mp.client_id, mp.patient_id, mp.first_name, mp.last_name, 
    mp.email, mp.phone, mp.patient_type, mp.status, mp.first_visit_location,
    mp.tt_enrollment_status, bp.id, bp.patient_id;

-- Step 4: Create function to ensure all systems use master client_id
-- ================================================
CREATE OR REPLACE FUNCTION get_or_create_master_patient(
    p_email TEXT,
    p_phone TEXT,
    p_first_name TEXT,
    p_last_name TEXT,
    p_source TEXT DEFAULT 'unknown'
) RETURNS TABLE (
    id UUID,
    client_id TEXT,
    is_new BOOLEAN
) AS $$
DECLARE
    v_patient_record RECORD;
    v_is_new BOOLEAN := false;
BEGIN
    -- First try to find by email
    IF p_email IS NOT NULL AND p_email != '' THEN
        SELECT * INTO v_patient_record
        FROM master_patients
        WHERE LOWER(email) = LOWER(p_email)
        LIMIT 1;
    END IF;
    
    -- If not found by email, try phone
    IF v_patient_record IS NULL AND p_phone IS NOT NULL AND p_phone != '' THEN
        SELECT * INTO v_patient_record
        FROM master_patients
        WHERE regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace(p_phone, '[^0-9]', '', 'g')
        LIMIT 1;
    END IF;
    
    -- If still not found, create new patient
    IF v_patient_record IS NULL THEN
        v_is_new := true;
        INSERT INTO master_patients (
            first_name,
            last_name,
            email,
            phone,
            patient_type,
            referral_source,
            created_by
        ) VALUES (
            p_first_name,
            p_last_name,
            p_email,
            p_phone,
            'prospective',
            p_source,
            p_source || '-system'
        )
        RETURNING * INTO v_patient_record;
    END IF;
    
    RETURN QUERY
    SELECT 
        v_patient_record.id,
        v_patient_record.client_id,
        v_is_new;
END;
$$ LANGUAGE plpgsql;

-- Step 5: Update BioSync handler behavior
-- ================================================
-- Create trigger to auto-link BioSync patients to master
CREATE OR REPLACE FUNCTION link_biosync_to_master()
RETURNS TRIGGER AS $$
DECLARE
    v_master_record RECORD;
BEGIN
    -- Skip if already linked
    IF NEW.master_patient_id IS NOT NULL THEN
        RETURN NEW;
    END IF;
    
    -- Try to find master patient by email
    IF NEW.email IS NOT NULL THEN
        SELECT * INTO v_master_record
        FROM get_or_create_master_patient(
            NEW.email,
            NEW.mobile_phone,
            NEW.first_name,
            NEW.last_name,
            'biosync'
        );
        
        NEW.master_patient_id := v_master_record.id;
        NEW.master_client_id := v_master_record.client_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to BioSync patients
DROP TRIGGER IF EXISTS biosync_master_link_trigger ON biosync_patients;
CREATE TRIGGER biosync_master_link_trigger
    BEFORE INSERT OR UPDATE ON biosync_patients
    FOR EACH ROW
    EXECUTE FUNCTION link_biosync_to_master();

-- Step 6: Create unified patient lookup function
-- ================================================
CREATE OR REPLACE FUNCTION lookup_patient_unified(p_identifier TEXT)
RETURNS TABLE (
    master_id UUID,
    client_id TEXT,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    phone TEXT,
    has_biosync BOOLEAN,
    has_tt BOOLEAN,
    biosync_reports INTEGER,
    tt_checkins INTEGER,
    lookup_method TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.master_id,
        u.client_id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.biosync_report_count > 0 as has_biosync,
        u.tt_intake_count > 0 as has_tt,
        u.biosync_report_count::INTEGER as biosync_reports,
        u.tt_checkin_count::INTEGER as tt_checkins,
        CASE 
            WHEN p_identifier ILIKE '%@%' THEN 'email'
            WHEN p_identifier ~ '^[0-9\-\(\)\ ]+$' THEN 'phone'
            WHEN p_identifier LIKE 'BW%' THEN 'client_id'
            ELSE 'unknown'
        END as lookup_method
    FROM unified_patient_view u
    WHERE 
        LOWER(u.email) = LOWER(p_identifier)
        OR regexp_replace(u.phone, '[^0-9]', '', 'g') = regexp_replace(p_identifier, '[^0-9]', '', 'g')
        OR u.client_id = UPPER(p_identifier)
        OR u.legacy_id = p_identifier
        OR u.biosync_legacy_id = p_identifier
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Step 7: Update statistics
-- ================================================
-- Show current state of ID unification
SELECT 
    'Master Patients' as system,
    COUNT(*) as total_records,
    COUNT(client_id) as has_client_id,
    COUNT(DISTINCT client_id) as unique_client_ids
FROM master_patients
UNION ALL
SELECT 
    'BioSync Patients' as system,
    COUNT(*) as total_records,
    COUNT(master_client_id) as has_client_id,
    COUNT(DISTINCT master_client_id) as unique_client_ids
FROM biosync_patients
UNION ALL
SELECT 
    'TT Intakes' as system,
    COUNT(*) as total_records,
    COUNT(DISTINCT mp.client_id) as has_client_id,
    COUNT(DISTINCT mp.client_id) as unique_client_ids
FROM tt_intakes ti
JOIN master_patients mp ON ti.patient_id = mp.id;