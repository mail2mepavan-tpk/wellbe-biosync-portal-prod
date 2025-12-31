-- Add missing columns to appointments table for booking form compatibility
-- Run this in Supabase SQL Editor

-- Check current table structure first
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'appointments' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Add missing columns for booking form
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS first_visit TEXT,
ADD COLUMN IF NOT EXISTS service_variant TEXT,
ADD COLUMN IF NOT EXISTS service_price INTEGER,
ADD COLUMN IF NOT EXISTS service_duration TEXT,
ADD COLUMN IF NOT EXISTS appointment_date DATE,
ADD COLUMN IF NOT EXISTS appointment_time TEXT,
ADD COLUMN IF NOT EXISTS first_name TEXT,
ADD COLUMN IF NOT EXISTS last_name TEXT,
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT;

-- Verify columns were added
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'appointments' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Test insert with booking form data
INSERT INTO appointments (
    first_name, last_name, email, phone, 
    service_name, service_variant, service_price, service_duration,
    appointment_date, appointment_time, location, first_visit, 
    notes, status, created_at
) VALUES (
    'Test', 'Patient', 'test@example.com', '248-555-0123',
    'Chiropractic Care', 'Day 2 Visit', 4500, '40 minutes',
    '2025-10-08', '2:00 PM', 'Birmingham', 'no',
    'Test appointment from SQL script', 'pending', NOW()
);

-- Clean up test record (optional)
-- DELETE FROM appointments WHERE email = 'test@example.com' AND notes LIKE '%SQL script%';