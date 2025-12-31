-- Fix Marketing Campaigns Delete Issue
-- The problem is that the Be Well system uses localStorage authentication,
-- not Supabase authentication, so auth.uid() is always null

-- Option 1: Disable RLS entirely (simplest solution)
ALTER TABLE marketing_campaigns DISABLE ROW LEVEL SECURITY;

-- Option 2: If you want to keep RLS, use these policies that don't require auth
/*
-- First enable RLS
ALTER TABLE marketing_campaigns ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DROP POLICY IF EXISTS "Anyone can view campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Authenticated users can create campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Users can update own campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Users can delete own campaigns" ON marketing_campaigns;

-- Create new policies that work without Supabase auth
-- 1. Everyone can view
CREATE POLICY "Anyone can view campaigns" ON marketing_campaigns
    FOR SELECT USING (true);

-- 2. Everyone can create (since we're using app-level auth)
CREATE POLICY "Anyone can create campaigns" ON marketing_campaigns
    FOR INSERT WITH CHECK (true);

-- 3. Everyone can update (app controls permissions)
CREATE POLICY "Anyone can update campaigns" ON marketing_campaigns
    FOR UPDATE USING (true);

-- 4. Everyone can delete (app controls permissions)
CREATE POLICY "Anyone can delete campaigns" ON marketing_campaigns
    FOR DELETE USING (true);
*/

-- Verify the change
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'marketing_campaigns';