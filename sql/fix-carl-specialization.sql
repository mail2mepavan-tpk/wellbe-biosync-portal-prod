-- Fix Carl Bailey's specialization to match actual services
-- Run this in Supabase SQL Editor

-- Check current staff specializations
SELECT first_name, last_name, username, specialization, is_practitioner 
FROM staff_unified 
WHERE is_practitioner = true;

-- Update Carl Bailey's specialization to match available service
UPDATE staff_unified 
SET specialization = 'Massage - 60'
WHERE username = 'cbailey' OR (first_name = 'Carl' AND last_name = 'Bailey');

-- Check if Pontip should be a practitioner or not
-- If Pontip is not supposed to be a practitioner, disable them
UPDATE staff_unified 
SET is_practitioner = false
WHERE first_name = 'Pontip' AND is_practitioner = true;

-- Verify the changes
SELECT first_name, last_name, username, specialization, is_practitioner 
FROM staff_unified 
WHERE is_practitioner = true OR first_name IN ('Carl', 'Pontip');