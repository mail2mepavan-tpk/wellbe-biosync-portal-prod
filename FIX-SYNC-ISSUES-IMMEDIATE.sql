-- IMMEDIATE FIXES FOR BE WELL SYNC ISSUES
-- Run these in Supabase SQL Editor to fix critical issues

-- 1. Add unique constraint to prevent duplicates
ALTER TABLE patient_checkins 
ADD CONSTRAINT unique_checkin_per_location_time 
UNIQUE (name, date_in, time_in, location);

-- 2. Add check constraint for valid locations
ALTER TABLE patient_checkins 
ADD CONSTRAINT valid_location_values 
CHECK (location IN ('Birmingham', 'Berkley', 'UWM'));

-- 3. Clean up existing duplicates (keep the earliest created)
WITH duplicates AS (
    SELECT id, 
           ROW_NUMBER() OVER (
               PARTITION BY name, date_in, time_in, location 
               ORDER BY created_at ASC
           ) as rn
    FROM patient_checkins
    WHERE deleted_at IS NULL
)
DELETE FROM patient_checkins 
WHERE id IN (
    SELECT id FROM duplicates WHERE rn > 1
);

-- 4. Create location-aware RLS policies
-- First, drop existing overly permissive policies
DROP POLICY IF EXISTS "Enable read access for all users" ON patient_checkins;
DROP POLICY IF EXISTS "Enable insert for all users" ON patient_checkins;
DROP POLICY IF EXISTS "Enable update for all users" ON patient_checkins;
DROP POLICY IF EXISTS "Enable delete for all users" ON patient_checkins;

-- 5. Create new location-based policies
-- For now, we'll use session settings to control access
-- In production, this should be tied to authenticated users

-- Allow reading only same location or if user has 'all' access
CREATE POLICY "Location-based read access" ON patient_checkins
FOR SELECT TO anon
USING (
    location = COALESCE(
        current_setting('request.headers')::json->>'x-location',
        'Birmingham'
    )
    OR 
    current_setting('request.headers')::json->>'x-location' = 'all'
);

-- Allow insert only for same location
CREATE POLICY "Location-based insert access" ON patient_checkins
FOR INSERT TO anon
WITH CHECK (
    location = COALESCE(
        current_setting('request.headers')::json->>'x-location',
        'Birmingham'
    )
);

-- Allow update only for same location
CREATE POLICY "Location-based update access" ON patient_checkins
FOR UPDATE TO anon
USING (
    location = COALESCE(
        current_setting('request.headers')::json->>'x-location',
        'Birmingham'
    )
)
WITH CHECK (
    location = COALESCE(
        current_setting('request.headers')::json->>'x-location',
        'Birmingham'
    )
);

-- Allow delete only for same location
CREATE POLICY "Location-based delete access" ON patient_checkins
FOR DELETE TO anon
USING (
    location = COALESCE(
        current_setting('request.headers')::json->>'x-location',
        'Birmingham'
    )
);

-- 6. Create audit table for deletions
CREATE TABLE IF NOT EXISTS patient_checkins_audit (
    audit_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    action TEXT NOT NULL,
    checkin_id TEXT NOT NULL,
    checkin_data JSONB NOT NULL,
    deleted_by TEXT,
    deleted_at TIMESTAMPTZ DEFAULT NOW(),
    location TEXT NOT NULL
);

-- 7. Create trigger to log deletions
CREATE OR REPLACE FUNCTION log_patient_checkin_deletion()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO patient_checkins_audit (
            action, 
            checkin_id, 
            checkin_data, 
            deleted_by,
            location
        )
        VALUES (
            'DELETE',
            OLD.id,
            row_to_json(OLD)::jsonb,
            COALESCE(
                current_setting('request.headers')::json->>'x-user',
                'Unknown'
            ),
            OLD.location
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER patient_checkin_deletion_trigger
BEFORE DELETE ON patient_checkins
FOR EACH ROW EXECUTE FUNCTION log_patient_checkin_deletion();

-- 8. Fix specific duplicate issues
-- Remove Jessica Sheahan duplicates (keep earliest)
WITH jessica_duplicates AS (
    SELECT id, created_at,
           ROW_NUMBER() OVER (ORDER BY created_at ASC) as rn
    FROM patient_checkins
    WHERE name = 'Jessica Sheahan'
    AND date_in = CURRENT_DATE
    AND deleted_at IS NULL
)
UPDATE patient_checkins 
SET deleted_at = NOW()
WHERE id IN (
    SELECT id FROM jessica_duplicates WHERE rn > 1
);

-- Remove Kristie Fabian duplicates (keep earliest)
WITH kristie_duplicates AS (
    SELECT id, created_at,
           ROW_NUMBER() OVER (ORDER BY created_at ASC) as rn
    FROM patient_checkins
    WHERE name = 'Kristie Fabian'
    AND date_in = CURRENT_DATE
    AND deleted_at IS NULL
)
UPDATE patient_checkins 
SET deleted_at = NOW()
WHERE id IN (
    SELECT id FROM kristie_duplicates WHERE rn > 1
);

-- 9. Create function to hard delete soft-deleted records older than 7 days
CREATE OR REPLACE FUNCTION cleanup_soft_deleted_checkins()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM patient_checkins
    WHERE deleted_at IS NOT NULL
    AND deleted_at < NOW() - INTERVAL '7 days';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- 10. Create indexes for better performance with location filtering
CREATE INDEX IF NOT EXISTS idx_patient_checkins_location_date 
ON patient_checkins(location, date_in) 
WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_patient_checkins_location_status 
ON patient_checkins(location, status) 
WHERE deleted_at IS NULL;

-- 11. Add composite index for duplicate detection
CREATE INDEX IF NOT EXISTS idx_patient_checkins_duplicate_check
ON patient_checkins(name, date_in, time_in, location)
WHERE deleted_at IS NULL;

-- Verify the fixes
SELECT 'Constraints added successfully' as status,
       COUNT(*) as total_checkins,
       COUNT(DISTINCT location) as locations
FROM patient_checkins
WHERE deleted_at IS NULL;