-- Create the lookup_patient function that returns full patient data
-- This is used by the patient-lookup Netlify function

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
    
    -- Try to find patient by any identifier
    RETURN QUERY
    SELECT 
        mp.id,
        mp.first_name,
        mp.last_name,
        mp.email,
        mp.phone,
        mp.client_id,
        mp.legacy_id,
        mp.date_of_birth,
        mp.address_1,
        mp.address_2,
        mp.city,
        mp.state,
        mp.zip,
        mp.patient_type,
        mp.date_added,
        mp.created_at,
        mp.updated_at,
        mp.preferred_location,
        mp.notes
    FROM master_patients mp
    WHERE 
        -- Try email (case insensitive)
        LOWER(mp.email) = LOWER(p_identifier)
        -- Try phone (cleaned)
        OR mp.phone = v_cleaned_phone
        -- Try client_id
        OR mp.client_id = p_identifier
        -- Try legacy_id
        OR mp.legacy_id = p_identifier
        -- Try UUID if it's a valid UUID
        OR (
            p_identifier ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' 
            AND mp.id::text = p_identifier
        )
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Add comment
COMMENT ON FUNCTION lookup_patient IS 
'Looks up patient by any identifier (email, phone, client_id, legacy_id, or UUID) and returns full patient record';

-- Test the function
SELECT * FROM lookup_patient('sjc543@gmail.com');
SELECT * FROM lookup_patient('2487222005');