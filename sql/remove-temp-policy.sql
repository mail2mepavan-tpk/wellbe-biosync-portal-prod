-- Remove the temporary insert policy that allows anyone to insert
DROP POLICY IF EXISTS "Temporary allow all inserts" ON marketing_campaigns;

-- Verify the policies after removal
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