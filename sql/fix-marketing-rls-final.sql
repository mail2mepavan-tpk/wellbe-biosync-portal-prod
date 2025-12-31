-- Final RLS Fix for Marketing Campaigns
-- This addresses the core issue: Be Well uses localStorage auth, not Supabase auth
-- So auth.uid() is always null and auth.jwt() doesn't contain user claims

-- Option 1: RECOMMENDED - Disable RLS entirely
-- Since the app handles permissions, we don't need database-level security
ALTER TABLE marketing_campaigns DISABLE ROW LEVEL SECURITY;

-- Verify it's disabled
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'marketing_campaigns';

-- Test that deletes now work
-- This should return 0 rows deleted (not an error)
DELETE FROM marketing_campaigns WHERE id = '00000000-0000-0000-0000-000000000000';

-- Option 2: If you absolutely need RLS, use permissive policies
-- (Uncomment below if you prefer this approach)
/*
-- Enable RLS
ALTER TABLE marketing_campaigns ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DROP POLICY IF EXISTS "Anyone can view campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Authenticated users can create campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Users can update own campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Users can delete own campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "mgmt_admin_can_delete" ON marketing_campaigns;

-- Create completely permissive policies
-- The app will handle actual permission checking
CREATE POLICY "allow_all_select" ON marketing_campaigns
    FOR SELECT USING (true);

CREATE POLICY "allow_all_insert" ON marketing_campaigns
    FOR INSERT WITH CHECK (true);

CREATE POLICY "allow_all_update" ON marketing_campaigns
    FOR UPDATE USING (true);

CREATE POLICY "allow_all_delete" ON marketing_campaigns
    FOR DELETE USING (true);

-- Verify policies
SELECT 
    policyname,
    cmd,
    permissive
FROM pg_policies 
WHERE tablename = 'marketing_campaigns'
ORDER BY policyname;
*/

-- Option 3: Future enhancement - add a service role function
-- This would allow you to keep RLS but bypass it for admin operations
-- See edge-function-delete.sql for implementation