-- Check RLS policies for marketing_campaigns table
-- This will help diagnose why delete isn't working

-- 1. Check if RLS is enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'marketing_campaigns';

-- 2. Show all RLS policies on the table
SELECT 
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'marketing_campaigns'
ORDER BY policyname;

-- 3. Test delete permissions for a specific user
-- Replace with actual user email
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims ->> 'email' = 'silvio@bewelllifestylecenters.com';

-- Try to see what the user can delete
EXPLAIN (ANALYZE, BUFFERS)
DELETE FROM marketing_campaigns 
WHERE id = '04ce442d-bae1-4816-a7c0-4597d2c2b3b0'
RETURNING *;

-- 4. Check if there are any triggers preventing deletion
SELECT 
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement
FROM information_schema.triggers
WHERE event_object_table = 'marketing_campaigns';

-- 5. Check the actual RLS policies in detail
SELECT 
    pol.polname as policy_name,
    pol.polcmd as command,
    pol.polpermissive as permissive,
    pg_get_expr(pol.polqual, pol.polrelid) as using_expression,
    pg_get_expr(pol.polwithcheck, pol.polrelid) as with_check_expression,
    rol.rolname as role_name
FROM pg_policy pol
JOIN pg_class cls ON pol.polrelid = cls.oid
JOIN pg_roles rol ON pol.polroles @> ARRAY[rol.oid]
WHERE cls.relname = 'marketing_campaigns'
ORDER BY pol.polname;