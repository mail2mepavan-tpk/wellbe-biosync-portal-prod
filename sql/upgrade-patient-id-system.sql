-- ================================================
-- UPGRADE PATIENT ID SYSTEM TO SUPPORT BILLIONS
-- ================================================
-- This upgrades the Be Well patient ID system from BW-YYYY-XXXXX format
-- to a more scalable format with billions of combinations
-- New format: BW-XXXXXXXX (8 alphanumeric characters)
-- Total combinations: 36^8 = 2.8 trillion combinations
-- Date: 2025-08-19

-- First, let's add a new column for the upgraded ID system
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS client_id TEXT UNIQUE;

-- Create an index for fast lookups
CREATE INDEX IF NOT EXISTS idx_master_patients_client_id ON master_patients(client_id);

-- Create a function to generate unique 8-character alphanumeric IDs
CREATE OR REPLACE FUNCTION generate_unique_client_id()
RETURNS TEXT AS $$
DECLARE
    new_id TEXT;
    exists_count INTEGER;
    max_attempts INTEGER := 100;
    attempt_count INTEGER := 0;
BEGIN
    LOOP
        -- Generate random 8-character alphanumeric string
        -- Using 0-9 and A-Z (36 possible characters)
        new_id := 'BW' || upper(
            substring(
                md5(random()::text || clock_timestamp()::text),
                1,
                8
            )
        );
        
        -- Check if this ID already exists
        SELECT COUNT(*) INTO exists_count
        FROM master_patients
        WHERE client_id = new_id;
        
        -- If unique, return it
        IF exists_count = 0 THEN
            RETURN new_id;
        END IF;
        
        -- Safety check to prevent infinite loop
        attempt_count := attempt_count + 1;
        IF attempt_count >= max_attempts THEN
            RAISE EXCEPTION 'Could not generate unique client ID after % attempts', max_attempts;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Create a more robust ID generator using base36 encoding
CREATE OR REPLACE FUNCTION generate_secure_client_id()
RETURNS TEXT AS $$
DECLARE
    new_id TEXT;
    exists_count INTEGER;
    random_bytes BYTEA;
    base36_chars TEXT := '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    result TEXT := '';
    i INTEGER;
    byte_value INTEGER;
BEGIN
    LOOP
        -- Generate 6 random bytes
        random_bytes := gen_random_bytes(6);
        result := '';
        
        -- Convert bytes to base36
        FOR i IN 0..5 LOOP
            byte_value := get_byte(random_bytes, i);
            -- Use modulo to get a value between 0-35
            result := result || substr(base36_chars, (byte_value % 36) + 1, 1);
        END LOOP;
        
        -- Add two more random characters for 8 total
        result := result || substr(base36_chars, (floor(random() * 36) + 1)::INTEGER, 1);
        result := result || substr(base36_chars, (floor(random() * 36) + 1)::INTEGER, 1);
        
        new_id := 'BW' || result;
        
        -- Check if this ID already exists
        SELECT COUNT(*) INTO exists_count
        FROM master_patients
        WHERE client_id = new_id;
        
        -- If unique, return it
        IF exists_count = 0 THEN
            RETURN new_id;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Update all existing patients with new client IDs
DO $$
DECLARE
    patient_record RECORD;
    new_client_id TEXT;
BEGIN
    FOR patient_record IN 
        SELECT id FROM master_patients WHERE client_id IS NULL
    LOOP
        new_client_id := generate_secure_client_id();
        UPDATE master_patients 
        SET client_id = new_client_id 
        WHERE id = patient_record.id;
    END LOOP;
END $$;

-- Make client_id NOT NULL after populating
ALTER TABLE master_patients 
ALTER COLUMN client_id SET NOT NULL;

