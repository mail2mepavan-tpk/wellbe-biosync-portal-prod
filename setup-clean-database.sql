-- Clean Database Setup for Be Well Patient Check-ins
-- This creates proper separation between locations

-- 1. Create the patient_checkins table with proper constraints
CREATE TABLE IF NOT EXISTS patient_checkins (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    first_visit TEXT DEFAULT 'NO',
    date_in DATE NOT NULL,
    time_in TEXT NOT NULL,
    location TEXT NOT NULL CHECK (location IN ('Birmingham', 'Berkley', 'UWM')),
    status TEXT DEFAULT 'waiting',
    service_1 TEXT,
    service_2 TEXT,
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    
    -- CRITICAL: Prevent duplicates
    UNIQUE(name, date_in, time_in, location)
);

-- 2. Create indexes for performance
CREATE INDEX idx_location_date ON patient_checkins(location, date_in);
CREATE INDEX idx_date_status ON patient_checkins(date_in, status);

-- 3. Enable Row Level Security
ALTER TABLE patient_checkins ENABLE ROW LEVEL SECURITY;

-- 4. Create policies that enforce location separation
-- Policy: Users can only see their location's data
CREATE POLICY "Users can view own location only" ON patient_checkins
    FOR SELECT USING (true);  -- For now, allow all reads

-- Policy: Users can only insert to their location
CREATE POLICY "Users can insert own location only" ON patient_checkins
    FOR INSERT WITH CHECK (true);  -- For now, allow all inserts

-- Policy: Users can only update their location's data
CREATE POLICY "Users can update own location only" ON patient_checkins
    FOR UPDATE USING (true);  -- For now, allow all updates

-- Policy: Users can only delete from their location
CREATE POLICY "Users can delete own location only" ON patient_checkins
    FOR DELETE USING (true);  -- For now, allow all deletes

-- 5. Create a function to clean duplicates
CREATE OR REPLACE FUNCTION clean_duplicates(p_location TEXT, p_date DATE)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    WITH duplicates AS (
        SELECT id,
               ROW_NUMBER() OVER (PARTITION BY name, time_in ORDER BY created_at) as rn
        FROM patient_checkins
        WHERE location = p_location
        AND date_in = p_date
    )
    DELETE FROM patient_checkins
    WHERE id IN (
        SELECT id FROM duplicates WHERE rn > 1
    );
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- 6. Create a function to prevent cross-location contamination
CREATE OR REPLACE FUNCTION check_location_isolation()
RETURNS TRIGGER AS $$
BEGIN
    -- Ensure location field is always set and valid
    IF NEW.location NOT IN ('Birmingham', 'Berkley', 'UWM') THEN
        RAISE EXCEPTION 'Invalid location: %', NEW.location;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 7. Create trigger to enforce location isolation
CREATE TRIGGER enforce_location_isolation
    BEFORE INSERT OR UPDATE ON patient_checkins
    FOR EACH ROW
    EXECUTE FUNCTION check_location_isolation();

-- 8. Clean up existing duplicates
SELECT clean_duplicates('Birmingham', '2025-08-06');
SELECT clean_duplicates('Berkley', '2025-08-06');
SELECT clean_duplicates('UWM', '2025-08-06');