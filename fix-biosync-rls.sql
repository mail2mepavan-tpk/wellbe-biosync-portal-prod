-- Fix Row Level Security policies for biosync_reports
-- This allows the anon key to read reports

-- Drop existing select policy
DROP POLICY IF EXISTS "Staff can view all biosync reports" ON biosync_reports;

-- Create new policy that allows anyone to read reports
-- (In production, you'd want to check authentication properly)
CREATE POLICY "Anyone can view biosync reports" ON biosync_reports
    FOR SELECT
    USING (true);

-- Alternative: If you want to keep it more secure, use this instead:
-- CREATE POLICY "Authenticated users can view biosync reports" ON biosync_reports
--     FOR SELECT
--     USING (auth.uid() IS NOT NULL);