-- Update the trigger to generate client_id for new patients
CREATE OR REPLACE FUNCTION set_master_patient_id()
RETURNS TRIGGER AS $$
BEGIN
    -- Keep the old patient_id for backward compatibility
    IF NEW.patient_id IS NULL THEN
        NEW.patient_id := generate_master_patient_id();
    END IF;
    
    -- Generate new client_id if not provided
    IF NEW.client_id IS NULL THEN
        NEW.client_id := generate_secure_client_id();
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create optimized lookup functions for email and phone
CREATE OR REPLACE FUNCTION lookup_patient_by_email(p_email TEXT)
RETURNS TABLE (
    id UUID,
    client_id TEXT,
    patient_id TEXT,
    first_name TEXT,
    last_name TEXT,
    phone TEXT,
    email TEXT,
    patient_type TEXT,
    status TEXT,
    first_visit_date DATE,
    first_visit_location TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        mp.id,
        mp.client_id,
        mp.patient_id,
        mp.first_name,
        mp.last_name,
        mp.phone,
        mp.email,
        mp.patient_type,
        mp.status,
        mp.first_visit_date,
        mp.first_visit_location
    FROM master_patients mp
    WHERE LOWER(mp.email) = LOWER(p_email)
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION lookup_patient_by_phone(p_phone TEXT)
RETURNS TABLE (
    id UUID,
    client_id TEXT,
    patient_id TEXT,
    first_name TEXT,
    last_name TEXT,
    phone TEXT,
    email TEXT,
    patient_type TEXT,
    status TEXT,
    first_visit_date DATE,
    first_visit_location TEXT
) AS $$
DECLARE
    cleaned_phone TEXT;
BEGIN
    -- Clean the phone number (remove all non-digits)
    cleaned_phone := regexp_replace(p_phone, '[^0-9]', '', 'g');
    
    -- Also clean and search the stored phone numbers
    RETURN QUERY
    SELECT 
        mp.id,
        mp.client_id,
        mp.patient_id,
        mp.first_name,
        mp.last_name,
        mp.phone,
        mp.email,
        mp.patient_type,
        mp.status,
        mp.first_visit_date,
        mp.first_visit_location
    FROM master_patients mp
    WHERE regexp_replace(mp.phone, '[^0-9]', '', 'g') = cleaned_phone
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Create a combined lookup function that tries both email and phone
CREATE OR REPLACE FUNCTION lookup_patient(p_identifier TEXT)
RETURNS TABLE (
    id UUID,
    client_id TEXT,
    patient_id TEXT,
    first_name TEXT,
    last_name TEXT,
    phone TEXT,
    email TEXT,
    patient_type TEXT,
    status TEXT,
    first_visit_date DATE,
    first_visit_location TEXT,
    lookup_method TEXT
) AS $$
BEGIN
    -- First try email lookup (if it contains @)
    IF p_identifier LIKE '%@%' THEN
        RETURN QUERY
        SELECT 
            mp.id,
            mp.client_id,
            mp.patient_id,
            mp.first_name,
            mp.last_name,
            mp.phone,
            mp.email,
            mp.patient_type,
            mp.status,
            mp.first_visit_date,
            mp.first_visit_location,
            'email'::TEXT as lookup_method
        FROM master_patients mp
        WHERE LOWER(mp.email) = LOWER(p_identifier)
        LIMIT 1;
        
        -- If found by email, return
        IF FOUND THEN
            RETURN;
        END IF;
    END IF;
    
    -- Try phone lookup
    RETURN QUERY
    SELECT 
        mp.id,
        mp.client_id,
        mp.patient_id,
        mp.first_name,
        mp.last_name,
        mp.phone,
        mp.email,
        mp.patient_type,
        mp.status,
        mp.first_visit_date,
        mp.first_visit_location,
        'phone'::TEXT as lookup_method
    FROM master_patients mp
    WHERE regexp_replace(mp.phone, '[^0-9]', '', 'g') = regexp_replace(p_identifier, '[^0-9]', '', 'g')
    LIMIT 1;
    
    -- If still not found, try client_id lookup
    IF NOT FOUND THEN
        RETURN QUERY
        SELECT 
            mp.id,
            mp.client_id,
            mp.patient_id,
            mp.first_name,
            mp.last_name,
            mp.phone,
            mp.email,
            mp.patient_type,
            mp.status,
            mp.first_visit_date,
            mp.first_visit_location,
            'client_id'::TEXT as lookup_method
        FROM master_patients mp
        WHERE mp.client_id = UPPER(p_identifier)
        LIMIT 1;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Update all views to include client_id
CREATE OR REPLACE VIEW active_patients_summary AS
SELECT 
    p.client_id,
    p.patient_id,
    p.first_name,
    p.last_name,
    p.email,
    p.phone,
    p.patient_type,
    p.first_visit_date,
    COUNT(DISTINCT ps.service_category) as service_categories,
    COUNT(DISTINCT ps.service_name) as total_services,
    MAX(ps.last_service_date) as last_service_date
FROM master_patients p
LEFT JOIN master_patient_services ps ON p.id = ps.patient_id
WHERE p.status = 'active'
GROUP BY p.id, p.client_id, p.patient_id, p.first_name, p.last_name, p.email, p.phone, p.patient_type, p.first_visit_date;

-- Create a view for quick patient lookup
CREATE OR REPLACE VIEW patient_quick_lookup AS
SELECT 
    client_id,
    patient_id,
    first_name || ' ' || last_name as full_name,
    email,
    phone,
    patient_type,
    status,
    first_visit_location,
    date_added::DATE as registration_date
FROM master_patients
ORDER BY last_name, first_name;

-- Add comments to document the new system
COMMENT ON COLUMN master_patients.client_id IS 'Unique 10-character client ID (BW + 8 alphanumeric). Format: BWXXXXXXXX. Provides 2.8 trillion combinations.';
COMMENT ON COLUMN master_patients.patient_id IS 'Legacy patient ID for backward compatibility. Format: BW-YYYY-XXXXX';
COMMENT ON FUNCTION lookup_patient(TEXT) IS 'Universal patient lookup by email, phone, or client ID. Returns first match found.';

-- Create verification query to show the upgrade results
SELECT 
    'Total Patients' as metric,
    COUNT(*) as value
FROM master_patients
UNION ALL
SELECT 
    'Patients with new Client ID' as metric,
    COUNT(*) as value
FROM master_patients
WHERE client_id IS NOT NULL
UNION ALL
SELECT 
    'Sample Client IDs' as metric,
    COUNT(*) as value
FROM (
    SELECT client_id 
    FROM master_patients 
    WHERE client_id IS NOT NULL 
    LIMIT 5
) sample;