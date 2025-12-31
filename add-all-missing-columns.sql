-- Complete SQL script to add ALL missing columns to patient_checkins table
-- Run this entire script in your Supabase SQL editor

-- Step 1: Add all missing columns
ALTER TABLE patient_checkins 
ADD COLUMN IF NOT EXISTS acknowledged_by TEXT,
ADD COLUMN IF NOT EXISTS checked_in_by TEXT,
ADD COLUMN IF NOT EXISTS service1 TEXT,
ADD COLUMN IF NOT EXISTS service2 TEXT;

-- Step 2: Verify all columns are present
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'patient_checkins' 
ORDER BY ordinal_position;

-- Step 3: Update the Netlify function to use all columns
-- (This is already done in the code)

-- Step 4: Test with a complete check-in
INSERT INTO patient_checkins (
    id, 
    date_in, 
    time_in, 
    name, 
    phone, 
    first_visit, 
    reason, 
    service1, 
    service2, 
    sub_reason, 
    comment, 
    status, 
    source, 
    location, 
    acknowledged_by, 
    checked_in_by, 
    timestamp
) VALUES (
    'FULL-TEST-' || extract(epoch from now())::text,
    CURRENT_DATE,
    TO_CHAR(NOW() AT TIME ZONE 'America/New_York', 'HH12:MI AM'),
    'Test Patient Complete',
    '248-555-9999',
    'NO',
    'Chiropractic',
    'Chiropractic',
    'Massage',
    'Massage',
    'Test with all columns',
    'waiting',
    'SQL Test',
    'UWM',
    '',
    '',
    NOW()
);

-- Step 5: Verify the test worked
SELECT * FROM patient_checkins 
WHERE id LIKE 'FULL-TEST-%' 
ORDER BY created_at DESC 
LIMIT 1;

-- Step 6: Check today's UWM check-ins
SELECT id, name, time_in, status, service1, service2 
FROM patient_checkins 
WHERE date_in = CURRENT_DATE 
AND location = 'UWM' 
AND (deleted_at IS NULL OR deleted_at IS NULL)
ORDER BY time_in;