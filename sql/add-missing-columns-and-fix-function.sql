-- Add missing phone and email columns to patient_check_ins
ALTER TABLE patient_check_ins
  ADD COLUMN IF NOT EXISTS phone character varying,
  ADD COLUMN IF NOT EXISTS email character varying,
  ADD COLUMN IF NOT EXISTS notes text;

-- Now create the fixed function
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
BEGIN
  -- Look for existing check-in today for this phone/location
  -- Since phone might be empty, also check by name
  IF p_phone IS NOT NULL AND p_phone != '' THEN
    SELECT * INTO rec
    FROM patient_check_ins
    WHERE phone = p_phone
      AND location = p_location
      AND business_date = (now() AT TIME ZONE 'America/Detroit')::date
      AND deleted_at IS NULL
      AND status <> 'checked-out'
    ORDER BY created_at DESC
    LIMIT 1;
  ELSE
    -- If no phone, check by name
    SELECT * INTO rec
    FROM patient_check_ins
    WHERE patient_name = p_patient_name
      AND location = p_location
      AND business_date = (now() AT TIME ZONE 'America/Detroit')::date
      AND deleted_at IS NULL
      AND status <> 'checked-out'
    ORDER BY created_at DESC
    LIMIT 1;
  END IF;

  IF FOUND THEN
    -- Update service type if empty
    IF rec.service_type IS NULL OR rec.service_type = '' THEN
      UPDATE patient_check_ins
         SET service_type = COALESCE(p_service_type, rec.service_type),
             phone = COALESCE(p_phone, rec.phone),
             email = COALESCE(p_email, rec.email),
             updated_at = now()
       WHERE id = rec.id
       RETURNING * INTO rec;
    END IF;
    RETURN rec;
  END IF;

  -- Create new check-in
  INSERT INTO patient_check_ins (
    patient_name, phone, email, service_type, location,
    status, check_in_time, created_at, updated_at,
    source, device_id
  ) VALUES (
    p_patient_name, p_phone, p_email, p_service_type, p_location,
    'waiting', now(), now(), now(),
    p_source, p_device_id
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION create_or_get_checkin TO anon, authenticated, service_role;

-- Verify the columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'patient_check_ins' 
AND column_name IN ('phone', 'email', 'notes')
ORDER BY ordinal_position;