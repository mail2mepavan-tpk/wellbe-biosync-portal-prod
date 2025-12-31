-- Fix RLS policies for appointments table to allow inserts

-- First, check existing policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'appointments';

-- Drop existing restrictive policies if any
DROP POLICY IF EXISTS "Allow authenticated users to view appointments" ON appointments;
DROP POLICY IF EXISTS "Allow authenticated users to insert appointments" ON appointments;
DROP POLICY IF EXISTS "Allow authenticated users to update appointments" ON appointments;
DROP POLICY IF EXISTS "Allow authenticated users to delete own appointments" ON appointments;

-- Disable RLS temporarily to ensure it works
ALTER TABLE appointments DISABLE ROW LEVEL SECURITY;

-- OR if you want to keep RLS enabled, create permissive policies:
-- Enable RLS
-- ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Create permissive policy for all operations
-- CREATE POLICY "Enable all operations for all users" ON appointments
--     FOR ALL 
--     USING (true) 
--     WITH CHECK (true);

-- Verify the change
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'appointments';