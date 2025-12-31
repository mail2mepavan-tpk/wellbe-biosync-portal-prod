-- UWM Check-in System Schema Updates - FIXED VERSION
-- Run this in Supabase SQL editor

-- First, let's see what we have
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'patient_check_ins';

-- 1. Add updated_at if it doesn't exist
ALTER TABLE patient_check_ins
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 2. Ensure timestamp columns are timestamptz
ALTER TABLE patient_check_ins
  ALTER COLUMN created_at TYPE timestamptz USING created_at AT TIME ZONE 'UTC';

-- Only alter updated_at if it exists (which it should now)
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'patient_check_ins' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE patient_check_ins
      ALTER COLUMN updated_at TYPE timestamptz USING updated_at AT TIME ZONE 'UTC';
  END IF;
END $$;

-- 3. Add business_date column for timezone-aware filtering
ALTER TABLE patient_check_ins
  ADD COLUMN IF NOT EXISTS business_date date
  GENERATED ALWAYS AS ((created_at AT TIME ZONE 'America/Detroit')::date) STORED;

-- 4. Add new tracking columns
ALTER TABLE patient_check_ins
  ADD COLUMN IF NOT EXISTS source text,                    -- 'kiosk' | 'dashboard'
  ADD COLUMN IF NOT EXISTS device_id text,                 -- optional iPad identifier
  ADD COLUMN IF NOT EXISTS version int NOT NULL DEFAULT 0, -- optimistic concurrency control
  ADD COLUMN IF NOT EXISTS last_modified_by text,          -- staff email/id who made last change
  ADD COLUMN IF NOT EXISTS locked_by text,                 -- transient lock for editing
  ADD COLUMN IF NOT EXISTS lock_expires_at timestamptz,    -- auto-expire edit locks
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;         -- soft delete timestamp

-- 5. Create trigger to update timestamp and version on every change
CREATE OR REPLACE FUNCTION pchi_set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  IF TG_OP = 'UPDATE' THEN
    NEW.version = COALESCE(OLD.version, 0) + 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS pchi_updated_at ON patient_check_ins;

-- Create new trigger
CREATE TRIGGER pchi_updated_at
BEFORE UPDATE ON patient_check_ins
FOR EACH ROW EXECUTE FUNCTION pchi_set_updated_at();

-- 6. Create the dedupe function for check-ins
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
  SELECT * INTO rec
  FROM patient_check_ins
  WHERE phone = p_phone
    AND location = p_location
    AND business_date = (now() AT TIME ZONE 'America/Detroit')::date
    AND deleted_at IS NULL
    AND status <> 'checked-out'
  ORDER BY created_at DESC
  LIMIT 1;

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

-- 7. Update existing rows to have version 0 (for migration)
UPDATE patient_check_ins 
SET version = 0 
WHERE version IS NULL;

-- 8. Update any rows missing updated_at
UPDATE patient_check_ins
SET updated_at = COALESCE(updated_at, created_at, now())
WHERE updated_at IS NULL;

-- 9. Grant execute permission on the function
GRANT EXECUTE ON FUNCTION create_or_get_checkin TO anon, authenticated, service_role;

-- 10. Verify what we created
SELECT 
    column_name, 
    data_type,
    column_default
FROM 
    information_schema.columns 
WHERE 
    table_name = 'patient_check_ins' 
    AND column_name IN ('updated_at', 'business_date', 'version', 'source', 'device_id', 'last_modified_by', 'deleted_at')
ORDER BY 
    ordinal_position;