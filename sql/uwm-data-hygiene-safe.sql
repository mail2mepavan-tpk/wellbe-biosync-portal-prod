-- UWM Data Hygiene SQL - SAFE VERSION
-- Date: October 17, 2025
-- Purpose: Clean up UWM check-in data only, prepare for new sync system

-- 1. Backfill business_date for historical records (UWM only)
UPDATE patient_check_ins
SET business_date = (created_at AT TIME ZONE 'America/Detroit')::date
WHERE business_date IS NULL
  AND location = 'UWM';

-- Check the update
SELECT COUNT(*) as updated_count
FROM patient_check_ins
WHERE location = 'UWM' 
  AND business_date IS NOT NULL;

-- 2. Create helpful indexes for performance
CREATE INDEX IF NOT EXISTS idx_pchi_loc_date 
ON patient_check_ins (location, business_date);

CREATE INDEX IF NOT EXISTS idx_pchi_updated_at 
ON patient_check_ins (updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_pchi_created_at 
ON patient_check_ins (created_at);

-- 3. View today's UWM duplicates before cleanup
WITH uwm_today AS (
  SELECT 
    phone,
    COUNT(*) as duplicate_count,
    STRING_AGG(patient_name, ', ') as names,
    STRING_AGG(id::text, ', ') as ids
  FROM patient_check_ins
  WHERE location = 'UWM'
    AND business_date = CURRENT_DATE
    AND deleted_at IS NULL
    AND phone IS NOT NULL
    AND phone != ''
  GROUP BY phone
  HAVING COUNT(*) > 1
)
SELECT * FROM uwm_today;

-- 4. Mark older duplicates as deleted (keep newest) for UWM today only
WITH duplicates AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY phone, location, business_date 
      ORDER BY created_at DESC
    ) as rn
  FROM patient_check_ins
  WHERE location = 'UWM'
    AND business_date = CURRENT_DATE
    AND deleted_at IS NULL
    AND phone IS NOT NULL
    AND phone != ''
    AND status != 'checked-out'
)
UPDATE patient_check_ins
SET deleted_at = NOW(),
    deleted_by = 'data-hygiene-script'
WHERE id IN (
  SELECT id FROM duplicates WHERE rn > 1
);

-- 5. Show cleanup results
SELECT 
  'Total UWM check-ins today' as metric,
  COUNT(*) as count
FROM patient_check_ins
WHERE location = 'UWM'
  AND business_date = CURRENT_DATE
  AND deleted_at IS NULL
UNION ALL
SELECT 
  'Duplicates cleaned up' as metric,
  COUNT(*) as count
FROM patient_check_ins
WHERE location = 'UWM'
  AND business_date = CURRENT_DATE
  AND deleted_at IS NOT NULL
  AND deleted_by = 'data-hygiene-script';

-- 6. Optional: Create unique constraint to prevent future duplicates
-- ONLY RUN THIS if Be Well doesn't allow multiple same-day services
-- If they do (e.g., massage + chiropractic), DO NOT RUN THIS

-- CREATE UNIQUE INDEX IF NOT EXISTS uniq_open_checkin_phone_loc_date
-- ON patient_check_ins (phone, location, business_date)
-- WHERE deleted_at IS NULL 
--   AND (status IS NULL OR status != 'checked-out')
--   AND phone IS NOT NULL
--   AND phone != '';

-- 7. Add missing columns if they don't exist (safety check)
DO $$
BEGIN
  -- Check and add lock columns if missing
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'patient_check_ins' 
                AND column_name = 'locked_by') THEN
    ALTER TABLE patient_check_ins ADD COLUMN locked_by varchar;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'patient_check_ins' 
                AND column_name = 'lock_expires_at') THEN
    ALTER TABLE patient_check_ins ADD COLUMN lock_expires_at timestamp;
  END IF;
END $$;