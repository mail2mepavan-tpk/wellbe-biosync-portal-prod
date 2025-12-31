-- 1) Verify/normalize the DB column (run in Supabase SQL editor)

-- Make sure the column exists and is writable
ALTER TABLE patient_check_ins
  ADD COLUMN IF NOT EXISTS sub_service text;

-- Optional but helpful: default to empty string instead of null
ALTER TABLE patient_check_ins
  ALTER COLUMN sub_service SET DEFAULT '';

-- Sanity check: see the columns we care about
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name='patient_check_ins'
  AND column_name IN ('service_type','sub_service','phone');

-- Drop existing view if it exists to avoid conflicts
DROP VIEW IF EXISTS v_patient_check_ins_today;

-- Create view alias for compatibility
CREATE VIEW v_patient_check_ins_today AS
SELECT
  id, patient_name, phone,
  service_type,
  sub_service,                       -- canonical
  sub_service as service2,           -- alias for any old code
  location, status, check_in_time, business_date, source,
  created_at, updated_at
FROM patient_check_ins
WHERE business_date = CURRENT_DATE;