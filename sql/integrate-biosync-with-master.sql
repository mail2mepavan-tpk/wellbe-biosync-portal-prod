-- ==========================================
-- INTEGRATE BIOSYNC WITH MASTER PATIENT DATABASE
-- ==========================================
-- This makes BioSync use the Master Patient Database as the single source of truth

-- 1. First, let's modify biosync_reports to reference master_patients
ALTER TABLE biosync_reports 
ADD COLUMN IF NOT EXISTS master_patient_id UUID REFERENCES master_patients(id);

-- 2. Create a function to find or create patient in master database
CREATE OR REPLACE FUNCTION find_or_create_master_patient(
    p_first_name TEXT,
    p_last_name TEXT,
    p_email TEXT,
    p_phone TEXT,
    p_source TEXT DEFAULT 'BioSync'
) RETURNS UUID AS $$
DECLARE
    v_patient_id UUID;
BEGIN
    -- First try to find by email
    SELECT id INTO v_patient_id
    FROM master_patients
    WHERE LOWER(email) = LOWER(p_email)
    LIMIT 1;
    
    -- If not found, create new patient
    IF v_patient_id IS NULL THEN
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
            'BioSync System'
        )
        RETURNING id INTO v_patient_id;
    END IF;
    
    RETURN v_patient_id;
END;
$$ LANGUAGE plpgsql;

-- 3. Create trigger to automatically link BioSync submissions to master patients
CREATE OR REPLACE FUNCTION link_biosync_to_master()
RETURNS TRIGGER AS $$
DECLARE
    v_master_id UUID;
    v_first_name TEXT;
    v_last_name TEXT;
    v_email TEXT;
    v_phone TEXT;
BEGIN
    -- Extract data from form_data JSON
    v_first_name := COALESCE(NEW.form_data->>'first_name', split_part(NEW.patient_name, ' ', 1));
    v_last_name := COALESCE(NEW.form_data->>'last_name', split_part(NEW.patient_name, ' ', 2));
    v_email := COALESCE(NEW.patient_email, NEW.form_data->>'email');
    v_phone := COALESCE(NEW.patient_phone, NEW.form_data->>'phone');
    
    -- Find or create master patient
    v_master_id := find_or_create_master_patient(
        v_first_name,
        v_last_name,
        v_email,
        v_phone,
        'BioSync Form'
    );
    
    -- Link to master patient
    NEW.master_patient_id := v_master_id;
    
    -- Also add BioSync service to patient services
    INSERT INTO master_patient_services (
        patient_id,
        service_name,
        service_category,
        status,
        first_inquiry_date,
        service_notes
    ) VALUES (
        v_master_id,
        'BioSync Consultation',
        'program',
        'active',
        CURRENT_DATE,
        'Submitted BioSync health assessment form'
    ) ON CONFLICT DO NOTHING;
    
    -- Add note about BioSync submission
    INSERT INTO master_patient_notes (
        patient_id,
        note_type,
        note_text,
        created_by
    ) VALUES (
        v_master_id,
        'general',
        'Patient submitted BioSync health assessment form. Report ID: ' || NEW.id,
        'BioSync System'
    );
    
    -- If they selected services, add those too
    IF NEW.form_data->'services[]' IS NOT NULL THEN
        -- Add each selected service
        INSERT INTO master_patient_services (patient_id, service_name, service_category, status)
        SELECT 
            v_master_id,
            service_value,
            CASE 
                WHEN service_value IN ('Chiropractic') THEN 'chiropractic'
                WHEN service_value IN ('Massage', 'Dry Needling', 'Cupping') THEN 'therapy'
                WHEN service_value IN ('Blood Labs', 'Blood / Urine Testing') THEN 'diagnostic'
                ELSE 'wellness'
            END,
            'interested'
        FROM jsonb_array_elements_text(
            CASE 
                WHEN jsonb_typeof(NEW.form_data->'services[]') = 'array' 
                THEN NEW.form_data->'services[]'
                ELSE '[]'::jsonb
            END
        ) AS service_value
        ON CONFLICT DO NOTHING;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Create the trigger
DROP TRIGGER IF EXISTS trigger_link_biosync_to_master ON biosync_reports;
CREATE TRIGGER trigger_link_biosync_to_master
    BEFORE INSERT OR UPDATE ON biosync_reports
    FOR EACH ROW
    EXECUTE FUNCTION link_biosync_to_master();

-- 5. Update existing BioSync reports to link with master patients
UPDATE biosync_reports br
SET master_patient_id = (
    SELECT find_or_create_master_patient(
        COALESCE(br.form_data->>'first_name', split_part(br.patient_name, ' ', 1)),
        COALESCE(br.form_data->>'last_name', split_part(br.patient_name, ' ', 2)),
        COALESCE(br.patient_email, br.form_data->>'email'),
        COALESCE(br.patient_phone, br.form_data->>'phone'),
        'BioSync Historical'
    )
)
WHERE master_patient_id IS NULL;

-- 6. Create view to show BioSync reports with master patient data
CREATE OR REPLACE VIEW biosync_reports_with_master AS
SELECT 
    br.*,
    mp.patient_id as master_patient_number,
    mp.first_name,
    mp.last_name,
    mp.patient_type,
    mp.first_visit_date
FROM biosync_reports br
LEFT JOIN master_patients mp ON br.master_patient_id = mp.id;

-- 7. Now let's make sure Ben Meldrum's BioSync report is linked
UPDATE biosync_reports
SET master_patient_id = (
    SELECT id FROM master_patients WHERE patient_id = 'BW-2025-00001'
)
WHERE patient_name = 'Ben Meldrum' 
   OR patient_email = 'ben.meldrum@example.com';

-- Verify the integration
SELECT 
    mp.patient_id,
    mp.first_name || ' ' || mp.last_name as name,
    COUNT(DISTINCT br.id) as biosync_reports,
    COUNT(DISTINCT ps.id) as services_interested
FROM master_patients mp
LEFT JOIN biosync_reports br ON mp.id = br.master_patient_id
LEFT JOIN master_patient_services ps ON mp.id = ps.patient_id
GROUP BY mp.patient_id, mp.first_name, mp.last_name
ORDER BY mp.patient_id;