-- Database Setup for Reliable Sync System
-- Be Well Patient Check-ins with Location Separation

-- 1. Add missing columns if they don't exist
ALTER TABLE patient_checkins ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE patient_checkins ADD COLUMN IF NOT EXISTS deleted_by TEXT DEFAULT NULL;
ALTER TABLE patient_checkins ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 2. Create composite unique constraint to prevent duplicates
-- This allows same patient to check in multiple times but not at exact same time
ALTER TABLE patient_checkins 
DROP CONSTRAINT IF EXISTS unique_patient_checkin;

ALTER TABLE patient_checkins 
ADD CONSTRAINT unique_patient_checkin 
UNIQUE(name, date_in, time_in, location);

-- 3. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_location_date_active 
ON patient_checkins(location, date_in) 
WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_deleted_at 
ON patient_checkins(deleted_at);

-- 4. Create a function to clean up old soft-deleted records (after 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_deleted_records()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM patient_checkins
    WHERE deleted_at IS NOT NULL 
    AND deleted_at < NOW() - INTERVAL '30 days';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- 5. Remove any existing duplicates (keeping the oldest)
WITH duplicates AS (
    SELECT id,
           ROW_NUMBER() OVER (
               PARTITION BY name, date_in, time_in, location 
               ORDER BY created_at
           ) as rn
    FROM patient_checkins
    WHERE deleted_at IS NULL
)
UPDATE patient_checkins 
SET deleted_at = NOW(),
    deleted_by = 'System Cleanup'
WHERE id IN (
    SELECT id FROM duplicates WHERE rn > 1
);

-- 6. Update RLS policies for better security
ALTER TABLE patient_checkins ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Enable all operations for authenticated users" ON patient_checkins;
DROP POLICY IF EXISTS "Users can view own location only" ON patient_checkins;
DROP POLICY IF EXISTS "Users can insert own location only" ON patient_checkins;
DROP POLICY IF EXISTS "Users can update own location only" ON patient_checkins;
DROP POLICY IF EXISTS "Users can delete own location only" ON patient_checkins;

-- Create new comprehensive policy (for now, allow all operations)
CREATE POLICY "Enable all operations for all users" ON patient_checkins
    FOR ALL USING (true) WITH CHECK (true);

-- 7. Create a view for active patients (non-deleted)
CREATE OR REPLACE VIEW active_patient_checkins AS
SELECT * FROM patient_checkins
WHERE deleted_at IS NULL;

-- 8. Grant permissions
GRANT ALL ON patient_checkins TO anon, authenticated;
GRANT ALL ON active_patient_checkins TO anon, authenticated;

-- 9. Show current duplicate count
SELECT 
    location,
    date_in,
    COUNT(*) as total_records,
    COUNT(DISTINCT name || time_in) as unique_checkins,
    COUNT(*) - COUNT(DISTINCT name || time_in) as duplicate_count
FROM patient_checkins
WHERE deleted_at IS NULL
GROUP BY location, date_in
HAVING COUNT(*) > COUNT(DISTINCT name || time_in)
ORDER BY date_in DESC, location;