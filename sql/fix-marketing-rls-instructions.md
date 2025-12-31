# Fix Marketing Campaigns RLS (Row Level Security) Instructions

## Problem
Users are getting "permission denied" errors when trying to create events in the marketing calendar because the Row Level Security (RLS) policies are not properly configured.

## Solution
You need to run the following SQL commands in your Supabase SQL Editor:

### Step 1: Go to Supabase Dashboard
1. Log into your Supabase project dashboard
2. Navigate to the SQL Editor (usually in the left sidebar)

### Step 2: Run This SQL Script
Copy and paste the entire script below into the SQL Editor and click "Run":

```sql
-- Fix Row Level Security for marketing_campaigns table
-- This allows authenticated users to create and manage events

-- First, ensure RLS is enabled
ALTER TABLE marketing_campaigns ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies to start fresh
DROP POLICY IF EXISTS "Users can view all campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Users can create campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Users can update their own campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Managers can update any campaign" ON marketing_campaigns;
DROP POLICY IF EXISTS "Managers can delete campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Anyone can view campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Authenticated users can create campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Users can update own campaigns" ON marketing_campaigns;
DROP POLICY IF EXISTS "Users can delete own campaigns" ON marketing_campaigns;

-- Create new policies

-- 1. Everyone (including anonymous) can view all campaigns
CREATE POLICY "Anyone can view campaigns" ON marketing_campaigns
    FOR SELECT USING (true);

-- 2. Any authenticated user can create campaigns
CREATE POLICY "Authenticated users can create campaigns" ON marketing_campaigns
    FOR INSERT 
    WITH CHECK (auth.uid() IS NOT NULL);

-- 3. Users can update their own campaigns, managers can update any
CREATE POLICY "Users can update own campaigns" ON marketing_campaigns
    FOR UPDATE 
    USING (
        auth.uid() IS NOT NULL AND 
        (
            created_by = auth.jwt() ->> 'email' 
            OR 
            auth.jwt() -> 'user_metadata' ->> 'role' IN ('management', 'admin')
        )
    );

-- 4. Users can delete their own campaigns, managers can delete any
CREATE POLICY "Users can delete own campaigns" ON marketing_campaigns
    FOR DELETE 
    USING (
        auth.uid() IS NOT NULL AND 
        (
            created_by = auth.jwt() ->> 'email' 
            OR 
            auth.jwt() -> 'user_metadata' ->> 'role' IN ('management', 'admin')
        )
    );

-- Verify the policies were created
SELECT 
    schemaname, 
    tablename, 
    policyname, 
    permissive, 
    roles, 
    cmd, 
    qual, 
    with_check
FROM pg_policies
WHERE tablename = 'marketing_campaigns'
ORDER BY policyname;
```

### Step 3: Verify Success
After running the script, you should see 4 policies listed in the results:
1. "Anyone can view campaigns" - for SELECT
2. "Authenticated users can create campaigns" - for INSERT
3. "Users can update own campaigns" - for UPDATE
4. "Users can delete own campaigns" - for DELETE

### Step 4: Test
1. Go back to the marketing calendar
2. Try creating a new event
3. It should now work without permission errors

## Alternative: Temporary Fix (Not Recommended for Production)
If you need a quick temporary fix for testing, you can disable RLS entirely:
```sql
ALTER TABLE marketing_campaigns DISABLE ROW LEVEL SECURITY;
```
**Warning**: This removes all access control and should only be used for testing!

## Troubleshooting
If you still get errors after applying these policies:
1. Make sure users are properly authenticated (logged in)
2. Check that the user's JWT token includes their email
3. Verify that the `created_by` field is being populated with the user's email when creating events

## Need Help?
If you continue to have issues, check:
- The Supabase Auth settings to ensure JWT tokens include user metadata
- The calendar.js file is passing the correct user email when creating events
- The user is properly authenticated before attempting to create events