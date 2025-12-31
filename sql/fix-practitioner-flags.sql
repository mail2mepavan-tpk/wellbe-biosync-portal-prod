-- Fix practitioner flags - Carl should not be a practitioner
-- Run this in Supabase SQL Editor

-- Remove Carl Bailey from practitioners (he should be admin/manager only)
UPDATE staff_unified 
SET is_practitioner = false,
    specialization = NULL
WHERE username = 'cbailey' OR (first_name = 'Carl' AND last_name = 'Bailey');

-- Verify Carl's role is admin/manager
UPDATE staff_unified 
SET is_admin = true,
    is_manager = true
WHERE username = 'cbailey' OR (first_name = 'Carl' AND last_name = 'Bailey');

-- Check the results - should only show Pontip as practitioner
SELECT first_name, last_name, username, specialization, is_practitioner, is_admin, is_manager 
FROM staff_unified 
WHERE first_name IN ('Carl', 'Pontip') OR is_practitioner = true
ORDER BY first_name;