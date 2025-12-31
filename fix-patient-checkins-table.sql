-- Add missing columns to patient_checkins table
-- Run this in your Supabase SQL editor

-- Add missing columns
ALTER TABLE patient_checkins 
ADD COLUMN IF NOT EXISTS acknowledged_by TEXT,
ADD COLUMN IF NOT EXISTS checked_in_by TEXT,
ADD COLUMN IF NOT EXISTS service1 TEXT,
ADD COLUMN IF NOT EXISTS service2 TEXT;

-- Verify the columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'patient_checkins' 
ORDER BY ordinal_position;

-- Test insert with all columns
INSERT INTO patient_checkins (
    id, date_in, time_in, name, phone, first_visit, 
    reason, service1, service2, sub_reason, comment, 
    status, source, location, acknowledged_by, 
    checked_in_by, timestamp
) VALUES (
    'TEST-' || extract(epoch from now())::text,
    CURRENT_DATE,
    TO_CHAR(NOW(), 'HH12:MI AM'),
    'Test Patient Fixed',
    '248-555-1234',
    'NO',
    'Chiropractic',
    'Chiropractic',
    '-',
    '',
    'Test from SQL fix',
    'waiting',
    'SQL Test',
    'UWM',
    '',
    '',
    NOW()
);

-- Check if the test insert worked
SELECT * FROM patient_checkins 
WHERE name = 'Test Patient Fixed' 
ORDER BY created_at DESC 
LIMIT 1;