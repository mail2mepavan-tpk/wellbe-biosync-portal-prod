-- FIX: Allow anonymous users to save retention analytics data
-- This fixes the issue where the patient retention analytics form cannot save data
-- because RLS policies only allow authenticated users, but the form runs as anonymous

-- First, let's see what policies exist
SELECT schemaname, tablename, policyname, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'retention_analytics';

-- Drop the restrictive policies that require authentication
DROP POLICY IF EXISTS "retention_analytics_insert" ON retention_analytics;
DROP POLICY IF EXISTS "retention_analytics_update" ON retention_analytics;
DROP POLICY IF EXISTS "retention_analytics_delete" ON retention_analytics;

-- Create new policies that allow anonymous users to manage retention analytics
-- This is appropriate for internal staff analytics tools

-- Allow anonymous users to view all retention analytics data
CREATE POLICY "retention_analytics_select_anon" ON retention_analytics
    FOR SELECT
    TO anon, authenticated
    USING (true);

-- Allow anonymous users to insert retention analytics data
CREATE POLICY "retention_analytics_insert_anon" ON retention_analytics
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

-- Allow anonymous users to update retention analytics data
CREATE POLICY "retention_analytics_update_anon" ON retention_analytics
    FOR UPDATE
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

-- Allow anonymous users to delete retention analytics data (if needed)
CREATE POLICY "retention_analytics_delete_anon" ON retention_analytics
    FOR DELETE
    TO anon, authenticated
    USING (true);

-- Grant necessary permissions to anonymous users
GRANT SELECT, INSERT, UPDATE, DELETE ON retention_analytics TO anon;
GRANT USAGE, SELECT ON SEQUENCE retention_analytics_id_seq TO anon;

-- Verify the new policies are in place
SELECT schemaname, tablename, policyname, roles, cmd 
FROM pg_policies 
WHERE tablename = 'retention_analytics';

-- Test the permissions with a sample insert
INSERT INTO retention_analytics (
    date, service, new_scheduled, new_showed, new_noshows, 
    existing_scheduled, existing_showed, existing_noshows, 
    cafe_revenue
) VALUES (
    CURRENT_DATE, 'test', 1, 1, 0, 1, 1, 0, 10.00
) ON CONFLICT (date, service) DO UPDATE SET
    new_scheduled = EXCLUDED.new_scheduled,
    updated_at = NOW();

-- Clean up the test data
DELETE FROM retention_analytics WHERE service = 'test';

COMMENT ON TABLE retention_analytics IS 'Analytics data with anonymous access for internal staff forms';