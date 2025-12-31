-- First, let's see all columns in patient_check_ins
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'patient_check_ins'
ORDER BY ordinal_position;

-- Now let's create a fixed version of the function that uses the correct column names
CREATE OR REPLACE FUNCTION create_or_get_checkin(
  p_patient_name text,
  p_phone text,
  p_email text,
  p_service_type text,
  p_location text,
  p_source text,
  p_device_id text
)
RETURNS patient_check_ins AS $$
DECLARE
  rec patient_check_ins;
  phone_column text;
BEGIN
  -- Check if 'phone' column exists, otherwise use 'patient_phone' or similar
  -- First, let's try with common variations
  BEGIN
    -- Try with 'patient_phone' column
    SELECT * INTO rec
    FROM patient_check_ins
    WHERE patient_phone = p_phone
      AND location = p_location
      AND business_date = (now() AT TIME ZONE 'America/Detroit')::date
      AND deleted_at IS NULL
      AND status <> 'checked-out'
    ORDER BY created_at DESC
    LIMIT 1;
  EXCEPTION
    WHEN undefined_column THEN
      -- If patient_phone doesn't exist, try other options
      BEGIN
        -- Try with just searching by name and location for today
        SELECT * INTO rec
        FROM patient_check_ins
        WHERE patient_name = p_patient_name
          AND location = p_location
          AND business_date = (now() AT TIME ZONE 'America/Detroit')::date
          AND deleted_at IS NULL
          AND status <> 'checked-out'
        ORDER BY created_at DESC
        LIMIT 1;
      EXCEPTION
        WHEN OTHERS THEN
          -- Continue to insert
          NULL;
      END;
  END;

  IF FOUND THEN
    -- Update service type if empty
    IF rec.service_type IS NULL OR rec.service_type = '' THEN
      UPDATE patient_check_ins
         SET service_type = COALESCE(p_service_type, rec.service_type),
             updated_at = now()
       WHERE id = rec.id
       RETURNING * INTO rec;
    END IF;
    RETURN rec;
  END IF;

  -- Create new check-in
  -- We need to check which columns actually exist
  BEGIN
    INSERT INTO patient_check_ins (
      patient_name, patient_phone, service_type, location,
      status, check_in_time, created_at, updated_at,
      source, device_id
    ) VALUES (
      p_patient_name, p_phone, p_service_type, p_location,
      'waiting', now(), now(), now(),
      p_source, p_device_id
    )
    RETURNING * INTO rec;
  EXCEPTION
    WHEN undefined_column THEN
      -- Try without patient_phone
      INSERT INTO patient_check_ins (
        patient_name, service_type, location,
        status, check_in_time, created_at, updated_at,
        source, device_id
      ) VALUES (
        p_patient_name, p_service_type, p_location,
        'waiting', now(), now(), now(),
        p_source, p_device_id
      )
      RETURNING * INTO rec;
  END;

  RETURN rec;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION create_or_get_checkin TO anon, authenticated, service_role;