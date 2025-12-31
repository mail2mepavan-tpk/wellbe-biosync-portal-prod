-- CLEANUP DEMO ACCOUNTS FROM SUPABASE
-- Run this in your Supabase SQL Editor to remove demo accounts

-- Remove demo staff accounts that may have been created
DELETE FROM staff 
WHERE username IN ('admin', 'staff', 'demo', 'testuser', 'test') 
   OR full_name IN ('Master Administrator', 'General Staff', 'System Administrator', 'Demo User', 'Test User')
   OR email LIKE '%test%@%' 
   OR email LIKE '%demo%@%';

-- Keep only real staff accounts
-- This will preserve Silvio and any legitimate staff you've created

-- Show remaining staff after cleanup
SELECT 
    id,
    username,
    full_name,
    email,
    role,
    active,
    created_at
FROM staff 
ORDER BY created_at;

-- Success message
SELECT 'Demo accounts removed! Only real staff accounts remain.' as message;