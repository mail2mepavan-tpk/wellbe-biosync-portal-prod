-- EASIEST FIX 1: Create the missing lookup_patient function
-- This fixes the patient lookup for check-ins
CREATE OR REPLACE FUNCTION lookup_patient(p_identifier VARCHAR)
RETURNS TABLE (
    id UUID,
    first_name VARCHAR,
    last_name VARCHAR,
    email VARCHAR,
    phone VARCHAR,
    client_id VARCHAR,
    legacy_id VARCHAR,
    date_of_birth DATE,
    address_1 VARCHAR,
    address_2 VARCHAR,
    city VARCHAR,
    state VARCHAR,
    zip VARCHAR,
    patient_type VARCHAR,
    date_added TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    preferred_location VARCHAR,
    notes TEXT
) AS $$
DECLARE
    v_cleaned_phone VARCHAR;
BEGIN
    -- Clean phone number if needed
    v_cleaned_phone := regexp_replace(p_identifier, '[^0-9]', '', 'g');
    
    RETURN QUERY
    SELECT 
        mp.id, mp.first_name, mp.last_name, mp.email, mp.phone,
        mp.client_id, mp.legacy_id, mp.date_of_birth,
        mp.address_1, mp.address_2, mp.city, mp.state, mp.zip,
        mp.patient_type, mp.date_added, mp.created_at, mp.updated_at,
        mp.preferred_location, mp.notes
    FROM master_patients mp
    WHERE 
        LOWER(mp.email) = LOWER(p_identifier)
        OR mp.phone = v_cleaned_phone
        OR mp.client_id = p_identifier
        OR mp.legacy_id = p_identifier
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- EASIEST FIX 2: Link today's check-ins to master patients
-- This will attempt to link any unlinked check-ins from today
UPDATE patient_checkins pc
SET master_patient_id = mp.id
FROM master_patients mp
WHERE pc.master_patient_id IS NULL
  AND pc.date_in = CURRENT_DATE
  AND regexp_replace(pc.phone, '[^0-9]', '', 'g') = mp.phone;

-- Show results
SELECT 
    'Check-ins linked today' as action,
    COUNT(*) as count
FROM patient_checkins
WHERE master_patient_id IS NOT NULL
  AND date_in = CURRENT_DATE;

-- EASIEST FIX 3: Add missing columns if they don't exist
-- This is safe to run multiple times
DO $$ 
BEGIN
    -- Add notes column to patient_checkins if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='patient_checkins' AND column_name='notes'
    ) THEN
        ALTER TABLE patient_checkins ADD COLUMN notes TEXT;
    END IF;
    
    -- Add service_time column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='patient_checkins' AND column_name='service_time'
    ) THEN
        ALTER TABLE patient_checkins ADD COLUMN service_time VARCHAR(50);
    END IF;
END $$;