-- Temporarily disable RLS on staff_unified table for testing
-- This allows staff creation without authentication issues
-- Run this in Supabase SQL Editor

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Only admins can modify staff" ON staff_unified;
DROP POLICY IF EXISTS "Staff can view all staff members" ON staff_unified;

-- Create more permissive policies for testing
CREATE POLICY "Allow public read access" ON staff_unified
    FOR SELECT USING (true);

CREATE POLICY "Allow public write access" ON staff_unified
    FOR ALL USING (true);

-- Alternative: Completely disable RLS temporarily
-- ALTER TABLE staff_unified DISABLE ROW LEVEL SECURITY;

-- Note: Re-enable proper security policies once testing is complete