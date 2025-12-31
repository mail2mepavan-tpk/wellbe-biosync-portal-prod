-- Force add missing columns and refresh schema cache
-- Run this ENTIRE script in Supabase SQL Editor

-- Step 1: Check current columns
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'patient_checkins'
ORDER BY ordinal_position;

-- Step 2: Force add the missing columns (no IF NOT EXISTS)
ALTER TABLE patient_checkins 
ADD COLUMN acknowledged_by TEXT DEFAULT '',
ADD COLUMN checked_in_by TEXT DEFAULT '',
ADD COLUMN service1 TEXT DEFAULT '',
ADD COLUMN service2 TEXT DEFAULT '';

-- Step 3: Force schema cache refresh
SELECT pg_reload_conf();

-- Step 4: Verify columns were added
SELECT column_name, data_type, column_default
FROM information_schema.columns 
WHERE table_name = 'patient_checkins'
AND column_name IN ('acknowledged_by', 'checked_in_by', 'service1', 'service2');

-- Step 5: Test insert with new columns
INSERT INTO patient_checkins (
    id, date_in, time_in, name, phone, first_visit, 
    reason, sub_reason, comment, status, source, 
    location, acknowledged_by, checked_in_by, 
    service1, service2, timestamp
) VALUES (
    'FORCE-TEST-' || NOW()::text,
    '2025-07-22',
    '10:15 AM',
    'Force Test Patient',
    '248-555-0000',
    'NO',
    'Chiropractic',
    '',
    'Testing forced columns',
    'waiting',
    'SQL Test',
    'UWM',
    'test-ack',
    'test-checkin',
    'Chiropractic',
    'Massage',
    NOW()
);

-- Step 6: Verify it worked
SELECT id, name, acknowledged_by, checked_in_by, service1, service2
FROM patient_checkins 
WHERE id LIKE 'FORCE-TEST-%';