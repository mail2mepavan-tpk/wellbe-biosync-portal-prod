-- Fix Row Level Security for marketing_campaigns table
-- Allow authenticated users to create and manage events

-- First, check if RLS is enabled
ALTER TABLE marketing_campaigns ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Users can view all campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Users can create campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Users can update their own campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Managers can update any campaign" ON marketing_campaigns;
DROP POLICY IF EXISTS "Managers can delete campaigns" ON marketing_campaigns;

-- Create new policies

-- Everyone can view all campaigns
CREATE POLICY "Anyone can view campaigns" ON marketing_campaigns
    FOR SELECT USING (true);

-- Authenticated users can create campaigns
CREATE POLICY "Authenticated users can create campaigns" ON marketing_campaigns
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Users can update their own campaigns
CREATE POLICY "Users can update own campaigns" ON marketing_campaigns
    FOR UPDATE USING (
        auth.uid() IS NOT NULL AND 
        (created_by = auth.jwt() ->> 'email' OR auth.jwt() ->> 'role' IN ('management', 'admin'))
    );

-- Users can delete their own campaigns, managers can delete any
CREATE POLICY "Users can delete own campaigns" ON marketing_campaigns
    FOR DELETE USING (
        auth.uid() IS NOT NULL AND 
        (created_by = auth.jwt() ->> 'email' OR auth.jwt() ->> 'role' IN ('management', 'admin'))
    );

-- Verify the policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'marketing_campaigns';